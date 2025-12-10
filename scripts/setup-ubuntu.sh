#!/bin/bash
set -e

# darujmi.sk - Ubuntu Bare Metal Deployment Script
# Run as: sudo ./scripts/setup-ubuntu.sh

echo "🎁 Setting up darujmi.sk on Ubuntu..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_USER="${APP_USER:-darujmi}"
APP_DIR="${APP_DIR:-/var/www/darujmi.sk}"
DOMAIN="${DOMAIN:-darujmi.sk}"
NODE_VERSION="${NODE_VERSION:-18}"
PORT="${PORT:-3001}"

echo -e "${GREEN}Configuration:${NC}"
echo "  Domain: $DOMAIN"
echo "  App directory: $APP_DIR"
echo "  App user: $APP_USER"
echo "  API Port: $PORT"
echo ""

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   echo -e "${RED}This script must be run as root (use sudo)${NC}" 
   exit 1
fi

# Update system
echo -e "${YELLOW}📦 Updating system packages...${NC}"
apt-get update
apt-get upgrade -y

# Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
apt-get install -y curl wget git build-essential sqlite3 nginx certbot python3-certbot-nginx

# Install Node.js
echo -e "${YELLOW}📦 Installing Node.js ${NODE_VERSION}...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y nodejs
fi

node --version
npm --version

# Create app user
echo -e "${YELLOW}👤 Creating application user...${NC}"
if ! id "$APP_USER" &>/dev/null; then
    useradd -r -m -s /bin/bash "$APP_USER"
    echo -e "${GREEN}✓ User $APP_USER created${NC}"
else
    echo -e "${GREEN}✓ User $APP_USER already exists${NC}"
fi

# Create directory structure
echo -e "${YELLOW}📁 Creating directory structure...${NC}"
mkdir -p "$APP_DIR"/{web,private,data,logs}
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# Clone/copy application
echo -e "${YELLOW}📥 Setting up application...${NC}"
if [ -d "/workspace" ]; then
    # If running from workspace, copy files
    echo "Copying from /workspace..."
    rsync -a --exclude node_modules --exclude .git --exclude data /workspace/ "$APP_DIR/app/"
else
    # Otherwise clone from git
    echo "Cloning from git..."
    git clone https://github.com/idncsk/darujmi.sk.git "$APP_DIR/app"
fi

cd "$APP_DIR/app"
chown -R "$APP_USER:$APP_USER" "$APP_DIR/app"

# Install dependencies
echo -e "${YELLOW}📦 Installing application dependencies...${NC}"
sudo -u "$APP_USER" npm ci --production=false

# Setup environment
echo -e "${YELLOW}⚙️  Configuring environment...${NC}"
if [ ! -f "$APP_DIR/app/packages/server/.env" ]; then
    cat > "$APP_DIR/app/packages/server/.env" <<EOF
# Database
DATABASE_URL=file:${APP_DIR}/data/production.db

# Server
NODE_ENV=production
PORT=${PORT}
FRONTEND_URL=https://${DOMAIN}

# JWT - CHANGE THIS SECRET!
JWT_SECRET=$(openssl rand -base64 32)
JWT_EXPIRES_IN=7d

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
    chown "$APP_USER:$APP_USER" "$APP_DIR/app/packages/server/.env"
    echo -e "${GREEN}✓ Environment file created${NC}"
else
    echo -e "${YELLOW}Environment file already exists, skipping...${NC}"
fi

# Setup client environment
if [ ! -f "$APP_DIR/app/packages/client/.env.local" ]; then
    cat > "$APP_DIR/app/packages/client/.env.local" <<EOF
NEXT_PUBLIC_API_URL=https://${DOMAIN}/api
EOF
    chown "$APP_USER:$APP_USER" "$APP_DIR/app/packages/client/.env.local"
fi

# Initialize database
echo -e "${YELLOW}🗄️  Initializing database...${NC}"
cd "$APP_DIR/app/packages/server"
sudo -u "$APP_USER" npx prisma generate
sudo -u "$APP_USER" npx prisma db push

# Build application
echo -e "${YELLOW}🔨 Building application...${NC}"
cd "$APP_DIR/app"
sudo -u "$APP_USER" npm run build

# Setup systemd service for API
echo -e "${YELLOW}🚀 Setting up systemd service...${NC}"
cat > /etc/systemd/system/darujmi-api.service <<EOF
[Unit]
Description=darujmi.sk API Server
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR/app
Environment="NODE_ENV=production"
ExecStart=/usr/bin/npm run start:server
Restart=always
RestartSec=10
StandardOutput=append:$APP_DIR/logs/api.log
StandardError=append:$APP_DIR/logs/api-error.log

[Install]
WantedBy=multi-user.target
EOF

# Setup systemd service for Next.js
cat > /etc/systemd/system/darujmi-web.service <<EOF
[Unit]
Description=darujmi.sk Web Server
After=network.target

[Service]
Type=simple
User=$APP_USER
WorkingDirectory=$APP_DIR/app/packages/client
Environment="NODE_ENV=production"
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
StandardOutput=append:$APP_DIR/logs/web.log
StandardError=append:$APP_DIR/logs/web-error.log

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd and start services
systemctl daemon-reload
systemctl enable darujmi-api
systemctl enable darujmi-web
systemctl start darujmi-api
systemctl start darujmi-web

# Setup nginx
echo -e "${YELLOW}🌐 Configuring Nginx...${NC}"
cat > /etc/nginx/sites-available/$DOMAIN <<'NGINXCONF'
server {
    listen 80;
    server_name DOMAIN_PLACEHOLDER;
    
    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=web_limit:10m rate=30r/s;

    # API proxy
    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;
        proxy_pass http://localhost:PORT_PLACEHOLDER/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 90;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:PORT_PLACEHOLDER/health;
        access_log off;
    }

    # Next.js app
    location / {
        limit_req zone=web_limit burst=50 nodelay;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Gzip
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;
}
NGINXCONF

# Replace placeholders
sed -i "s/DOMAIN_PLACEHOLDER/$DOMAIN/g" /etc/nginx/sites-available/$DOMAIN
sed -i "s/PORT_PLACEHOLDER/$PORT/g" /etc/nginx/sites-available/$DOMAIN

# Enable site
ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test nginx config
nginx -t

# Restart nginx
systemctl restart nginx

echo ""
echo -e "${GREEN}✨ Installation complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Configure SSL certificate:"
echo "   sudo certbot --nginx -d $DOMAIN"
echo ""
echo "2. Check service status:"
echo "   sudo systemctl status darujmi-api"
echo "   sudo systemctl status darujmi-web"
echo ""
echo "3. View logs:"
echo "   sudo journalctl -u darujmi-api -f"
echo "   sudo journalctl -u darujmi-web -f"
echo ""
echo "4. Update JWT secret in: $APP_DIR/app/packages/server/.env"
echo ""
echo "🎁 Your wishlist app should now be running!"
echo "   API: http://localhost:$PORT"
echo "   Web: http://$DOMAIN"
echo ""
