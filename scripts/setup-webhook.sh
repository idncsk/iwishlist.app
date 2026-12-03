#!/usr/bin/env bash
# Auto-deploy on GitHub push. Installs the `webhook` package (adnanh/webhook)
# and a <service>-webhook systemd unit whose single hook runs deploy.sh when
# the deploy branch (BRANCH, saved by setup-lxc.sh) is pushed to, e.g. by a
# merged pull request. Run setup-lxc.sh first. Safe to re-run; the secret is kept.
#
#   sudo scripts/setup-webhook.sh
#   sudo scripts/setup-webhook.sh --listen 0.0.0.0:9000   # nginx runs on another host
#   sudo scripts/setup-webhook.sh --help
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib/config.sh"

LISTEN=127.0.0.1:9000
SECRET=
iw_parse "$@"
set -- ${IW_REST[@]+"${IW_REST[@]}"}
while [[ $# -gt 0 ]]; do
  case "$1" in
    --listen) LISTEN="$2"; shift 2 ;;
    --secret) SECRET="$2"; shift 2 ;;
    -h | --help)
      echo "Usage: $0 [options]"; echo; iw_usage
      echo "  --listen IP:PORT   where the webhook listens; nginx proxies /hooks/ to it   [127.0.0.1:9000]"
      echo "  --secret S         GitHub webhook secret (default: keep the current one, or generate)"
      exit 0 ;;
    *) echo "Unknown option: $1 (see --help)" >&2; exit 2 ;;
  esac
done
[[ $EUID -eq 0 ]] || { echo "Run as root (sudo $0 ...)" >&2; exit 1; }
[[ -f "$IW_CONFIG" ]] || { echo "No $IW_CONFIG: run setup-lxc.sh first." >&2; exit 1; }

if ! command -v webhook >/dev/null; then
  apt-get update -qq
  apt-get install -y -qq webhook
fi

HOOKS="/etc/$SERVICE/hooks.json"
UNIT="/etc/systemd/system/$SERVICE-webhook.service"
if [[ -z "$SECRET" && -f "$HOOKS" ]]; then
  SECRET="$(sed -n 's/.*"secret": *"\([^"]*\)".*/\1/p' "$HOOKS" | head -n 1)"
fi
SECRET="${SECRET:-$(openssl rand -hex 32)}"
[[ "$SECRET" =~ ^[A-Za-z0-9._~-]+$ ]] || { echo "Use only letters, digits and ._~- in the secret." >&2; exit 2; }

# Secret inside: root only.
install -d -m 755 "$(dirname "$HOOKS")"
sed -e "s|@SERVICE@|$SERVICE|g" -e "s|@SRC_DIR@|$SRC_DIR|g" -e "s|@BRANCH@|$BRANCH|g" -e "s|@SECRET@|$SECRET|g" \
  "$SRC_DIR/deploy/webhook/hooks.json.template" >"$HOOKS.new"
chmod 600 "$HOOKS.new"
mv "$HOOKS.new" "$HOOKS"
chmod 755 "$SRC_DIR/scripts/webhook-deploy.sh"

# A unit of our own, so the package's webhook.service (/etc/webhook.conf) is left alone.
cat >"$UNIT" <<UNIT
# Written by $SRC_DIR/scripts/setup-webhook.sh
[Unit]
Description=$SERVICE deploy webhook (GitHub push to $BRANCH runs deploy.sh)
After=network-online.target
Wants=network-online.target

[Service]
# Root: deploy.sh restarts services and fixes ownership.
ExecStart=$(command -v webhook) -nopanic -ip ${LISTEN%:*} -port ${LISTEN##*:} -hooks $HOOKS
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --quiet "$SERVICE-webhook.service"
systemctl restart "$SERVICE-webhook.service"

cat <<DONE

>> Webhook listening on $LISTEN (systemctl status $SERVICE-webhook).

1. nginx: in the server block of your main domain, add (see deploy/nginx/iwishlist.conf.template):

     location /hooks/ { proxy_pass http://$( [[ ${LISTEN%:*} == 0.0.0.0 ]] && echo "<this host's IP>:${LISTEN##*:}" || echo "$LISTEN" ); }

2. GitHub: repository → Settings → Webhooks → Add webhook
     Payload URL:   https://<your domain>/hooks/$SERVICE-deploy
     Content type:  application/json
     Secret:        $SECRET
     Events:        Just the push event

Every push to $BRANCH (including merged pull requests) then runs deploy.sh.
Logs: journalctl -t $SERVICE-deploy -f
DONE
