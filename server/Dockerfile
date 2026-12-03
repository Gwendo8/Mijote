# Image du serveur de Mijote (API) : Node 24 sur Debian 13, comme Platine et la VM.
FROM node:24-trixie-slim
# Pas d'annonce de nouvelle version de npm dans le journal à chaque démarrage
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

WORKDIR /app
COPY package.json package-lock.json ./
# Dépendances complètes : l'outil des migrations (sequelize-cli) est rangé dans les dépendances de développement.
# sharp (photos) arrive avec sa bibliothèque d'images toute faite pour Linux : rien à installer en plus.
RUN npm ci && npm cache clean --force
COPY . .

# Les photos des recettes : dossier branché sur le disque de la VM (voir compose.yaml)
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000

# Met la base à jour (migrations), puis lance le serveur
CMD ["sh", "-c", "npx sequelize-cli db:migrate && node src/server.js"]
