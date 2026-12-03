#!/usr/bin/env bash
# Build and (re)start iwishlist on a host provisioned by setup-lxc.sh. Idempotent.
# Builds into a fresh release directory and switches the `current` symlink,
# so a failed build never takes the running app down.
#
# Run as root, or as the app user (with sudo rights for systemctl).
# Settings come from the file setup-lxc.sh saved; flags override them:
#
#   scripts/deploy.sh
#   scripts/deploy.sh --branch staging --no-pull
#   scripts/deploy.sh --help
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/config.sh"

PULL=1
iw_parse "$@"
for arg in "${IW_REST[@]}"; do
  case "$arg" in
    --no-pull) PULL=0 ;;
    -h | --help)
      echo "Usage: $0 [options]"; echo; iw_usage
      echo "  --no-pull          build the checkout as it is (no git fetch/merge)"
      exit 0 ;;
    *) echo "Unknown option: $arg (see --help)" >&2; exit 2 ;;
  esac
done

echo ">> Settings:"; iw_print

# The database must live outside the releases: a relative DATABASE_URL in the
# env file (as in .env.example) resolves inside the release the service runs
# from, so every deploy would start with an empty database.
DB_URL="$(iw_env_get DATABASE_URL)"
if [[ -n "$DB_URL" && "${DB_URL#file:}" != /* ]]; then
  {
    echo "!! $ENV_FILE has a relative DATABASE_URL ($DB_URL)."
    echo "   It must be absolute, e.g. DATABASE_URL=file:$DATA_DIR/iwishlist.db"
    echo "   Data written so far is in $APP_DIR/releases/*/data/. Move it there first."
  } >&2
  exit 1
fi
cd "$SRC_DIR"
iw_fix_permissions

if [[ $PULL -eq 1 ]]; then
  as_app git fetch --quiet origin "$BRANCH"
  # package-lock.json is generated; a stray `npm install` on the server must not
  # block (webhook) deploys. Any other local change still stops the merge below.
  if ! as_app git diff --quiet -- package-lock.json; then
    echo ">> Discarding local changes to package-lock.json"
    as_app git checkout --quiet -- package-lock.json
  fi
  as_app git checkout --quiet "$BRANCH"
  # Fast-forward only: never throws away local commits or edits in the checkout.
  as_app git merge --quiet --ff-only "origin/$BRANCH"
fi
REV=$(as_app git rev-parse --short HEAD)

as_app npm ci --no-audit --no-fund
as_app env NEXT_TELEMETRY_DISABLED=1 npm run build

if [[ ! -f .next/standalone/server.js ]]; then
  {
    echo "!! The build did not produce .next/standalone/server.js."
    echo "   next.config.ts must keep output: \"standalone\". Contents of .next:"
    ls -la .next || true
  } >&2
  exit 1
fi

DEST="$APP_DIR/releases/$(date +%Y%m%d-%H%M%S)-$REV"
as_app mkdir -p "$DEST/scripts"
as_app cp -a .next/standalone/. "$DEST/"
as_app cp -a .next/static "$DEST/.next/static"
# public/ is optional (git does not keep it while it is empty).
if [[ -d public ]]; then as_app cp -a public "$DEST/public"; fi
as_app cp scripts/backup.mjs "$DEST/scripts/"

# Keep the units in step with the settings (cheap; reloads systemd only on change).
iw_install_units

# Back up the database before migrations run on start.
if [[ -f "$DATA_DIR/iwishlist.db" && -e "$APP_DIR/current" ]]; then
  as_root systemctl start "$SERVICE-backup.service" || echo "!! pre-deploy backup failed"
fi

# Health check where the app actually listens (the env file decides).
LISTEN_PORT="$(iw_env_get PORT)"; LISTEN_PORT="${LISTEN_PORT:-$PORT}"
LISTEN_HOST="$(iw_env_get HOSTNAME)"
case "$LISTEN_HOST" in
  "" | 0.0.0.0 | "::" | "[::]") LISTEN_HOST=127.0.0.1 ;;
  *:*) LISTEN_HOST="[${LISTEN_HOST#[}"; LISTEN_HOST="${LISTEN_HOST%]}]" ;;
esac
HEALTH_URL="http://$LISTEN_HOST:$LISTEN_PORT/api/health"

as_app ln -sfn "$DEST" "$APP_DIR/current"
as_root systemctl restart "$SERVICE.service"

for _ in $(seq 1 30); do
  if curl -fs "$HEALTH_URL" >/dev/null 2>&1; then
    echo ">> Deployed $REV"
    # Keep the 5 newest releases. Never delete one holding data (a database
    # written there by mistake); say so instead.
    for old in $(ls -1dt "$APP_DIR"/releases/*/ | tail -n +6); do
      if [[ -e "$old/data" ]]; then echo "!! Keeping $old: it contains data/"; else rm -rf "$old"; fi
    done
    exit 0
  fi
  sleep 1
done
echo "!! Health check failed ($HEALTH_URL). Logs: journalctl -u $SERVICE -n 100" >&2
exit 1
