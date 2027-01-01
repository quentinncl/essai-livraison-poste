# L'image de l'application : ce qu'il faut pour la lancer, et rien d'autre.
# Construction, depuis la racine du dépôt : docker build -t reservations:1.0 app
FROM node:24.22.3-trixie-slim
WORKDIR /app

# Les dépendances d'abord : cette couche ne se refait que si elles changent.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY src ./src

CMD ["node", "src/server.js"]
