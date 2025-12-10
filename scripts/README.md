# Deployment Scripts

One-command deployment scripts for darujmi.sk wishlist app.

## Ubuntu Bare Metal Deployment

Deploy directly on Ubuntu server (20.04+ recommended):

```bash
sudo ./scripts/setup-ubuntu.sh
```

**What it does:**
- Installs Node.js, nginx, and dependencies
- Creates app user and directory structure
- Sets up systemd services for API and web
- Configures nginx reverse proxy
- Generates secure JWT secret
- Initializes database

**Configuration via environment variables:**
```bash
sudo DOMAIN=yourdomain.com PORT=3001 ./scripts/setup-ubuntu.sh
```

**Post-installation:**
```bash
# Setup SSL
sudo certbot --nginx -d yourdomain.com

# Check services
sudo systemctl status darujmi-api darujmi-web

# View logs
sudo journalctl -u darujmi-api -f
```

## Docker Deployment

Deploy using Docker containers:

```bash
./scripts/setup-docker.sh
```

**What it does:**
- Builds Docker images
- Creates data volumes
- Starts containers
- Initializes database

**Configuration via environment variables:**
```bash
DOMAIN=yourdomain.com PORT=8000 ./scripts/setup-docker.sh
```

**Useful commands:**
```bash
# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Stop everything
docker-compose down

# Shell access
docker-compose exec app sh
```

## Production Checklist

- [ ] Update JWT_SECRET in `.env`
- [ ] Configure SMTP for emails (optional)
- [ ] Setup SSL certificate
- [ ] Configure firewall (ufw/iptables)
- [ ] Setup database backups
- [ ] Configure monitoring

## Requirements

**Ubuntu:**
- Ubuntu 20.04+ or Debian 11+
- Root/sudo access
- 2GB+ RAM
- 10GB+ disk space

**Docker:**
- Docker 20.10+
- Docker Compose 2.0+
- 2GB+ RAM
- 5GB+ disk space

## Support

For issues or questions, check the main README.md
