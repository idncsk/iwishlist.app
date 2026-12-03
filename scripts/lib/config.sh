# shellcheck shell=bash
# Shared settings for setup-lxc.sh and deploy.sh. Sourced, not run.
#
# Precedence (highest first): command-line flags, environment variables,
# the saved config (written by setup-lxc.sh), built-in defaults.

IW_REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

IW_VARS=(APP_USER APP_DIR SRC_DIR DATA_DIR BACKUP_DIR ENV_FILE PORT SERVICE BRANCH REPO_URL)

iw_usage() {
  cat <<EOF
Options (each also settable as an environment variable of the same name):
  --user NAME        APP_USER    system user that owns and runs the app   [iwishlist]
  --app-dir DIR      APP_DIR     releases/ and the current symlink         [/opt/iwishlist]
  --src DIR          SRC_DIR     git checkout to build from                [this repository]
  --data-dir DIR     DATA_DIR    SQLite database                           [/var/lib/iwishlist]
  --backup-dir DIR   BACKUP_DIR  database backups                          [/var/backups/iwishlist]
  --env-file FILE    ENV_FILE    app configuration (SITES, secrets)        [/etc/iwishlist/env]
  --port N           PORT        port for a new env file; afterwards PORT
                                 and HOSTNAME in the env file decide       [3000]
  --service NAME     SERVICE     systemd unit name; also the default for
                                 the user and the /opt, /var, /etc paths   [iwishlist]
  --branch NAME      BRANCH      git branch to deploy                      [main]
  --repo URL         REPO_URL    clone from here if --src does not exist
  --config FILE      saved settings to load                                [/etc/SERVICE/deploy.conf]
EOF
}

# Parses the shared flags. Unknown flags are collected in IW_REST for the caller.
iw_parse() {
  IW_REST=()
  IW_CONFIG="${IW_CONFIG:-}"
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --user) APP_USER="$2"; shift 2 ;;
      --app-dir) APP_DIR="$2"; shift 2 ;;
      --src) SRC_DIR="$2"; shift 2 ;;
      --data-dir) DATA_DIR="$2"; shift 2 ;;
      --backup-dir) BACKUP_DIR="$2"; shift 2 ;;
      --env-file) ENV_FILE="$2"; shift 2 ;;
      --port) PORT="$2"; shift 2 ;;
      --service) SERVICE="$2"; shift 2 ;;
      --branch) BRANCH="$2"; shift 2 ;;
      --repo) REPO_URL="$2"; shift 2 ;;
      --config) IW_CONFIG="$2"; shift 2 ;;
      *) IW_REST+=("$1"); shift ;;
    esac
  done

  # Saved settings fill in only what flags and the environment left unset.
  local conf="${IW_CONFIG:-/etc/${SERVICE:-iwishlist}/deploy.conf}"
  if [[ -r "$conf" ]]; then
    local key value
    while IFS='=' read -r key value; do
      [[ "$key" =~ ^[A-Z_]+$ ]] || continue
      [[ " ${IW_VARS[*]} " == *" $key "* ]] || continue
      [[ -n "${!key:-}" ]] || printf -v "$key" '%s' "$value"
    done <"$conf"
  fi
  IW_CONFIG="$conf"

  SERVICE="${SERVICE:-iwishlist}"
  APP_USER="${APP_USER:-$SERVICE}"
  APP_DIR="${APP_DIR:-/opt/$SERVICE}"
  SRC_DIR="${SRC_DIR:-$IW_REPO}"
  DATA_DIR="${DATA_DIR:-/var/lib/$SERVICE}"
  BACKUP_DIR="${BACKUP_DIR:-/var/backups/$SERVICE}"
  ENV_FILE="${ENV_FILE:-/etc/$SERVICE/env}"
  PORT="${PORT:-3000}"
  BRANCH="${BRANCH:-main}"
  REPO_URL="${REPO_URL:-}"
}

iw_save_config() {
  install -d -m 755 "$(dirname "$IW_CONFIG")"
  {
    echo "# Written by setup-lxc.sh; read by deploy.sh. Flags and env vars override these."
    local v
    for v in "${IW_VARS[@]}"; do echo "$v=${!v}"; done
  } >"$IW_CONFIG"
  chmod 644 "$IW_CONFIG"
}

iw_print() {
  local v
  for v in "${IW_VARS[@]}"; do printf '   %-11s %s\n' "$v" "${!v}"; done
}

# Run a command as the app user (directly when we already are that user).
as_app() {
  if [[ "$(id -un)" == "$APP_USER" ]]; then "$@"; else sudo -u "$APP_USER" -H "$@"; fi
}

# Run a command as root (via sudo when needed).
as_root() {
  if [[ $EUID -eq 0 ]]; then "$@"; else sudo "$@"; fi
}

# Creates the app's folders and fixes ownership, so running the scripts as
# root (or via sudo) never leaves root-owned files the service cannot use.
# Safe to run on every deploy.
iw_fix_permissions() {
  local u="$APP_USER" d
  as_root install -d -o "$u" -g "$u" -m 755 "$APP_DIR" "$APP_DIR/releases"
  # The service runs with ProtectSystem=strict: these must exist before it starts.
  as_root install -d -o "$u" -g "$u" -m 750 "$DATA_DIR" "$BACKUP_DIR"
  # Anything already in them (database, -wal/-shm files, backups, releases).
  for d in "$DATA_DIR" "$BACKUP_DIR" "$APP_DIR/releases"; do
    if [[ -n "$(as_root find "$d" ! -user "$u" -print -quit)" ]]; then as_root chown -R "$u:$u" "$d"; fi
  done
  if [[ -L "$APP_DIR/current" ]]; then as_root chown -h "$u:$u" "$APP_DIR/current"; fi
  # The build runs as the app user, so it must own the checkout (node_modules, .next).
  if [[ -n "$(as_root find "$SRC_DIR" ! -user "$u" -print -quit)" ]]; then
    echo ">> Giving $u ownership of $SRC_DIR"
    as_root chown -R "$u:$u" "$SRC_DIR"
  fi
  # Secrets: readable by the app's group, writable by root only.
  if [[ -f "$ENV_FILE" ]]; then
    as_root chown "root:$u" "$ENV_FILE"
    as_root chmod 640 "$ENV_FILE"
  fi
}

# Prints KEY's value from the env file (last one wins, quotes removed).
iw_env_get() {
  [[ -f "$ENV_FILE" ]] || return 0
  as_root sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1 | sed -e "s/^[\"']//" -e "s/[\"']\$//"
}

# Sets KEY=VALUE in the env file unless KEY is already set there. A commented
# "#KEY=..." line (as in .env.example) is replaced in place.
iw_env_default() {
  [[ -f "$ENV_FILE" ]] || return 0
  as_root grep -qE "^$1=" "$ENV_FILE" && return 0
  if as_root grep -qE "^# *$1=" "$ENV_FILE"; then
    as_root sed -i -E "0,/^# *$1=.*/s||$1=$2|" "$ENV_FILE"
  else
    # Start on a new line if the file does not end with one.
    [[ -z "$(as_root tail -c 1 "$ENV_FILE")" ]] || echo | as_root tee -a "$ENV_FILE" >/dev/null
    echo "$1=$2" | as_root tee -a "$ENV_FILE" >/dev/null
  fi
  echo ">> Set $1=$2 in $ENV_FILE"
}

# Renders deploy/systemd/*.service|*.timer templates into /etc/systemd/system.
iw_install_units() {
  local node protect_home=true
  node="$(command -v node)"
  # Apps living under /home or /root need ProtectHome relaxed to run at all.
  [[ "$APP_DIR$DATA_DIR$BACKUP_DIR" == *"/home/"* || "$APP_DIR$DATA_DIR$BACKUP_DIR" == *"/root/"* ]] && protect_home=read-only

  local tpl name out changed=0
  for tpl in "$SRC_DIR"/deploy/systemd/iwishlist*.{service,timer}; do
    name="$(basename "$tpl")"
    out="/etc/systemd/system/${name/iwishlist/$SERVICE}"
    sed -e "s|@APP_USER@|$APP_USER|g" -e "s|@APP_DIR@|$APP_DIR|g" -e "s|@DATA_DIR@|$DATA_DIR|g" \
      -e "s|@BACKUP_DIR@|$BACKUP_DIR|g" -e "s|@ENV_FILE@|$ENV_FILE|g" -e "s|@PORT@|$PORT|g" \
      -e "s|@SERVICE@|$SERVICE|g" -e "s|@NODE@|$node|g" -e "s|@PROTECT_HOME@|$protect_home|g" \
      "$tpl" | as_root tee "$out.new" >/dev/null
    if as_root cmp -s "$out.new" "$out"; then as_root rm -f "$out.new"; else as_root mv "$out.new" "$out"; changed=1; fi
  done
  if [[ $changed -eq 1 ]]; then as_root systemctl daemon-reload; fi
}
