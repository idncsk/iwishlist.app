#!/usr/bin/env bash
# Build and (re)start iwishlist in an LXC provisioned by setup-lxc.sh. Idempotent.
# Builds into a fresh release directory and switches the `current` symlink,
# so a failed build never takes the running app down. Run as root.
set -euo pipefail

SRC=/opt/iwishlist/src
RELEASES=/opt/iwishlist/releases
BRANCH="${BRANCH:-main}"

cd "$SRC"
sudo -u iwishlist git fetch --quiet origin "$BRANCH"
sudo -u iwishlist git checkout --quiet "$BRANCH"
sudo -u iwishlist git reset --quiet --hard "origin/$BRANCH"
REV=$(git rev-parse --short HEAD)

sudo -u iwishlist npm ci --no-audit --no-fund
sudo -u iwishlist NEXT_TELEMETRY_DISABLED=1 npm run build

DEST="$RELEASES/$(date +%Y%m%d-%H%M%S)-$REV"
install -d -o iwishlist -g iwishlist "$DEST"
cp -a .next/standalone/. "$DEST/"
cp -a .next/static "$DEST/.next/static"
cp -a public "$DEST/public"
install -d -o iwishlist -g iwishlist "$DEST/scripts"
cp scripts/backup.mjs "$DEST/scripts/"
chown -R iwishlist:iwishlist "$DEST"

# Back up the database before migrations run on start.
if [[ -f /var/lib/iwishlist/iwishlist.db && -e /opt/iwishlist/current ]]; then
  systemctl start iwishlist-backup.service || echo "!! pre-deploy backup failed"
fi

ln -sfn "$DEST" /opt/iwishlist/current
systemctl restart iwishlist.service

for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then
    echo ">> Deployed $REV"
    # Keep the 5 newest releases.
    ls -1dt "$RELEASES"/*/ | tail -n +6 | xargs -r rm -rf
    exit 0
  fi
  sleep 1
done
echo "!! Health check failed. Logs: journalctl -u iwishlist -n 100" >&2
exit 1
