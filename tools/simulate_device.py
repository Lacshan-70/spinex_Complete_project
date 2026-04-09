"""Post synthetic ingest payloads for dashboard demos (no hardware)."""
from __future__ import annotations

import json
import os
import random
import time
import urllib.error
import urllib.request

API = os.environ.get("SPINEX_API", "http://127.0.0.1:8000")
API_KEY = os.environ.get("SPINEX_DEVICE_KEY", "dev-spinex-change-me-in-production")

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
    while True:
        base = [random.random() * 0.4 + 0.2 for _ in ZONES]
        if random.random() < 0.15:
            i = random.randrange(len(ZONES))
            base[i] = min(0.95, base[i] + 0.35)
        avg = sum(base) / len(base)
        maxp = max(base)
        body = {
            "device_serial": "ESP32-DEV-001",
            "battery_mv": 3700,
            "firmware": "1.0.0-sim",
            "avg_pressure": avg,
            "max_pressure": maxp,
            "zones": {k: base[i] for i, k in enumerate(ZONES)},
        }
        data = json.dumps(body).encode("utf-8")
        req = urllib.request.Request(
            f"{API}/api/v1/ingest",
            data=data,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-API-Key": API_KEY,
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                print(resp.status, resp.read()[:120])
        except urllib.error.HTTPError as e:
            print("HTTP", e.code, e.read().decode()[:200])
        time.sleep(1.2)


if __name__ == "__main__":
    main()
