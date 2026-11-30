#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

API_PORT="${API_PORT:-3001}"
WEB_PORT="${WEB_PORT:-3000}"
JWT_SECRET="${JWT_SECRET:-$(openssl rand -base64 32)}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost:${WEB_PORT}}"

if docker compose version &>/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose &>/dev/null; then
  COMPOSE="docker-compose"
else
  echo "Docker Compose not found."
  exit 1
fi

cat > .env <<EOF
JWT_SECRET=${JWT_SECRET}
FRONTEND_URL=${FRONTEND_URL}
API_PORT=${API_PORT}
WEB_PORT=${WEB_PORT}
EOF

echo "Building and starting db + app..."
$COMPOSE up -d --build

for i in $(seq 1 30); do
  if curl -sf "http://localhost:${API_PORT}/health" >/dev/null 2>&1; then
    echo "API healthy at :${API_PORT}"
    echo "Web at :${WEB_PORT} — point your nginx ingress at these ports"
    exit 0
  fi
  sleep 2
done

echo "Health check failed:"
$COMPOSE logs --tail=30
exit 1
