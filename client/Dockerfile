# Image du site de Mijote : construction avec Node, puis livraison des fichiers par Caddy.

# 1. Construction (npm run build → dossier dist)
FROM node:24-trixie-slim AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Commit affiché dans le profil (l'image n'a pas le dossier .git) : voir vite.config.js
ARG APP_COMMIT=dev
ENV APP_COMMIT=${APP_COMMIT}
RUN npm run build

# 2. Image finale : seulement Caddy et les fichiers construits
FROM caddy:2.11-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=construction /app/dist /srv
