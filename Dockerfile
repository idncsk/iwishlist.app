# syntax=docker/dockerfile:1

# ── deps ────────────────────────────────────────────────────────────────
FROM node:24-slim AS deps
WORKDIR /app
# Toolchain for better-sqlite3's native module (build stages only).
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ── build ───────────────────────────────────────────────────────────────
FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/ may be missing in a fresh clone (git does not keep empty folders).
RUN mkdir -p public && npm run build

# ── runtime ─────────────────────────────────────────────────────────────
FROM node:24-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL=file:/data/iwishlist.db \
    TRUST_PROXY=true

RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app \
 && mkdir -p /data && chown app:app /data

# Standalone server + its traced deps (incl. drizzle/ migrations and fonts).
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/scripts/backup.mjs ./scripts/backup.mjs

USER app
VOLUME ["/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Migrations run automatically on start (src/instrumentation.ts).
CMD ["node", "server.js"]
