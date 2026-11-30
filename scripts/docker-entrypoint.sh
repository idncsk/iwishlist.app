#!/bin/sh
set -e

cd /app/packages/server
npx prisma db push --accept-data-loss 2>/dev/null || npx prisma db push

exec "$@"
