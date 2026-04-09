# SPINEX database design

## Entity-relationship summary

- **Patient**: Human subject; links to many devices and readings.
- **Device**: ESP32 unit; `api_key_hash` for ingest authentication; optional `patient_id`.
- **SensorReading**: Time-series row — timestamp, JSON `zones` (per-sensor pressure map), aggregates `avg_pressure`, `max_pressure`.
- **Alert**: Triggered when thresholds or ML risk exceed limits; links to patient and optional reading.

## Tables (logical)

### patients

| Column | Type | Notes |
|--------|------|--------|
| id | UUID PK | |
| external_ref | String | Hospital MRN |
| display_name | String | Pseudonym for UI |
| date_of_birth | Date | Optional |
| notes | Text | Clinical notes |
| created_at | DateTime | |

### devices

| Column | Type | Notes |
|--------|------|--------|
| id | UUID PK | |
| patient_id | FK → patients | Nullable until assigned |
| name | String | e.g. "Brace-A-ESP32" |
| api_key_hash | String | SHA-256 of API key |
| firmware_version | String | |
| last_seen_at | DateTime | |

### sensor_readings

| Column | Type | Notes |
|--------|------|--------|
| id | UUID PK | |
| device_id | FK → devices | |
| patient_id | FK → patients | Denormalized for fast queries |
| ts | DateTime | UTC |
| zones | JSON | `{"cervical": 0.42, "thoracic_upper": ...}` normalized 0–1 |
| avg_pressure | Float | |
| max_pressure | Float | |
| battery_mv | Integer | Optional |

### alerts

| Column | Type | Notes |
|--------|------|--------|
| id | UUID PK | |
| patient_id | FK | |
| severity | Enum | info, warn, critical |
| code | String | e.g. UNEVEN_PRESSURE, HIGH_PEAK |
| message | Text | |
| reading_id | FK | Nullable |
| acknowledged | Boolean | |
| created_at | DateTime | |

### users (dashboard login)

| Column | Type | Notes |
|--------|------|--------|
| id | UUID PK | |
| email | String unique | |
| password_hash | String | bcrypt |
| role | Enum | doctor, patient, admin |

Indexes: `(patient_id, ts DESC)`, `(device_id, ts DESC)`, `alerts(patient_id, created_at DESC)`.

## Retention

- Raw readings: configurable TTL (e.g. 90 days) with aggregation to hourly rollups for long-term analytics.
