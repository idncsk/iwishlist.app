# darujmi.sk — db volume + single app container (API + web)
FROM node:18-alpine AS base
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

FROM base AS deps
COPY package*.json ./
COPY packages/client/package*.json ./packages/client/
COPY packages/server/package*.json ./packages/server/
COPY packages/server/prisma ./packages/server/prisma
RUN npm ci
RUN cd packages/server && npx prisma generate

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_URL=/api
RUN npm run build:client

FROM base AS app
ENV NODE_ENV=production
ENV API_PORT=3001
ENV WEB_PORT=3000
ENV DATABASE_URL=file:/app/data/app.db
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package*.json ./
COPY --from=build /app/packages/server ./packages/server
COPY --from=build /app/packages/client/.next ./packages/client/.next
COPY --from=build /app/packages/client/public ./packages/client/public
COPY --from=build /app/packages/client/package.json ./packages/client/
COPY --from=build /app/packages/client/next.config.ts ./packages/client/
COPY scripts/docker-entrypoint.sh /entrypoint.sh
COPY scripts/docker-start.sh /start.sh
RUN chmod +x /entrypoint.sh /start.sh && mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 3000 3001
ENTRYPOINT ["/entrypoint.sh"]
CMD ["/start.sh"]
