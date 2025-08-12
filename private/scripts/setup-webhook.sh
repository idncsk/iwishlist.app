#!/bin/bash

# Webhook Setup Script for darujmi.sk
# This script sets up the webhook service for automatic deployments

set -e

# Configuration
WEBHOOK_PORT=9000
WEBHOOK_SECRET="your-webhook-secret-change-this"
DOMAIN_ROOT="/var/www/darujmi.sk"
PRIVATE_DIR="$DOMAIN_ROOT/private"
WEBHOOK_CONFIG="$PRIVATE_DIR/webhook.json"
SERVICE_FILE="/etc/systemd/system/darujmi-webhook.service"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
    exit 1
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    error "This script must be run as root (use sudo)"
fi

log "🔧 Setting up webhook for darujmi.sk deployment automation"

# Step 1: Install webhook package
log "📦 Installing webhook package..."
apt-get update
apt-get install -y webhook

success "Webhook package installed"

# Step 2: Create webhook configuration
log "⚙️  Creating webhook configuration..."

mkdir -p "$PRIVATE_DIR/logs"

cat > "$WEBHOOK_CONFIG" << EOF
[
  {
    "id": "darujmi-deploy",
    "execute-command": "$PRIVATE_DIR/scripts/update-git.sh",
    "command-working-directory": "$PRIVATE_DIR",
    "response-message": "Deployment started",
    "response-headers": {
      "Content-Type": "application/json"
    },
    "trigger-rule": {
      "and": [
        {
          "match": {
            "type": "payload-hash-sha256",
            "secret": "$WEBHOOK_SECRET",
            "parameter": {
              "source": "header",
              "name": "X-Hub-Signature-256"
            }
          }
        },
        {
          "match": {
            "type": "value",
            "value": "refs/heads/main",
            "parameter": {
              "source": "payload",
              "name": "ref"
            }
          }
        }
      ]
    },
    "pass-arguments-to-command": [
      {
        "source": "payload",
        "name": "repository.clone_url"
      }
    ],
    "pass-environment-to-command": [
      {
        "envname": "WEBHOOK_REPO_URL",
        "source": "payload",
        "name": "repository.clone_url"
      },
      {
        "envname": "WEBHOOK_BRANCH",
        "source": "payload",
        "name": "ref"
      },
      {
        "envname": "WEBHOOK_COMMIT",
        "source": "payload",
        "name": "head_commit.id"
      }
    ]
  }
]
EOF

success "Webhook configuration created"

# Step 3: Create systemd service
log "🔧 Creating systemd service..."

cat > "$SERVICE_FILE" << EOF
[Unit]
Description=Webhook service for darujmi.sk deployment
After=network.target

[Service]
Type=simple
User=www-data
Group=www-data
ExecStart=/usr/bin/webhook -hooks $WEBHOOK_CONFIG -port $WEBHOOK_PORT -verbose
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# Step 4: Set proper permissions
log "🔐 Setting permissions..."
chown -R www-data:www-data "$PRIVATE_DIR"
chmod +x "$PRIVATE_DIR/scripts/update-git.sh"

# Step 5: Enable and start service
log "🚀 Starting webhook service..."
systemctl daemon-reload
systemctl enable darujmi-webhook
systemctl start darujmi-webhook

# Check if service started successfully
sleep 2
if systemctl is-active --quiet darujmi-webhook; then
    success "Webhook service started successfully"
else
    error "Failed to start webhook service"
fi

# Step 6: Configure firewall (if UFW is enabled)
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
    log "🔥 Configuring firewall..."
    ufw allow $WEBHOOK_PORT
    success "Firewall configured"
fi

log "✅ Webhook setup completed!"
log ""
log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
log "🌐 Webhook URL: http://your-domain.com:$WEBHOOK_PORT/hooks/darujmi-deploy"
log "🔑 Webhook Secret: $WEBHOOK_SECRET"
log ""
log "📋 Next steps:"
log "1. Add the webhook URL to your GitHub repository settings"
log "2. Set the webhook secret in GitHub to: $WEBHOOK_SECRET"
log "3. Configure the webhook to trigger on 'push' events"
log "4. Update the repository URL in $PRIVATE_DIR/scripts/update-git.sh"
log "5. Test the webhook by pushing to the main branch"
log ""
log "📊 Service management:"
log "  - Status: systemctl status darujmi-webhook"
log "  - Logs:   journalctl -u darujmi-webhook -f"
log "  - Stop:   systemctl stop darujmi-webhook"
log "  - Start:  systemctl start darujmi-webhook"
log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

warning "⚠️  IMPORTANT: Change the webhook secret in $WEBHOOK_CONFIG before production use!"
