import os
from datetime import datetime

from spinex_app.extensions import db
from spinex_app.models import Alert, AlertSeverity, Patient, SensorReading


def evaluate_reading(reading: SensorReading, zones: dict) -> None:
    max_p = float(reading.max_pressure)
    values = [float(v) for v in zones.values()] if zones else []
    if not values:
        return
    mean = sum(values) / len(values)
    var = sum((x - mean) ** 2 for x in values) / len(values)
    std = var**0.5

    max_thr = float(os.environ.get("ALERT_MAX_PRESSURE", "0.85"))
    uneven_thr = float(os.environ.get("ALERT_UNEVEN_STDDEV", "0.18"))

    pid = reading.patient_id
    if not pid:
        return

    patient = db.session.get(Patient, pid)
    if not patient:
        return

    if max_p >= max_thr:
        _add_alert(
            patient_id=pid,
            severity=AlertSeverity.critical,
            code="HIGH_PEAK_PRESSURE",
            message=f"Peak pressure {max_p:.2f} exceeds safe threshold.",
            reading_id=reading.id,
        )
    if std >= uneven_thr:
        _add_alert(
            patient_id=pid,
            severity=AlertSeverity.warn,
            code="UNEVEN_PRESSURE",
            message=f"Uneven load distribution (σ={std:.2f}). Check strap symmetry.",
            reading_id=reading.id,
        )


def _add_alert(patient_id, severity, code, message, reading_id):
    recent = (
        Alert.query.filter_by(patient_id=patient_id, code=code)
        .order_by(Alert.created_at.desc())
        .first()
    )
    if recent and (datetime.utcnow() - recent.created_at).total_seconds() < 30:
        return
    a = Alert(
        patient_id=patient_id,
        severity=severity,
        code=code,
        message=message,
        reading_id=reading_id,
    )
    db.session.add(a)
