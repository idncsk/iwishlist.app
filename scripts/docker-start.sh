#!/bin/sh
set -e

node /app/packages/server/src/server.js &
cd /app/packages/client && exec npx next start -H 0.0.0.0 -p "${WEB_PORT:-3000}"
