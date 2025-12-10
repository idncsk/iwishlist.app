# 🚀 Quick Deployment Guide

## TL;DR

### Ubuntu Server
```bash
sudo ./scripts/setup-ubuntu.sh
sudo certbot --nginx -d yourdomain.com
```

### Docker
```bash
./scripts/setup-docker.sh
```

That's it. Seriously.

---

## Ubuntu Deployment (Full)

```bash
# 1. Clone repo
git clone https://github.com/idncsk/darujmi.sk.git
cd darujmi.sk

# 2. Run setup (installs everything)
sudo DOMAIN=darujmi.sk ./scripts/setup-ubuntu.sh

# 3. Setup SSL
sudo certbot --nginx -d darujmi.sk

# 4. Check it's running
curl https://darujmi.sk/health
```

**What you get:**
- ✅ Node.js 18
- ✅ Nginx reverse proxy
- ✅ Systemd services (auto-restart)
- ✅ SQLite database
- ✅ Secure JWT secrets
- ✅ Rate limiting
- ✅ Production build

**Ports:**
- API: `localhost:3001` (internal)
- Web: `localhost:3000` (internal)
- Public: `80/443` via nginx

---

## Docker Deployment (Full)

```bash
# 1. Clone repo
git clone https://github.com/idncsk/darujmi.sk.git
cd darujmi.sk

# 2. Run setup
./scripts/setup-docker.sh

# 3. Access
open http://localhost:3000
```

**What you get:**
- ✅ Isolated containers
- ✅ Persistent data volumes
- ✅ Production build
- ✅ Auto-generated secrets

**Ports:**
- API: `localhost:8000`
- Web: `localhost:3000`

---

## Post-Deployment

### Check Services (Ubuntu)
```bash
sudo systemctl status darujmi-api
sudo systemctl status darujmi-web
sudo journalctl -u darujmi-api -f
```

### Check Services (Docker)
```bash
docker-compose ps
docker-compose logs -f
```

### Update JWT Secret
```bash
# Ubuntu
nano /var/www/darujmi.sk/app/packages/server/.env

# Docker
nano packages/server/.env
docker-compose restart
```

---

## Troubleshooting

### Service won't start (Ubuntu)
```bash
sudo journalctl -u darujmi-api -n 50
sudo journalctl -u darujmi-web -n 50
```

### Docker container issues
```bash
docker-compose logs app
docker-compose restart app
```

### Database locked
```bash
# Ubuntu
sudo systemctl stop darujmi-api darujmi-web
sudo systemctl start darujmi-api darujmi-web

# Docker
docker-compose restart
```

### Nginx config test
```bash
sudo nginx -t
sudo systemctl restart nginx
```

---

## Environment Variables

### Required
```bash
DATABASE_URL=file:./data/production.db
JWT_SECRET=<generate-with-openssl-rand-base64-32>
NODE_ENV=production
PORT=3001
```

### Optional
```bash
FRONTEND_URL=https://yourdomain.com
SMTP_HOST=smtp.example.com
SMTP_USER=user@example.com
SMTP_PASS=password
```

---

## Security Checklist

- [ ] Change JWT_SECRET (auto-generated but verify)
- [ ] Setup SSL with certbot
- [ ] Configure firewall (ufw/iptables)
- [ ] Setup database backups
- [ ] Review nginx rate limits
- [ ] Update system packages regularly
- [ ] Monitor logs for anomalies

---

## Backup & Restore

### Backup Database
```bash
# Ubuntu
sudo cp /var/www/darujmi.sk/data/production.db ~/backup-$(date +%Y%m%d).db

# Docker
docker-compose exec app cp /app/packages/server/data/production.db /backup.db
docker cp $(docker-compose ps -q app):/backup.db ./backup-$(date +%Y%m%d).db
```

### Restore Database
```bash
# Ubuntu
sudo systemctl stop darujmi-api
sudo cp ~/backup.db /var/www/darujmi.sk/data/production.db
sudo chown darujmi:darujmi /var/www/darujmi.sk/data/production.db
sudo systemctl start darujmi-api

# Docker
docker-compose down
cp backup.db ./data/production.db
docker-compose up -d
```

---

## Update Application

### Ubuntu
```bash
cd /var/www/darujmi.sk/app
sudo -u darujmi git pull
sudo -u darujmi npm install
sudo -u darujmi npm run build
sudo systemctl restart darujmi-api darujmi-web
```

### Docker
```bash
git pull
docker-compose build
docker-compose up -d
```

---

## Need Help?

1. Check logs (see commands above)
2. Review `scripts/README.md`
3. Check main `README.md`
4. Open GitHub issue

---

**🎁 Built with love for the holidays** 🎄
