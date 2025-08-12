# darujmi.sk Deployment Guide

This guide explains how to deploy the darujmi.sk wishlist application on an ISPConfig-based PHP webhost with automated Git deployments.

## 🏗️ Architecture Overview

The application has been restructured for ISPConfig hosting:

```
/var/www/darujmi.sk/
├── backup/          # Automatic deployment backups
├── private/         # Backend Node.js API (not web-accessible)
│   ├── server.js    # Express.js API server
│   ├── routes/      # API route handlers
│   ├── lib/         # Utilities (auth, validation, etc.)
│   ├── prisma/      # Database schema
│   ├── scripts/     # Deployment automation
│   └── logs/        # Application logs
├── tmp/             # Git clone working directory
└── web/             # Frontend static files (webroot)
    ├── index.html   # Next.js static export
    ├── _next/       # Static assets
    └── .htaccess    # Web server configuration
```

## 🚀 Initial Setup

### 1. Server Requirements

- **Node.js 18+** (for backend API)
- **PHP 7.4+** (for ISPConfig)
- **SQLite** (database)
- **Git** (for deployments)
- **webhook** package (for automation)

### 2. Clone Repository

```bash
# On your ISPConfig server, navigate to your domain directory
cd /var/www/darujmi.sk

# Clone the repository to tmp directory
git clone https://github.com/yourusername/darujmi.sk.git tmp
cd tmp

# Copy the initial structure
cp -r private/ /var/www/darujmi.sk/
mkdir -p /var/www/darujmi.sk/backup
mkdir -p /var/www/darujmi.sk/web
```

### 3. Backend Setup

```bash
cd /var/www/darujmi.sk/private

# Install dependencies
npm install --production

# Configure environment
cp env.example .env
nano .env  # Update with your configuration

# Setup database
npm run db:generate
npm run db:push

# Test backend
npm start
```

### 4. Frontend Setup

```bash
cd /var/www/darujmi.sk/tmp/web

# Install dependencies
npm install

# Build for production
npm run build

# Deploy to web directory
cp -r out/* /var/www/darujmi.sk/web/
```

### 5. Web Server Configuration

The deployment script automatically creates `.htaccess`, but you can customize it:

```apache
# /var/www/darujmi.sk/web/.htaccess
RewriteEngine On

# API routes - proxy to backend Node.js server
RewriteRule ^api/(.*)$ http://localhost:3001/api/$1 [P,L]

# SPA routing
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ /index.html [L]

# Security headers
Header always set X-Content-Type-Options nosniff
Header always set X-Frame-Options DENY
Header always set X-XSS-Protection "1; mode=block"
```

## 🔄 Automated Deployment

### 1. Setup Webhook Service

```bash
# Run as root
sudo /var/www/darujmi.sk/private/scripts/setup-webhook.sh
```

This script will:
- Install the webhook package
- Create systemd service
- Configure firewall
- Start the webhook listener

### 2. Configure GitHub Webhook

1. Go to your GitHub repository settings
2. Navigate to "Webhooks"
3. Add webhook with:
   - **URL**: `http://your-domain.com:9000/hooks/darujmi-deploy`
   - **Secret**: Use the secret from webhook setup
   - **Content type**: `application/json`
   - **Events**: Just the `push` event

### 3. Test Deployment

```bash
# Push to main branch triggers deployment
git push origin main

# Monitor deployment
journalctl -u darujmi-webhook -f

# Check deployment logs
tail -f /var/www/darujmi.sk/private/logs/deployment.log
```

## 🔧 Manual Deployment

If you need to deploy manually:

```bash
# Run the deployment script
sudo /var/www/darujmi.sk/private/scripts/update-git.sh
```

## 🛠️ Configuration

### Environment Variables

Update `/var/www/darujmi.sk/private/.env`:

```env
# Database
DATABASE_URL="file:./data/production.db"

# Server
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://darujmi.sk

# JWT Secret (CHANGE THIS!)
JWT_SECRET=your-super-secure-secret-key

# Email (optional)
SMTP_HOST=your-smtp-host
SMTP_USER=your-email@domain.com
SMTP_PASS=your-password
FROM_EMAIL=noreply@darujmi.sk

# OAuth (optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

### Frontend Configuration

The frontend is configured in `web/next.config.ts`:

```typescript
env: {
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || '/api',
}
```

## 🔍 Monitoring & Maintenance

### Service Management

```bash
# Backend API
systemctl status darujmi-backend
systemctl restart darujmi-backend
journalctl -u darujmi-backend -f

# Webhook service
systemctl status darujmi-webhook
systemctl restart darujmi-webhook
journalctl -u darujmi-webhook -f
```

### Logs

```bash
# Deployment logs
tail -f /var/www/darujmi.sk/private/logs/deployment.log

# Backend API logs
tail -f /var/www/darujmi.sk/private/logs/backend.log

# Webhook logs
journalctl -u darujmi-webhook -f
```

### Database Maintenance

```bash
cd /var/www/darujmi.sk/private

# View database
npm run db:studio

# Backup database
cp data/production.db backup/db-backup-$(date +%Y%m%d).db

# Reset database (CAREFUL!)
npm run db:reset
```

### Backup Management

Deployments automatically create backups in `/var/www/darujmi.sk/backup/`:

```bash
# List backups
ls -la /var/www/darujmi.sk/backup/

# Restore from backup
cp backup/backup-20231201-120000/private/* private/
cp backup/backup-20231201-120000/web/* web/
systemctl restart darujmi-backend
```

## 🔒 Security Considerations

### 1. File Permissions

```bash
# Set proper ownership
chown -R www-data:www-data /var/www/darujmi.sk

# Secure private directory
chmod 750 /var/www/darujmi.sk/private
chmod 644 /var/www/darujmi.sk/private/.env

# Executable scripts
chmod +x /var/www/darujmi.sk/private/scripts/*.sh
```

### 2. Firewall Configuration

```bash
# Allow webhook port
ufw allow 9000

# Allow backend API (if external access needed)
ufw allow 3001
```

### 3. SSL/HTTPS

Ensure your ISPConfig panel has SSL enabled for your domain. The frontend will automatically use HTTPS for API calls when deployed.

## 🐛 Troubleshooting

### Common Issues

1. **Backend won't start**
   ```bash
   # Check logs
   journalctl -u darujmi-backend -f
   
   # Check environment
   cd /var/www/darujmi.sk/private
   npm run db:generate
   ```

2. **Webhook not triggering**
   ```bash
   # Check webhook service
   systemctl status darujmi-webhook
   
   # Check webhook logs
   journalctl -u darujmi-webhook -f
   
   # Test webhook manually
   curl -X POST http://localhost:9000/hooks/darujmi-deploy
   ```

3. **Frontend not loading**
   ```bash
   # Check web directory
   ls -la /var/www/darujmi.sk/web/
   
   # Check .htaccess
   cat /var/www/darujmi.sk/web/.htaccess
   ```

4. **API calls failing**
   ```bash
   # Check backend health
   curl http://localhost:3001/health
   
   # Check frontend API configuration
   grep -r "API_URL" /var/www/darujmi.sk/web/
   ```

### Getting Help

1. Check the deployment logs first
2. Verify all services are running
3. Test each component individually
4. Check file permissions and ownership

## 📝 Development Workflow

For ongoing development:

1. **Local Development**
   ```bash
   # Backend
   cd private && npm run dev
   
   # Frontend
   cd web && npm run dev
   ```

2. **Testing Changes**
   ```bash
   # Test backend API
   npm test  # Add tests as needed
   
   # Test frontend build
   npm run build
   ```

3. **Deployment**
   ```bash
   git add .
   git commit -m "Your changes"
   git push origin main  # Triggers automatic deployment
   ```

## 🚦 Status Monitoring

Create a simple status page by adding this to your frontend:

```bash
# Check all services
curl -s http://localhost:3001/health && echo "✅ Backend OK" || echo "❌ Backend Failed"
```

---

## 📞 Support

For issues with this deployment setup:

1. Check the troubleshooting section above
2. Review the deployment logs
3. Verify your server configuration matches the requirements
4. Test individual components to isolate issues

The deployment is designed to be robust with automatic backups and rollback capabilities.
