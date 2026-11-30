# darujmi.sk — Client (Next.js)

Next.js 15 frontend. Express API lives in `packages/server`. Run from **repo root**.

## Local development

```bash
npm install
npm run dev    # API :3001 + client :3000
```

Optional `packages/client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

Production builds use `/api` (same-origin via your nginx ingress).

## Docker

Two containers — no bundled nginx. Point your ingress at the exposed ports.

| Container | Role |
|-----------|------|
| `db` | Persistent volume for SQLite (`/data`) |
| `app` | Express :3001 + Next.js :3000 |

```bash
cp .env.example .env
docker compose up -d --build
```

| Port | Service |
|------|---------|
| 3001 | API — `/api/*`, `/health` |
| 3000 | Web |

**Ingress:** proxy `/api` → `:3001`, `/` → `:3000`. See `deploy/nginx/nginx.host.conf`.

### Environment (repo root `.env`)

| Variable | Default |
|----------|---------|
| `JWT_SECRET` | change in prod |
| `FRONTEND_URL` | `http://localhost:3000` |
| `API_PORT` | `3001` |
| `WEB_PORT` | `3000` |

```bash
docker compose logs -f app
docker compose down
```

More: [`DEPLOY.md`](../../DEPLOY.md)
