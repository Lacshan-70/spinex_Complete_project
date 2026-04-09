# SPINEX — Smart Spinal Orthosis Monitoring System

Production-oriented IoT stack for real-time spinal brace pressure monitoring, ML-assisted posture analysis, and clinician dashboards.

## System architecture

```mermaid
flowchart TB
  subgraph Wearable["Wearable Layer"]
    FSR[FSR 402 sensors]
    ESP[ESP32 + LiPo]
    FSR --> ESP
  end

  subgraph Edge["Edge / Network"]
    WiFi[WiFi 802.11]
    ESP --> WiFi
  end

  subgraph Cloud["Application Layer"]
    API[Flask REST API]
    DB[(SQLite / PostgreSQL)]
    ML[Scikit-learn inference]
    API --> DB
    API --> ML
  end

  subgraph Clients["Clients"]
    WEB[React Dashboard]
    MOB[Mobile / PWA]
    DOC[Clinician portal]
  end

  WiFi --> API
  WEB --> API
  MOB --> API
  DOC --> API
```

### Data flow

1. FSR analog values → ESP32 ADC multiplexing.
2. ESP32 batches readings → HTTPS/HTTP POST JSON to `/api/v1/ingest`.
3. API persists `SensorReading`, evaluates thresholds → `Alert`.
4. Optional `/api/v1/ml/predict` for posture / uneven-pressure labels.
5. React polls/WebSocket-ready endpoints for live charts and 3D spine heatmap.

## Repository layout

| Path | Purpose |
|------|---------|
| `firmware/esp32_spinex/` | Arduino/ESP32 sketch |
| `backend/` | Flask API, SQLAlchemy models, ML wrapper |
| `ml/` | Training scripts, evaluation, export to `backend/ml_artifacts/` |
| `frontend/` | React (Vite) dashboard |
| `mobile/` | Expo React Native companion (optional) |
| `docs/DATABASE.md` | Schema notes |

## Quick start

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m spinex_app.cli init-db
python -m spinex_app.cli seed-demo
python run_dev.py
```

> Production: `gunicorn -w 4 -b 0.0.0.0:8000 wsgi:app` from the `backend` directory (set `DATABASE_URL` and secrets via environment).

### 2. Train ML model (optional; demo model may already exist)

```bash
cd ml
pip install -r requirements.txt
python train_model.py
```

### 3. Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Leave `VITE_API_URL` blank to use the local proxy during development, or set it to your backend if you are hosting the API elsewhere.

### Local HTTPS on localhost

To run the dev stack over HTTPS on `localhost`, generate a local certificate and trust it in your current Windows user profile:

```powershell
powershell -ExecutionPolicy Bypass -File tools\generate-localhost-cert.ps1 -Trust
start-all.bat
```

This starts:

- Frontend: `https://localhost:5173`
- Backend: `https://127.0.0.1:8000`

### 4. Firmware

Open `firmware/esp32_spinex/esp32_spinex.ino` in Arduino IDE, set `WIFI_SSID`, `WIFI_PASS`, `API_HOST`, `DEVICE_API_KEY` (from seeded device), upload to ESP32.

### 5. Demo without hardware

With the API running, stream synthetic readings:

```bash
python tools/simulate_device.py
```

Optional env: `SPINEX_API`, `SPINEX_DEVICE_KEY`.

### 6. Mobile (Expo)

```bash
cd mobile
npm install
npx expo start
```

Set `EXPO_PUBLIC_SPINEX_API` to your LAN IP + port so a device can reach the Flask host. For PostgreSQL, install `psycopg2-binary` in the backend venv and set `DATABASE_URL`.

## Deployment (production)

### Docker deployment baseline

The repository now includes production Docker assets for:

- `backend/Dockerfile`: Flask + Gunicorn API container
- `frontend/Dockerfile`: Vite build served by Nginx
- `frontend/nginx.conf`: SPA routing + `/api` reverse proxy to the backend
- `docker-compose.yml`: PostgreSQL + backend + frontend stack
- `.env.deploy.example`: deployment environment template

Run the production stack locally or on any Docker host:

```bash
copy .env.deploy.example .env
docker compose up --build -d
```

Default endpoints after startup:

- Frontend: `http://localhost`
- API health: `http://localhost/health`
- API routes: `http://localhost/api/v1/...`

Notes:

1. **Database**: By default the compose stack provisions PostgreSQL. You can also override `DATABASE_URL` for managed services such as RDS, Supabase, or Neon.
2. **Secrets**: Replace `SECRET_KEY`, `JWT_SECRET_KEY`, and the database password before deploying publicly.
3. **Demo seed**: `SEED_DEMO_DATA=1` seeds the demo clinician, patient, and device records on startup. Set it to `0` for a clean production database.
4. **Device traffic**: ESP32 devices can target the same public host on `/api/v1/ingest`, which Nginx forwards to the backend container.
5. **TLS**: Terminate HTTPS at your ingress layer or front the stack with Caddy, Nginx Proxy Manager, Traefik, or your cloud load balancer.
6. **MQTT (future)**: Replace HTTP ingest with MQTT for lower latency; API structure stays similar.

## Security notes

- Use per-device API keys; never commit `.env`.
- For HIPAA-style deployments, add encryption at rest, audit logs, and BAA with your cloud provider.

## Future enhancements

- **Cloud**: AWS IoT Core + Timestream for telemetry; Lambda for alerting.
- **Mobile**: Full offline cache + BLE provisioning (see `mobile/`).
- **AI assistant**: Replace rule-based chat with RAG over patient summaries + LLM API.
- **Edge ML**: TensorFlow Lite on ESP32-S3 for local anomaly detection.

## License

MIT — hackathon and research use.
