"""
Train RandomForest on synthetic pressure-zone data.
Labels: ok | uneven | bad_posture (rule-based labels for demo — replace with real trials).
"""
from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split


def build_synthetic(n_samples: int = 8000, seed: int = 42):
    rng = np.random.RandomState(seed)
    x = rng.rand(n_samples, 8).astype(np.float64)
    y = []
    for row in x:
        std = float(row.std())
        mx = float(row.max())
        mn = float(row.min())
        if std > 0.18:
            y.append("uneven")
        elif mx > 0.78 or mn > 0.72:
            y.append("bad_posture")
        else:
            y.append("ok")
    return x, np.array(y)


def main():
    root = Path(__file__).resolve().parents[1]
    out_dir = root / "backend" / "ml_artifacts"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "spinex_rf.joblib"

    x, y = build_synthetic()
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=42, stratify=y)

    clf = RandomForestClassifier(
        n_estimators=120,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        class_weight="balanced",
    )
    clf.fit(x_train, y_train)
    pred = clf.predict(x_test)
    print(classification_report(y_test, pred))

    joblib.dump(clf, out_path)
    print(f"Saved model to {out_path}")


if __name__ == "__main__":
    main()
