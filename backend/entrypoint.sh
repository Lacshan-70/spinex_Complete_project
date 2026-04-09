#!/bin/sh
set -eu

DB_INIT_MAX_ATTEMPTS="${DB_INIT_MAX_ATTEMPTS:-20}"
DB_INIT_SLEEP_SECONDS="${DB_INIT_SLEEP_SECONDS:-3}"
ATTEMPT=1

until python -m spinex_app.cli init-db; do
  if [ "$ATTEMPT" -ge "$DB_INIT_MAX_ATTEMPTS" ]; then
    echo "Database initialization failed after ${ATTEMPT} attempts."
    exit 1
  fi

  echo "Database not ready yet. Retrying (${ATTEMPT}/${DB_INIT_MAX_ATTEMPTS})..."
  ATTEMPT=$((ATTEMPT + 1))
  sleep "$DB_INIT_SLEEP_SECONDS"
done

if [ "${SEED_DEMO_DATA:-0}" = "1" ]; then
  python -m spinex_app.cli seed-demo
fi

exec gunicorn \
  --workers "${GUNICORN_WORKERS:-4}" \
  --bind "0.0.0.0:${PORT:-8000}" \
  --timeout "${GUNICORN_TIMEOUT:-120}" \
  wsgi:app
