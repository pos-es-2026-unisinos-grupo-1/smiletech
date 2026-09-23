FROM node:25-alpine AS build
RUN apk upgrade --no-cache && apk add --no-cache openssl ca-certificates
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
COPY mobile/package.json mobile/package.json
RUN npm ci --workspace backend --include-workspace-root=false --no-audit --no-fund
COPY backend backend
RUN DATABASE_URL=postgresql://localhost/build npm run prisma:generate
RUN npm run build:backend

FROM build AS production-deps
RUN npm prune --omit=dev --workspace backend --include-workspace-root=false --ignore-scripts
RUN mkdir -p /app/backend/node_modules

FROM node:25-alpine AS runtime
RUN apk upgrade --no-cache && apk add --no-cache openssl ca-certificates \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=production-deps --chown=node:node /app/backend/node_modules ./backend/node_modules
COPY --from=build --chown=node:node /app/backend/dist ./backend/dist
COPY --from=build --chown=node:node /app/backend/package.json ./backend/package.json
USER node
WORKDIR /app/backend
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
