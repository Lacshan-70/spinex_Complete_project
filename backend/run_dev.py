"""Development server: python run_dev.py"""
from __future__ import annotations

import os
from pathlib import Path

from spinex_app import create_app

app = create_app()


def _is_truthy(value: str | None) -> bool:
    return str(value or "").strip().lower() in {"1", "true", "yes", "on"}


def _default_cert_paths() -> tuple[str, str]:
    root = Path(__file__).resolve().parent.parent
    cert_dir = root / ".certs"
    return str(cert_dir / "localhost-cert.pem"), str(cert_dir / "localhost-key.pem")


if __name__ == "__main__":
    host = os.environ.get("FLASK_RUN_HOST", "0.0.0.0")
    port = int(os.environ.get("FLASK_RUN_PORT", "8000"))
    debug = _is_truthy(os.environ.get("FLASK_DEBUG", "1"))
    ssl_context = None

    if _is_truthy(os.environ.get("SPINEX_DEV_HTTPS")):
        default_cert, default_key = _default_cert_paths()
        cert_path = os.environ.get("DEV_SSL_CERT_PATH", default_cert)
        key_path = os.environ.get("DEV_SSL_KEY_PATH", default_key)

        if not (os.path.exists(cert_path) and os.path.exists(key_path)):
            raise SystemExit(
                "Local HTTPS is enabled but the certificate files were not found. "
                "Generate them with tools\\generate-localhost-cert.ps1 first."
            )
        ssl_context = (cert_path, key_path)

    app.run(host=host, port=port, debug=debug, ssl_context=ssl_context)
