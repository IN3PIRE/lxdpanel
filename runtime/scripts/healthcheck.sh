#!/bin/bash
set -e

API_HOST="${API_HOST:-localhost}"
API_PORT="${API_PORT:-3000}"
HEALTH_URL="http://${API_HOST}:${API_PORT}/api/health"

# ─── Perform Health Check ───────────────────────────────────
response=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "${HEALTH_URL}" 2>/dev/null || echo "000")

if [ "${response}" = "200" ]; then
    echo "[HEALTH] OK — API responded with HTTP ${response}"
    exit 0
else
    echo "[HEALTH] FAIL — API responded with HTTP ${response}"
    exit 1
fi
