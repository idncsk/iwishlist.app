#!/bin/bash

# darujmi.sk Deployment Script
# This script is designed to be called by a webhook when code is pushed to the repository
# It handles both backend (Node.js API) and frontend (Next.js static build) deployment

set -e  # Exit on any error

# Configuration
REPO_URL="https://github.com/yourusername/darujmi.sk.git"  # Update with your actual repo URL
DOMAIN_ROOT="/var/www/darujmi.sk"
TMP_DIR="$DOMAIN_ROOT/tmp"
PRIVATE_DIR="$DOMAIN_ROOT/private"
WEB_DIR="$DOMAIN_ROOT/web"
BACKUP_DIR="$DOMAIN_ROOT/backup"
LOG_FILE="$PRIVATE_DIR/logs/deployment.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
    exit 1
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

# Create necessary directories
mkdir -p "$PRIVATE_DIR/logs"
mkdir -p "$BACKUP_DIR"
mkdir -p "$TMP_DIR"

log "🚀 Starting deployment for darujmi.sk"

# Step 1: Create backup of current deployment
log "📦 Creating backup of current deployment..."
BACKUP_NAME="backup-$(date +%Y%m%d-%H%M%S)"
BACKUP_PATH="$BACKUP_DIR/$BACKUP_NAME"

mkdir -p "$BACKUP_PATH"

# Backup current backend if it exists
if [ -d "$PRIVATE_DIR/node_modules" ]; then
    log "Backing up current backend..."
    cp -r "$PRIVATE_DIR"/* "$BACKUP_PATH/private/" 2>/dev/null || warning "No backend files to backup"
fi

# Backup current frontend if it exists
if [ -d "$WEB_DIR" ] && [ "$(ls -A $WEB_DIR)" ]; then
    log "Backing up current frontend..."
    mkdir -p "$BACKUP_PATH/web"
    cp -r "$WEB_DIR"/* "$BACKUP_PATH/web/" 2>/dev/null || warning "No frontend files to backup"
fi

success "Backup created at $BACKUP_PATH"

# Step 2: Clone/pull latest code
log "📥 Fetching latest code..."
cd "$TMP_DIR"

if [ -d "$TMP_DIR/.git" ]; then
    log "Repository exists, pulling latest changes..."
    git fetch origin
    git reset --hard origin/main  # Force update to latest main branch
else
    log "Cloning repository..."
    rm -rf "$TMP_DIR"/*  # Clean tmp directory
    git clone "$REPO_URL" .
fi

success "Code updated successfully"

# Step 3: Deploy Backend (Node.js API)
log "🔧 Deploying backend..."

# Stop existing backend process if running
if pgrep -f "node.*server.js" > /dev/null; then
    log "Stopping existing backend process..."
    pkill -f "node.*server.js" || warning "Could not stop backend process"
    sleep 2
fi

# Copy backend files
log "Copying backend files..."
rsync -av --delete \
    --exclude='node_modules' \
    --exclude='data' \
    --exclude='logs' \
    --exclude='.env' \
    "$TMP_DIR/private/" "$PRIVATE_DIR/"

# Install/update backend dependencies
log "Installing backend dependencies..."
cd "$PRIVATE_DIR"

# Copy environment file if it doesn't exist
if [ ! -f "$PRIVATE_DIR/.env" ]; then
    if [ -f "$PRIVATE_DIR/env.example" ]; then
        cp "$PRIVATE_DIR/env.example" "$PRIVATE_DIR/.env"
        warning "⚠️  Please update $PRIVATE_DIR/.env with your actual configuration"
    else
        error "No environment configuration found"
    fi
fi

# Install dependencies
npm install --production

# Run database migrations/setup
log "Setting up database..."
npm run db:generate
npm run db:push

# Start backend service
log "Starting backend service..."
nohup npm start > "$PRIVATE_DIR/logs/backend.log" 2>&1 &
sleep 3

# Check if backend started successfully
if pgrep -f "node.*server.js" > /dev/null; then
    success "Backend started successfully"
else
    error "Failed to start backend service"
fi

# Step 4: Deploy Frontend (Next.js Static Build)
log "🎨 Deploying frontend..."

cd "$TMP_DIR/web"

# Install frontend dependencies
log "Installing frontend dependencies..."
npm install

# Update frontend configuration for production
log "Configuring frontend for production..."

# Create production environment file
cat > .env.production.local << EOF
NEXT_PUBLIC_API_URL=https://darujmi.sk/api
NODE_ENV=production
EOF

# Build frontend
log "Building frontend..."
npm run build

# Deploy frontend static files
log "Deploying frontend files..."

# Clear existing web directory (except for any .htaccess or server configs)
find "$WEB_DIR" -type f ! -name '.htaccess' ! -name 'web.config' -delete 2>/dev/null || true
find "$WEB_DIR" -type d -empty -delete 2>/dev/null || true

# Copy built files to web directory
cp -r out/* "$WEB_DIR/" 2>/dev/null || cp -r .next/static "$WEB_DIR/" 2>/dev/null || error "Frontend build output not found"

# Set proper permissions
chown -R www-data:www-data "$WEB_DIR" || warning "Could not set web permissions"
chmod -R 755 "$WEB_DIR"

success "Frontend deployed successfully"

# Step 5: Create/update .htaccess for frontend routing
log "🔧 Configuring web server..."

cat > "$WEB_DIR/.htaccess" << 'EOF'
# Enable rewrite engine
RewriteEngine On

# API routes - proxy to backend Node.js server
RewriteRule ^api/(.*)$ http://localhost:3001/api/$1 [P,L]

# Next.js static file serving
# Handle client-side routing for SPA
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ /index.html [L]

# Security headers
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options DENY
Header always set X-XSS-Protection "1; mode=block"
Header always set Referrer-Policy "strict-origin-when-cross-origin"

# Cache static assets
<FilesMatch "\.(css|js|png|jpg|jpeg|gif|webp|svg|ico)$">
    ExpiresActive On
    ExpiresDefault "access plus 1 month"
    Header set Cache-Control "public, immutable"
</FilesMatch>

# Gzip compression
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
</IfModule>
EOF

success "Web server configuration updated"

# Step 6: Health check
log "🔍 Running health checks..."

# Check backend health
sleep 5
HEALTH_CHECK=$(curl -s http://localhost:3001/health || echo "FAILED")
if echo "$HEALTH_CHECK" | grep -q "healthy"; then
    success "Backend health check passed"
else
    error "Backend health check failed: $HEALTH_CHECK"
fi

# Check frontend files
if [ -f "$WEB_DIR/index.html" ]; then
    success "Frontend files deployed correctly"
else
    error "Frontend deployment failed - index.html not found"
fi

# Step 7: Cleanup
log "🧹 Cleaning up..."

# Keep only last 5 backups
cd "$BACKUP_DIR"
ls -t | tail -n +6 | xargs -r rm -rf

# Clean npm cache
npm cache clean --force 2>/dev/null || true

success "Cleanup completed"

# Step 8: Send notification (optional)
log "📧 Sending deployment notification..."

# You can add email notification here if needed
# Example: echo "Deployment completed successfully" | mail -s "darujmi.sk Deployment Success" admin@yourdomain.com

log "🎉 Deployment completed successfully!"
log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
log "🌐 Frontend: https://darujmi.sk"
log "🔧 Backend API: https://darujmi.sk/api/health"
log "📊 Logs: $PRIVATE_DIR/logs/"
log "💾 Backup: $BACKUP_PATH"
log "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
