import os
from pathlib import Path

import joblib
import numpy as np

_ZONES = [
    "cervical",
    "thoracic_upper",
    "thoracic_mid",
    "thoracic_lower",
    "lumbar_upper",
    "lumbar_mid",
    "lumbar_lower",
    "sacral",
]

_model = None
_model_path = None


def _artifact_path() -> Path:
    base = Path(__file__).resolve().parents[2]
    env = os.environ.get("ML_MODEL_PATH", "ml_artifacts/spinex_rf.joblib")
    return base / env


def load_model():
    global _model, _model_path
    path = _artifact_path()
    if not path.is_file():
        return None
    if _model is not None and _model_path == str(path):
        return _model
    _model = joblib.load(path)
    _model_path = str(path)
    return _model


def zones_dict_to_vector(zones: dict) -> np.ndarray:
    return np.array([[float(zones.get(z, 0.0)) for z in _ZONES]], dtype=np.float64)


def predict(zones: dict) -> dict:
    """
    Returns posture_label, uneven_score, risk_level, brace_suggestions (list).
    Falls back to heuristics if model file missing.
    """
    values = [float(zones.get(z, 0.0)) for z in _ZONES]
    arr = np.array([values], dtype=np.float64)
    std = float(arr.std())
    mean = float(arr.mean())
    maxv = float(arr.max())

    model = load_model()
    if model is not None:
        # sklearn returns the actual class label (e.g. np.str_('ok')), not an index — do not int() it.
        raw_pred = model.predict(arr)[0]
        proba = model.predict_proba(arr)[0] if hasattr(model, "predict_proba") else None
        name = str(raw_pred)
    else:
        name = "uneven" if std > 0.15 else ("bad_posture" if maxv > 0.82 else "ok")
        proba = None

    risk = "low"
    if maxv > 0.88 or std > 0.22:
        risk = "high"
    elif maxv > 0.75 or std > 0.15:
        risk = "medium"

    suggestions = []
    if std > 0.15:
        suggestions.append("Tighten straps on the low-load zones; reduce tension on overloaded segments.")
    if maxv > 0.8:
        suggestions.append("Peak pressure high — shift brace vertically by ~10–15 mm and recheck balance.")
    if mean < 0.2:
        suggestions.append("Overall contact low — verify brace fit and strap routing.")

    out = {
        "posture_label": str(name),
        "uneven_score": round(std, 4),
        "peak_pressure": round(maxv, 4),
        "risk_level": risk,
        "brace_adjustments": suggestions,
    }
    if proba is not None:
        out["class_probabilities"] = {str(k): float(v) for k, v in zip(model.classes_, proba)}
    return out
