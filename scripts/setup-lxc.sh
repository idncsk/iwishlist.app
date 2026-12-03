#!/usr/bin/env bash
# One-time provisioning of a Debian/Ubuntu host or Proxmox LXC for iwishlist.
# Run as root (or with sudo). Safe to re-run: it only adds what is missing and
# re-renders the systemd units. Settings are saved for deploy.sh.
#
#   sudo scripts/setup-lxc.sh                                   # defaults (/opt/iwishlist, user iwishlist)
#   sudo scripts/setup-lxc.sh --user webapps --app-dir /home/webapps/iwishlist
#   sudo scripts/setup-lxc.sh --help
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/config.sh"

SKIP_PACKAGES=0
iw_parse "$@"
for arg in "${IW_REST[@]}"; do
  case "$arg" in
    --skip-packages) SKIP_PACKAGES=1 ;;
    -h | --help)
      echo "Usage: $0 [options]"; echo; iw_usage
      echo "  --skip-packages    don't install apt packages or Node.js"
      exit 0 ;;
    *) echo "Unknown option: $arg (see --help)" >&2; exit 2 ;;
  esac
done
[[ $EUID -eq 0 ]] || { echo "Run as root (sudo $0 ...)" >&2; exit 1; }

echo ">> Settings:"; iw_print

if [[ $SKIP_PACKAGES -eq 0 ]]; then
  apt-get update
  apt-get install -y ca-certificates curl git openssl sudo python3 make g++ # toolchain: better-sqlite3
  if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
    apt-get install -y nodejs
  fi
fi

if ! id "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi
# Only create the env file's folder; never re-own an existing one (it may be a checkout).
[[ -d "$(dirname "$ENV_FILE")" ]] || install -d -m 750 -o root -g "$APP_USER" "$(dirname "$ENV_FILE")"

if [[ ! -d "$SRC_DIR/.git" ]]; then
  [[ -n "$REPO_URL" ]] || { echo "No git checkout at $SRC_DIR; pass --repo URL to clone one." >&2; exit 1; }
  install -d -o "$APP_USER" -g "$APP_USER" "$SRC_DIR"
  sudo -u "$APP_USER" -H git clone "$REPO_URL" "$SRC_DIR"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  install -m 640 -o root -g "$APP_USER" "$SRC_DIR/.env.example" "$ENV_FILE"
  sed -i "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" "$ENV_FILE"
  # The env file overrides the unit's Environment=, so pin the DB path here too.
  sed -i "s|^DATABASE_URL=.*|DATABASE_URL=file:$DATA_DIR/iwishlist.db|" "$ENV_FILE"
  echo ">> Created $ENV_FILE. Set SITES, OAuth keys and SMTP in it before the first deploy."
fi

# The database must live outside the releases (deploy.sh refuses otherwise).
# Repair a relative DATABASE_URL, e.g. from an env file copied from .env.example,
# unless a release already holds data that would be left behind.
DB_URL="$(iw_env_get DATABASE_URL)"
if [[ -z "$DB_URL" ]]; then
  iw_env_default DATABASE_URL "file:$DATA_DIR/iwishlist.db"
elif [[ "${DB_URL#file:}" != /* ]]; then
  if compgen -G "$APP_DIR/releases/*/data/*.db" >/dev/null; then
    echo "!! $ENV_FILE has DATABASE_URL=$DB_URL and releases hold databases:" >&2
    ls -la "$APP_DIR"/releases/*/data/*.db >&2
    echo "   Move the one to keep to $DATA_DIR/iwishlist.db, then set DATABASE_URL=file:$DATA_DIR/iwishlist.db." >&2
    exit 1
  fi
  sed -i "s|^DATABASE_URL=.*|DATABASE_URL=file:$DATA_DIR/iwishlist.db|" "$ENV_FILE"
  echo ">> Set DATABASE_URL=file:$DATA_DIR/iwishlist.db in $ENV_FILE (was $DB_URL)"
fi

# Where the app listens (older env files may not have these yet).
iw_env_default HOSTNAME 127.0.0.1
iw_env_default PORT "$PORT"

iw_fix_permissions
iw_save_config
iw_install_units
systemctl enable "$SERVICE.service" "$SERVICE-backup.timer"

echo ">> Provisioned (settings saved to $IW_CONFIG)."
echo "   Next: edit $ENV_FILE, then run: $SRC_DIR/scripts/deploy.sh"
