# Multi-stage build for darujmi-wishlist
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY packages/client/package*.json ./packages/client/
COPY packages/server/package*.json ./packages/server/

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Build the client application
FROM base AS client-builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build client
RUN npm run build:client

# Build the server application
FROM base AS server-builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client
WORKDIR /app/packages/server
RUN npx prisma generate

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV PORT 8000

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 expressjs

# Copy built applications
COPY --from=client-builder --chown=expressjs:nodejs /app/packages/client/.next ./packages/client/.next
COPY --from=client-builder --chown=expressjs:nodejs /app/packages/client/public ./packages/client/public
COPY --from=server-builder --chown=expressjs:nodejs /app/packages/server/src ./packages/server/src
COPY --from=server-builder --chown=expressjs:nodejs /app/packages/server/prisma ./packages/server/prisma
COPY --from=server-builder --chown=expressjs:nodejs /app/packages/server/package.json ./packages/server/
COPY --from=deps --chown=expressjs:nodejs /app/node_modules ./node_modules
COPY --from=deps --chown=expressjs:nodejs /app/package.json ./

USER expressjs

EXPOSE 8000

CMD ["npm", "run", "start:server"]