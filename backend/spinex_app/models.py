import enum
import uuid
from datetime import datetime

from spinex_app.extensions import db


def _uuid():
    return str(uuid.uuid4())


class UserRole(str, enum.Enum):
    doctor = "doctor"
    patient = "patient"
    admin = "admin"


class AlertSeverity(str, enum.Enum):
    info = "info"
    warn = "warn"
    critical = "critical"


class Patient(db.Model):
    __tablename__ = "patients"

    id = db.Column(db.String(36), primary_key=True, default=_uuid)
    external_ref = db.Column(db.String(128), unique=True, nullable=True)
    display_name = db.Column(db.String(256), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    devices = db.relationship("Device", back_populates="patient")
    readings = db.relationship("SensorReading", back_populates="patient")
    alerts = db.relationship("Alert", back_populates="patient")


class Device(db.Model):
    __tablename__ = "devices"

    id = db.Column(db.String(36), primary_key=True, default=_uuid)
    patient_id = db.Column(db.String(36), db.ForeignKey("patients.id"), nullable=True)
    name = db.Column(db.String(128), nullable=False)
    serial = db.Column(db.String(128), unique=True, nullable=False)
    api_key_hash = db.Column(db.String(64), nullable=False)
    firmware_version = db.Column(db.String(32), nullable=True)
    last_seen_at = db.Column(db.DateTime, nullable=True)

    patient = db.relationship("Patient", back_populates="devices")
    readings = db.relationship("SensorReading", back_populates="device")


class SensorReading(db.Model):
    __tablename__ = "sensor_readings"

    id = db.Column(db.String(36), primary_key=True, default=_uuid)
    device_id = db.Column(db.String(36), db.ForeignKey("devices.id"), nullable=False)
    patient_id = db.Column(db.String(36), db.ForeignKey("patients.id"), nullable=True)
    ts = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)
    zones = db.Column(db.JSON, nullable=False)
    avg_pressure = db.Column(db.Float, nullable=False)
    max_pressure = db.Column(db.Float, nullable=False)
    battery_mv = db.Column(db.Integer, nullable=True)

    device = db.relationship("Device", back_populates="readings")
    patient = db.relationship("Patient", back_populates="readings")


class Alert(db.Model):
    __tablename__ = "alerts"

    id = db.Column(db.String(36), primary_key=True, default=_uuid)
    patient_id = db.Column(db.String(36), db.ForeignKey("patients.id"), nullable=False)
    severity = db.Column(db.Enum(AlertSeverity), nullable=False)
    code = db.Column(db.String(64), nullable=False)
    message = db.Column(db.Text, nullable=False)
    reading_id = db.Column(db.String(36), db.ForeignKey("sensor_readings.id"), nullable=True)
    acknowledged = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    patient = db.relationship("Patient", back_populates="alerts")


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.String(36), primary_key=True, default=_uuid)
    email = db.Column(db.String(256), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.Enum(UserRole), nullable=False, default=UserRole.doctor)
    patient_id = db.Column(db.String(36), db.ForeignKey("patients.id"), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
