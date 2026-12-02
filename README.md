# iwishlist.app

Make a wish list, share it, and let friends and family reserve gifts anonymously, so nobody gets the same book or the same pair of shoes twice.

One deployment serves several domains: **iwishlist.app** (international, English) and **darujmi.sk** (Slovakia, Slovak). Accounts and lists are shared; branding, language, share links and emails follow the domain. Requirements: [docs/PRD.md](docs/PRD.md).

## Stack

Next.js 16 (App Router, one process) · TypeScript · Tailwind + shadcn/ui · Better Auth (Google, Facebook, email) · SQLite via Drizzle + better-sqlite3 (local file, migrations applied on start) · Node 24.

## Development

```bash
npm install
cp .env.example .env      # only BETTER_AUTH_SECRET is needed for local dev
npm run dev
```

- <http://localhost:3000> is the iWishlist site (English), <http://darujmi.localhost:3000> the darujmi.sk site (Slovak). Without `SITES` set, dev uses these two.
- Without `SMTP_HOST`, emails (verification, reset, reminders) are printed to the console; open the link from there.
- Google/Facebook buttons appear only when their client ID and secret are set.

| Script | |
|---|---|
| `npm run dev` / `build` | Next.js |
| `npm run start` | Runs the production build in place: loads `.env`, copies static assets, keeps the database in `./data` |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm run db:generate` | Create a SQL migration after editing `src/db/schema.ts` |
| `npm run backup` | Online SQLite backup (`BACKUP_DIR`, `BACKUP_KEEP`) |

## Configuration

All configuration is environment variables; see [.env.example](.env.example). The important one is `SITES`, a JSON array of domains (the first is the default). Requests for any other host are redirected to the default site.

## Deployment

The app speaks plain HTTP on port 3000; **nginx terminates TLS** for every domain. Template: [deploy/nginx/iwishlist.conf.template](deploy/nginx/iwishlist.conf.template).

**Proxmox LXC (Debian 13):**

```bash
REPO_URL=<git url> bash scripts/setup-lxc.sh   # once: Node 24, user, dirs, systemd units
nano /etc/iwishlist/env                         # SITES, OAuth keys, SMTP
/opt/iwishlist/src/scripts/deploy.sh            # build, switch release, restart, health check
```

Database: `/var/lib/iwishlist/iwishlist.db`, nightly backups in `/var/backups/iwishlist` (systemd timer, 14 kept), plus a backup before every deploy.

**Docker:**

```bash
cp .env.example .env && nano .env
docker compose up -d --build                    # app on 127.0.0.1:3000, data in the `data` volume
docker compose --profile nginx up -d            # optional: nginx in compose as well
docker compose exec app node scripts/backup.mjs # backup to /data/backups
```

Before launch, complete the Google / Meta setup checklist in [PRD §6.4](docs/PRD.md) (redirect URIs for every domain, privacy and data-deletion URLs, Facebook app in Live mode) and review the draft legal texts in `src/content/legal.tsx`.

The earlier client/server prototype is preserved at git tag `legacy-v0`.
