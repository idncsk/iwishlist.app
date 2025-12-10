#!/bin/bash
set -e

# iwishlist - Docker Deployment Script
# Run as: ./scripts/setup-docker.sh

echo "🎁 Setting up iwishlist with Docker..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
DOMAIN="${DOMAIN:-iwishlist.sk}"
JWT_SECRET="${JWT_SECRET:-$(openssl rand -base64 32)}"
PORT="${PORT:-8000}"
MODE="${MODE:-production}"

echo -e "${GREEN}Configuration:${NC}"
echo "  Domain: $DOMAIN"
echo "  Port: $PORT"
echo "  Mode: $MODE"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Docker is not installed!${NC}"
    echo "Install Docker first:"
    echo "  curl -fsSL https://get.docker.com | sh"
    echo "  sudo usermod -aG docker $USER"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null 2>&1; then
    echo -e "${RED}Docker Compose is not installed!${NC}"
    echo "Install Docker Compose first."
    exit 1
fi

# Determine compose command
if docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
else
    COMPOSE_CMD="docker-compose"
fi

echo -e "${GREEN}✓ Docker and Docker Compose are installed${NC}"

# Create necessary directories
echo -e "${YELLOW}📁 Creating data directory...${NC}"
mkdir -p ./data
chmod 777 ./data

# Create or update .env file
echo -e "${YELLOW}⚙️  Configuring environment...${NC}"
if [ ! -f "./packages/server/.env" ]; then
    cat > "./packages/server/.env" <<EOF
# Database
DATABASE_URL=file:./data/production.db

# Server
NODE_ENV=${MODE}
PORT=${PORT}
FRONTEND_URL=https://${DOMAIN}

# JWT Secret (randomly generated)
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=7d

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
EOF
    echo -e "${GREEN}✓ Server environment file created${NC}"
else
    echo -e "${YELLOW}Server .env file exists, skipping...${NC}"
fi

# Create client env file
if [ ! -f "./packages/client/.env.local" ]; then
    cat > "./packages/client/.env.local" <<EOF
NEXT_PUBLIC_API_URL=https://${DOMAIN}/api
EOF
    echo -e "${GREEN}✓ Client environment file created${NC}"
fi

# Build and start containers
echo -e "${YELLOW}🐳 Building Docker images...${NC}"
$COMPOSE_CMD build

echo -e "${YELLOW}🚀 Starting services...${NC}"
$COMPOSE_CMD up -d

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to start...${NC}"
sleep 5

# Initialize database
echo -e "${YELLOW}🗄️  Initializing database...${NC}"
$COMPOSE_CMD exec -T app sh -c "cd packages/server && npx prisma generate && npx prisma db push" || {
    echo -e "${RED}Database initialization failed. Checking container logs...${NC}"
    $COMPOSE_CMD logs app
    exit 1
}

# Check if services are running
echo -e "${YELLOW}🔍 Checking service health...${NC}"
if curl -f http://localhost:${PORT}/health &> /dev/null; then
    echo -e "${GREEN}✓ API is responding!${NC}"
else
    echo -e "${RED}⚠️  API health check failed${NC}"
    echo "Check logs with: $COMPOSE_CMD logs app"
fi

echo ""
echo -e "${GREEN}✨ Docker setup complete!${NC}"
echo ""
echo -e "${BLUE}Useful commands:${NC}"
echo "  View logs:      $COMPOSE_CMD logs -f"
echo "  Stop services:  $COMPOSE_CMD down"
echo "  Restart:        $COMPOSE_CMD restart"
echo "  Shell access:   $COMPOSE_CMD exec app sh"
echo ""
echo -e "${BLUE}Services:${NC}"
echo "  Web:  http://localhost:3000"
echo "  API:  http://localhost:${PORT}"
echo ""
echo -e "${YELLOW}For production with SSL:${NC}"
echo "1. Install nginx on host"
echo "2. Configure reverse proxy to localhost:${PORT}"
echo "3. Setup SSL with certbot"
echo ""
echo "🎁 Your wishlist app is running in Docker!"
