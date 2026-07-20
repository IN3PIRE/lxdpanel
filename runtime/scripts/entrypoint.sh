#!/bin/bash
set -e

echo "============================================"
echo "  LxDPanel — Entrypoint"
echo "============================================"

# ─── Required Environment Variables ─────────────────────────
REQUIRED_VARS=("DATABASE_URL" "JWT_SECRET")
MISSING=0

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        echo "[ERROR] Missing required environment variable: $var"
        MISSING=1
    fi
done

if [ "$MISSING" -eq 1 ]; then
    echo "[FATAL] Aborting startup due to missing configuration."
    exit 1
fi

# ─── Database — Prisma Migrations ───────────────────────────
echo "[DB] Running Prisma migrations..."
npx prisma migrate deploy --schema=/app/server/prisma/schema.prisma

if [ $? -ne 0 ]; then
    echo "[ERROR] Database migration failed."
    exit 1
fi
echo "[DB] Migrations applied successfully."

# ─── Seed Demo Data ─────────────────────────────────────────
echo "[DB] Checking if seeding is needed..."
npx prisma db seed --schema=/app/server/prisma/schema.prisma 2>/dev/null || true

echo "[APP] Starting Node.js server..."

# ─── Graceful Shutdown ──────────────────────────────────────
cleanup() {
    echo "[SHUTDOWN] Received SIGTERM/SIGINT — shutting down gracefully..."
    kill -TERM "$PID" 2>/dev/null || true
    wait "$PID" 2>/dev/null || true
    echo "[SHUTDOWN] Server stopped."
    exit 0
}
trap cleanup SIGTERM SIGINT

# ─── Start Server ───────────────────────────────────────────
node /app/server/dist/index.js &

PID=$!
echo "[APP] Server started (PID: $PID)"

wait "$PID"
