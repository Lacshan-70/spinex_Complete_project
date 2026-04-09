import bcrypt
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity

from spinex_app.extensions import db
from spinex_app.models import User, UserRole

bp = Blueprint("auth", __name__)


@bp.post("/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = data.get("role") or "doctor"
    if not email or len(password) < 8:
        return jsonify({"error": "email and password (8+ chars) required"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "email already registered"}), 409
    pw_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
    ur = UserRole.doctor
    if role == "patient":
        ur = UserRole.patient
    elif role == "admin":
        ur = UserRole.admin
    u = User(email=email, password_hash=pw_hash, role=ur, patient_id=data.get("patient_id"))
    db.session.add(u)
    db.session.commit()
    return jsonify({"id": u.id, "email": u.email, "role": u.role.value}), 201


@bp.post("/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    u = User.query.filter_by(email=email).first()
    if not u or not bcrypt.checkpw(password.encode("utf-8"), u.password_hash.encode("utf-8")):
        return jsonify({"error": "invalid credentials"}), 401
    token = create_access_token(identity=u.id, additional_claims={"role": u.role.value})
    return jsonify({"access_token": token, "role": u.role.value, "patient_id": u.patient_id})


@bp.get("/auth/me")
@jwt_required()
def me():
    uid = get_jwt_identity()
    u = db.session.get(User, uid)
    if not u:
        return jsonify({"error": "not found"}), 404
    return jsonify(
        {"id": u.id, "email": u.email, "role": u.role.value, "patient_id": u.patient_id}
    )
