"""CLI inference: load model and print prediction for JSON zones file or stdin."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import joblib
import numpy as np

ZONES = [
    "cervical",
    "thoracic_upper",
    "thoracic_mid",
    "thoracic_lower",
    "lumbar_upper",
    "lumbar_mid",
    "lumbar_lower",
    "sacral",
]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--model", default=None, help="Path to spinex_rf.joblib")
    p.add_argument("--zones-json", default=None, help='JSON object, e.g. {"cervical":0.2,...}')
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1]
    model_path = Path(args.model) if args.model else root / "backend" / "ml_artifacts" / "spinex_rf.joblib"
    if not model_path.is_file():
        print("Model not found. Run: python train_model.py", file=sys.stderr)
        sys.exit(1)

    clf = joblib.load(model_path)
    raw = args.zones_json
    if not raw:
        raw = sys.stdin.read()
    zones = json.loads(raw)
    vec = np.array([[float(zones.get(z, 0.0)) for z in ZONES]], dtype=np.float64)
    pred = clf.predict(vec)[0]
    out = {"posture_label": str(pred)}
    if hasattr(clf, "predict_proba"):
        proba = clf.predict_proba(vec)[0]
        out["class_probabilities"] = {str(k): float(v) for k, v in zip(clf.classes_, proba)}
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
