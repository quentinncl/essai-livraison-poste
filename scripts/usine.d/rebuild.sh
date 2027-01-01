#!/usr/bin/env bash
# usine: Reconstruit la base et l'application depuis tes fichiers (après un rattrapage, ou pour repartir propre)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

require_docker
bash "$USINE_D/down.sh"
if [[ ! -f "$USINE_ROOT/app/Dockerfile" ]]; then
  info "Pas encore de Dockerfile dans app/ : rien à reconstruire."
  exit 0
fi

title "Base"
ensure_network
docker run -d --name "$DB_CONTAINER" --network "$USINE_NETWORK" --env-file "$USINE_ROOT/app/.env" "$DB_IMAGE" >/dev/null
# Pendant sa première initialisation, PostgreSQL n'écoute pas encore sur le réseau : on attend 127.0.0.1, pas la socket.
wait_until 60 docker exec "$DB_CONTAINER" pg_isready -q -h 127.0.0.1 || die "la base ne répond pas : docker logs $DB_CONTAINER"
ok "$DB_CONTAINER répond"

title "Application"
docker build -q -t "$APP_IMAGE" "$USINE_ROOT/app" >/dev/null || die "l'image ne se construit pas : docker build -t $APP_IMAGE app"
docker run -d --name "$APP_CONTAINER" --network "$USINE_NETWORK" --env-file "$USINE_ROOT/app/.env" \
  -p 127.0.0.1:18080:8080 "$APP_IMAGE" >/dev/null
wait_until 30 docker exec "$APP_CONTAINER" node -e \
  "fetch('http://127.0.0.1:8080/ready').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" \
  || die "l'application n'est pas prête : docker logs $APP_CONTAINER"
ok "$APP_CONTAINER est prêt : http://127.0.0.1:18080"
