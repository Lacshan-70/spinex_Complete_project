"""CLI: python -m spinex_app.cli init-db | seed-demo"""
from __future__ import annotations

import argparse

from spinex_app import create_app
from spinex_app.crypto_util import hash_api_key
from spinex_app.extensions import db
from spinex_app.models import Device, Patient, User, UserRole


def init_db():
    app = create_app()
    with app.app_context():
        db.create_all()
        print("Database tables created.")


def seed_demo():
    app = create_app()
    with app.app_context():
        db.create_all()

        api_key = "dev-spinex-change-me-in-production"
        h = hash_api_key(api_key)

        p = Patient.query.filter_by(display_name="Demo Patient").first()
        if not p:
            p = Patient(display_name="Demo Patient", external_ref="MRN-DEMO-001", notes="Seeded demo subject")
            db.session.add(p)
            db.session.commit()

        d = Device.query.filter_by(serial="ESP32-DEV-001").first()
        if not d:
            d = Device(
                name="Prototype Brace A",
                serial="ESP32-DEV-001",
                api_key_hash=h,
                patient_id=p.id,
                firmware_version="1.0.0",
            )
            db.session.add(d)
            db.session.commit()

        doc = User.query.filter_by(email="doctor@spinex.local").first()
        if not doc:
            import bcrypt

            pw = bcrypt.hashpw(b"spinex-demo-2026", bcrypt.gensalt()).decode("utf-8")
            doc = User(email="doctor@spinex.local", password_hash=pw, role=UserRole.doctor)
            db.session.add(doc)
            db.session.commit()

        pat_user = User.query.filter_by(email="patient@spinex.local").first()
        if not pat_user:
            import bcrypt

            pw = bcrypt.hashpw(b"spinex-demo-2026", bcrypt.gensalt()).decode("utf-8")
            pat_user = User(
                email="patient@spinex.local",
                password_hash=pw,
                role=UserRole.patient,
                patient_id=p.id,
            )
            db.session.add(pat_user)
            db.session.commit()

        print("Seed complete.")
        print(f"  Patient: {p.id} — {p.display_name}")
        print(f"  Device API key (store securely): {api_key}")
        print("  Doctor login: doctor@spinex.local / spinex-demo-2026")
        print("  Patient login: patient@spinex.local / spinex-demo-2026")


def main():
    p = argparse.ArgumentParser(description="SPINEX backend CLI")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init-db")
    sub.add_parser("seed-demo")
    args = p.parse_args()
    if args.cmd == "init-db":
        init_db()
    elif args.cmd == "seed-demo":
        seed_demo()


if __name__ == "__main__":
    main()
