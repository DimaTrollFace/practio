# Production images for Practio. Build from the repository root:
#   docker compose -f docker-compose.prod.yml build
#
# Stages:
#   builder - installs every dependency and builds the API and the web app.
#             The one-off seed also runs from this stage.
#   api     - the NestJS server with production dependencies only.
#   web     - Caddy with the web build: serves the app, proxies /api, does HTTPS.

# Same Debian base for building and running, so the native bcrypt module
# compiled here also loads in the api image.
FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV NX_DAEMON=false \
    NX_NO_CLOUD=true \
    NX_SKIP_NX_CACHE=true

COPY . .
RUN npm ci
RUN npx nx run-many -t build -p @practio/api @practio/web
# Writes apps/api/dist/package.json, a matching lockfile and the workspace libs.
RUN npx nx run @practio/api:prune

FROM node:24-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/apps/api/dist ./
# The pruned lockfile has no dev dependencies, while the generated
# package.json still lists them; npm ci refuses that mismatch.
RUN npm pkg delete devDependencies \
    && npm ci --omit=dev \
    && npm cache clean --force

USER node
EXPOSE 3000
CMD ["node", "main.js"]

FROM caddy:2-alpine AS web
COPY docker/caddy/Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/apps/web/dist /srv
