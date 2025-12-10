# Multi-stage build for darujmi-wishlist
FROM node:18-alpine AS base

# Install ALL dependencies for building
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY packages/client/package*.json ./packages/client/
COPY packages/server/package*.json ./packages/server/

# Copy Prisma schema before install (needed for postinstall hook)
COPY packages/server/prisma ./packages/server/prisma

# Install ALL dependencies (including devDependencies for build)
RUN npm ci --ignore-scripts

# Run only necessary postinstall (Prisma generate)
RUN cd packages/server && npx prisma generate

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

# Generate Prisma client (already done but ensure it's fresh)
WORKDIR /app/packages/server
RUN npx prisma generate

# Install production dependencies only
FROM base AS prod-deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package*.json ./
COPY packages/server/package*.json ./packages/server/
COPY packages/client/package*.json ./packages/client/
COPY packages/server/prisma ./packages/server/prisma

RUN npm ci --omit=dev --ignore-scripts
RUN cd packages/server && npx prisma generate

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
COPY --from=prod-deps --chown=expressjs:nodejs /app/node_modules ./node_modules
COPY --from=prod-deps --chown=expressjs:nodejs /app/package.json ./

USER expressjs

EXPOSE 8000 3000

# Start both server and client in production
CMD ["sh", "-c", "npm run start:server & npm run start:client"]
