#!/usr/bin/env bash
# One-time provisioning of a Debian 13 Proxmox LXC for iwishlist (run as root).
# Afterwards: edit /etc/iwishlist/env, then run scripts/deploy.sh.
set -euo pipefail

REPO_URL="${REPO_URL:?Set REPO_URL to the git URL of this repository}"

apt-get update
apt-get install -y ca-certificates curl git openssl python3 make g++  # toolchain: better-sqlite3

if ! command -v node >/dev/null || [[ "$(node -p 'process.versions.node.split(".")[0]')" -lt 24 ]]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi

id iwishlist >/dev/null 2>&1 || useradd --system --home /opt/iwishlist --shell /usr/sbin/nologin iwishlist
install -d -o iwishlist -g iwishlist /opt/iwishlist /var/lib/iwishlist /var/backups/iwishlist
install -d -m 750 -o root -g iwishlist /etc/iwishlist

if [[ ! -d /opt/iwishlist/src/.git ]]; then
  sudo -u iwishlist git clone "$REPO_URL" /opt/iwishlist/src
fi

if [[ ! -f /etc/iwishlist/env ]]; then
  install -m 640 -o root -g iwishlist /opt/iwishlist/src/.env.example /etc/iwishlist/env
  sed -i "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" /etc/iwishlist/env
  # EnvironmentFile= wins over the unit's Environment=, so pin the DB path here too.
  sed -i "s|^DATABASE_URL=.*|DATABASE_URL=file:/var/lib/iwishlist/iwishlist.db|" /etc/iwishlist/env
  echo ">> Edit /etc/iwishlist/env (SITES, OAuth keys, SMTP) before the first deploy."
fi

install -m 644 /opt/iwishlist/src/deploy/systemd/iwishlist.service /etc/systemd/system/
install -m 644 /opt/iwishlist/src/deploy/systemd/iwishlist-backup.service /etc/systemd/system/
install -m 644 /opt/iwishlist/src/deploy/systemd/iwishlist-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable iwishlist.service iwishlist-backup.timer

echo ">> Provisioned. Next: edit /etc/iwishlist/env, then run: /opt/iwishlist/src/scripts/deploy.sh"
