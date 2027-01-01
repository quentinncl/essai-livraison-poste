# L'image de l'application : ce qu'il faut pour la lancer, et rien d'autre.
# Construction, depuis la racine du dépôt : docker build -t reservations:1.0 app
FROM node:24.22.3-trixie-slim
WORKDIR /app

# Les dépendances d'abord : cette couche ne se refait que si elles changent.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY src ./src

# Données par celui qui construit l'image : c'est ce que répond /version.
ARG APP_VERSION=0.0.0-dev
ARG APP_COMMIT=unknown
ENV APP_VERSION=${APP_VERSION} APP_COMMIT=${APP_COMMIT}

CMD ["node", "src/server.js"]

# Cette version ne démarre pas sans savoir combien de jours un livre réservé est gardé.
ENV APP_REQUIRED_ENV=RESERVATION_HOLD_DAYS

ENV RESERVATION_HOLD_DAYS=7
