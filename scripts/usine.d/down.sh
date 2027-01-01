#!/usr/bin/env bash
# usine: Supprime les conteneurs du projet, environnements compris, et leur réseau (ton code ne bouge pas, les réservations sont perdues)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

require_docker
for name in "$APP_CONTAINER" "$DB_CONTAINER" valmorin-test valmorin-production valmorin-test-db valmorin-production-db; do
  [[ "$(container_state "$name")" == absent ]] && continue
  docker rm -f "$name" >/dev/null && ok "$name supprimé"
done
if docker network inspect "$USINE_NETWORK" >/dev/null 2>&1; then
  self="$(self_container)"
  [[ -z "$self" ]] || docker network disconnect "$USINE_NETWORK" "$self" 2>/dev/null || true
  if docker network rm "$USINE_NETWORK" >/dev/null 2>&1; then
    ok "réseau $USINE_NETWORK supprimé"
  else
    warn "réseau $USINE_NETWORK gardé : un autre conteneur l'utilise"
  fi
fi
