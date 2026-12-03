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
git clone <git url> /opt/iwishlist/src && cd /opt/iwishlist/src
sudo scripts/setup-lxc.sh      # once: Node 24, user, dirs, env file, systemd units
sudo nano /etc/iwishlist/env   # SITES, OAuth keys, SMTP; HOSTNAME/PORT = listen address
sudo scripts/deploy.sh         # pull, build, switch release, restart, health check
```

Paths, user, port and service name are configurable: `scripts/setup-lxc.sh --help`. Setup saves them to `/etc/<service>/deploy.conf`, so `deploy.sh` needs no flags afterwards (flags and same-named env vars still override). Example with an existing user and a checkout in its home:

```bash
sudo scripts/setup-lxc.sh --user webapps --app-dir /home/webapps/iwishlist \
  --data-dir /home/webapps/iwishlist/data --backup-dir /home/webapps/iwishlist/backups
scripts/deploy.sh              # as webapps (needs sudo for systemctl) or as root
```

`deploy.sh` builds the checkout it lives in (`--src` to change), fast-forwards it to `origin/main` (`--branch`, or `--no-pull` to build as is), and never discards local changes. Both scripts create missing folders and give the app user ownership of the checkout, data, backups and releases, so running them with `sudo` is safe. The service runs `server.js` from `<app-dir>/current` (`systemctl status iwishlist`, `journalctl -u iwishlist -f`), not from the app user's home. Database: `<data-dir>/iwishlist.db` (default `/var/lib/iwishlist`), nightly backups in `<backup-dir>` (systemd timer, 14 kept), plus a backup before every deploy.

**Auto-deploy on push** (after the setup above):

```bash
sudo scripts/setup-webhook.sh   # installs `webhook`, prints the GitHub settings and the nginx location
```

Every push to the deploy branch (`--branch`, default `main`, so also merged pull requests) runs `deploy.sh` in the background. Deploys never overlap; pushes during a deploy are folded into one follow-up. Logs: `journalctl -t iwishlist-deploy -f`. The checkout must be able to `git fetch` without a password (public repo or a deploy key for the app user). While the app restarts, nginx serves a stand-by page that reloads itself (the `@standby` location in the nginx template).

**Docker:**

```bash
cp .env.example .env && nano .env
docker compose up -d --build                    # app on 127.0.0.1:3000, data in the `data` volume
docker compose --profile nginx up -d            # optional: nginx in compose as well
docker compose exec app node scripts/backup.mjs # backup to /data/backups
```

Before launch, complete the Google / Meta setup checklist in [PRD §6.4](docs/PRD.md) (redirect URIs for every domain, privacy and data-deletion URLs, Facebook app in Live mode) and review the draft legal texts in `src/content/legal.tsx`.

The earlier client/server prototype is preserved at git tag `legacy-v0`.
