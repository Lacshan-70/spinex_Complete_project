from __future__ import annotations

import os
from datetime import datetime, timedelta
from typing import Optional

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from spinex_app.crypto_util import hash_api_key
from spinex_app.extensions import db
from spinex_app.models import Alert, Device, Patient, SensorReading, User
from spinex_app.services import alerts_service
from spinex_app.services.ml_service import predict

bp = Blueprint("api", __name__)

ZONE_KEYS_ORDER = [
    "cervical",
    "thoracic_upper",
    "thoracic_mid",
    "thoracic_lower",
    "lumbar_upper",
    "lumbar_mid",
    "lumbar_lower",
    "sacral",
]


def _forbidden_patient_access(u: User | None, pid: str) -> bool:
    """True if this user must not access patient pid."""
    return bool(u and u.role.value == "patient" and u.patient_id and u.patient_id != pid)


def _device_from_api_key() -> Optional[Device]:
    key = request.headers.get("X-API-Key", "")
    if not key:
        return None
    h = hash_api_key(key)
    return Device.query.filter_by(api_key_hash=h).first()


@bp.post("/ingest")
def ingest():
    """Device-authenticated telemetry ingest."""
    dev = _device_from_api_key()
    if not dev:
        return jsonify({"error": "unauthorized"}), 401

    data = request.get_json(silent=True) or {}
    zones = data.get("zones") or {}
    if not isinstance(zones, dict):
        return jsonify({"error": "zones must be object"}), 400

    avg = float(data.get("avg_pressure", 0))
    maxp = float(data.get("max_pressure", 0))
    battery = data.get("battery_mv")

    dev.last_seen_at = datetime.utcnow()
    if data.get("firmware"):
        dev.firmware_version = str(data["firmware"])[:32]

    reading = SensorReading(
        device_id=dev.id,
        patient_id=dev.patient_id,
        zones=zones,
        avg_pressure=avg,
        max_pressure=maxp,
        battery_mv=battery,
    )
    db.session.add(reading)
    db.session.flush()
    alerts_service.evaluate_reading(reading, zones)
    db.session.commit()

    ml = predict(zones)
    return jsonify({"status": "ok", "reading_id": reading.id, "ml": ml}), 201


@bp.post("/ml/predict")
@jwt_required(optional=True)
def ml_predict():
    """JWT optional for quick lab tests; production should require auth."""
    zones = (request.get_json(silent=True) or {}).get("zones") or {}
    if not zones:
        return jsonify({"error": "zones required"}), 400
    return jsonify(predict(zones))


@bp.get("/patients")
@jwt_required()
def list_patients():
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if u and u.role.value == "patient" and u.patient_id:
        p = db.session.get(Patient, u.patient_id)
        if not p:
            return jsonify([])
        return jsonify(
            [
                {
                    "id": p.id,
                    "display_name": p.display_name,
                    "external_ref": p.external_ref,
                    "created_at": p.created_at.isoformat(),
                }
            ]
        )
    q = Patient.query.order_by(Patient.created_at.desc()).all()
    return jsonify(
        [
            {
                "id": p.id,
                "display_name": p.display_name,
                "external_ref": p.external_ref,
                "created_at": p.created_at.isoformat(),
            }
            for p in q
        ]
    )


@bp.post("/patients")
@jwt_required()
def create_patient():
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if not u or u.role.value not in ("doctor", "admin"):
        return jsonify({"error": "forbidden", "message": "Only clinical staff can create patients."}), 403

    data = request.get_json(silent=True) or {}
    name = (data.get("display_name") or "").strip()
    if not name:
        return jsonify({"error": "display_name required"}), 400
    p = Patient(
        display_name=name,
        external_ref=data.get("external_ref"),
        notes=data.get("notes"),
    )
    db.session.add(p)
    db.session.commit()
    return jsonify({"id": p.id, "display_name": p.display_name}), 201


@bp.post("/patients/<pid>/readings/manual")
@jwt_required()
def manual_reading(pid):
    """Record a clinician-entered zone map using the patient's linked device."""
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if _forbidden_patient_access(u, pid):
        return jsonify({"error": "forbidden"}), 403

    data = request.get_json(silent=True) or {}
    zones = data.get("zones")
    if not isinstance(zones, dict) or not zones:
        return jsonify({"error": "zones object required"}), 400

    vals = [float(zones.get(k, 0)) for k in ZONE_KEYS_ORDER]
    avg = sum(vals) / len(vals)
    maxp = max(vals)

    dev = Device.query.filter_by(patient_id=pid).first()
    if not dev:
        return jsonify(
            {
                "error": "no_device",
                "message": "Link a brace device to this patient before saving manual readings.",
            }
        ), 400

    reading = SensorReading(
        device_id=dev.id,
        patient_id=pid,
        zones=zones,
        avg_pressure=avg,
        max_pressure=maxp,
        battery_mv=None,
    )
    db.session.add(reading)
    db.session.flush()
    alerts_service.evaluate_reading(reading, zones)
    db.session.commit()

    ml = predict(zones)
    return jsonify({"reading_id": reading.id, "ml": ml}), 201


@bp.get("/patients/<pid>/readings")
@jwt_required()
def patient_readings(pid):
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if _forbidden_patient_access(u, pid):
        return jsonify({"error": "forbidden"}), 403

    limit = min(int(request.args.get("limit", 120)), 500)
    since = request.args.get("since")
    q = SensorReading.query.filter_by(patient_id=pid)
    if since:
        try:
            t = datetime.fromisoformat(since.replace("Z", "+00:00"))
            q = q.filter(SensorReading.ts >= t.replace(tzinfo=None))
        except ValueError:
            pass
    rows = q.order_by(SensorReading.ts.desc()).limit(limit).all()
    rows = list(reversed(rows))
    return jsonify(
        [
            {
                "id": r.id,
                "ts": r.ts.isoformat(),
                "zones": r.zones,
                "avg_pressure": r.avg_pressure,
                "max_pressure": r.max_pressure,
                "battery_mv": r.battery_mv,
            }
            for r in rows
        ]
    )


@bp.get("/patients/<pid>/latest")
@jwt_required()
def patient_latest(pid):
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if _forbidden_patient_access(u, pid):
        return jsonify({"error": "forbidden"}), 403

    r = (
        SensorReading.query.filter_by(patient_id=pid)
        .order_by(SensorReading.ts.desc())
        .first()
    )
    if not r:
        return jsonify({"reading": None})
    ml = predict(r.zones or {})
    return jsonify(
        {
            "reading": {
                "id": r.id,
                "ts": r.ts.isoformat(),
                "zones": r.zones,
                "avg_pressure": r.avg_pressure,
                "max_pressure": r.max_pressure,
            },
            "ml": ml,
        }
    )


@bp.get("/patients/<pid>/alerts")
@jwt_required()
def patient_alerts(pid):
    rows = (
        Alert.query.filter_by(patient_id=pid)
        .order_by(Alert.created_at.desc())
        .limit(50)
        .all()
    )
    return jsonify(
        [
            {
                "id": a.id,
                "severity": a.severity.value,
                "code": a.code,
                "message": a.message,
                "acknowledged": a.acknowledged,
                "created_at": a.created_at.isoformat(),
            }
            for a in rows
        ]
    )


@bp.post("/patients/<pid>/alerts/<aid>/ack")
@jwt_required()
def ack_alert(pid, aid):
    a = db.session.get(Alert, aid)
    if not a or a.patient_id != pid:
        return jsonify({"error": "not found"}), 404
    a.acknowledged = True
    db.session.commit()
    return jsonify({"status": "ok"})


@bp.get("/devices")
@jwt_required()
def list_devices():
    return jsonify(
        [
            {
                "id": d.id,
                "serial": d.serial,
                "name": d.name,
                "patient_id": d.patient_id,
                "last_seen_at": d.last_seen_at.isoformat() if d.last_seen_at else None,
            }
            for d in Device.query.all()
        ]
    )


@bp.post("/assistant/chat")
@jwt_required()
def assistant_chat():
    """Rule-based clinical copilot (swap for LLM + RAG in production)."""
    data = request.get_json(silent=True) or {}
    msg = (data.get("message") or "").strip()
    ctx = data.get("context") or {}
    latest = ctx.get("latest_ml") or {}
    risk = latest.get("risk_level", "low")
    label = latest.get("posture_label", "ok")

    reply = (
        f"Based on the current label '{label}' and risk '{risk}', "
        "recommend verifying strap symmetry and ensuring continuous skin contact without hot spots. "
        "If peak pressure remains elevated for more than 15 minutes, loosen the upper thoracic strap one notch and reassess."
    )
    if risk == "high":
        reply += " Escalate to clinician review if discomfort or numbness is reported."

    return jsonify({"reply": reply, "model": "spinex-rules-v1"})


@bp.get("/analytics/patient/<pid>/summary")
@jwt_required()
def analytics_summary(pid):
    """Predictive-style summary from recent readings (simple stats)."""
    days = min(int(request.args.get("days", 1)), 14)
    since = datetime.utcnow() - timedelta(days=days)
    rows = (
        SensorReading.query.filter(SensorReading.patient_id == pid, SensorReading.ts >= since)
        .order_by(SensorReading.ts.asc())
        .all()
    )
    if not rows:
        return jsonify({"trend": "insufficient_data", "avg_peak": None, "forecast_note": None})

    peaks = [r.max_pressure for r in rows]
    avg_peak = sum(peaks) / len(peaks)
    first_half = peaks[: len(peaks) // 2] or peaks
    second_half = peaks[len(peaks) // 2 :] or peaks
    m1 = sum(first_half) / len(first_half)
    m2 = sum(second_half) / len(second_half)
    trend = "stable"
    if m2 > m1 + 0.05:
        trend = "worsening_load"
    elif m2 < m1 - 0.05:
        trend = "improving"

    forecast = None
    if trend == "worsening_load" and avg_peak > 0.65:
        forecast = "Risk of skin stress may increase without strap adjustment in next session."

    return jsonify(
        {
            "window_days": days,
            "samples": len(rows),
            "avg_peak_pressure": round(avg_peak, 4),
            "trend": trend,
            "forecast_note": forecast,
        }
    )
