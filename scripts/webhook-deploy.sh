#!/usr/bin/env bash
# Run by the webhook service when GitHub reports a push to the deploy branch
# (see setup-webhook.sh). Arguments: service name, pushed commit.
#
# Returns at once; the deploy runs as a transient systemd unit, so it outlives
# the HTTP request and webhook restarts, and logs to the journal:
#   journalctl -t iwishlist-deploy -f
#
# Deploys never overlap. Pushes that land while one runs are folded into a
# single follow-up deploy, which builds whatever origin has by then.
set -euo pipefail
SERVICE="${1:?service name}"
REV="${2:-}"
source "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/lib/config.sh"
iw_parse --service "$SERVICE"

RUN="/run/$SERVICE-deploy"
install -d -m 700 "$RUN"
touch "$RUN/pending"

# Each queued run waits for the lock, then deploys only if a push is still
# pending (an earlier run may already have built it).
systemd-run --quiet --collect --unit "$SERVICE-deploy-$(date +%s%N)" \
  --description "$SERVICE deploy (push ${REV:0:7})" \
  --property SyslogIdentifier="$SERVICE-deploy" \
  flock "$RUN/lock" bash -c '[[ -e "$1/pending" ]] || exit 0; rm -f "$1/pending"; exec "$2" --service "$3"' \
  _ "$RUN" "$SRC_DIR/scripts/deploy.sh" "$SERVICE"

echo "Deploy of ${REV:0:7} queued. Logs: journalctl -t $SERVICE-deploy -f"
