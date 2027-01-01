#!/usr/bin/env bash
# usine: Prépare l'orchestrateur et relie la base de production à son réseau (usine essaim fin : range tout)
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# L'orchestrateur de Docker s'appelle Swarm, « l'essaim ». Il est déjà dans Docker : rien à télécharger. Ses conteneurs se
# retrouvent sur leur propre réseau, valmorin-essaim ; la base de production le rejoint, avec ses réservations.
# On ne propose jamais de l'éteindre : « docker swarm leave » fait oublier à Docker le nom de tous les conteneurs en marche,
# ceux des autres projets compris, jusqu'à leur redémarrage (constaté le 1er janvier 2027, Docker 29.10.1).
RESEAU=valmorin-essaim PILE=valmorin BASE=valmorin-production-db

fin() {
  docker stack rm "$PILE" >/dev/null 2>&1 || true
  wait_until 30 bash -c "[[ -z \"\$(docker ps -q --filter label=com.docker.stack.namespace=$PILE)\" ]]" || true
  docker network disconnect "$RESEAU" "$BASE" >/dev/null 2>&1 || true
  if ! docker network inspect "$RESEAU" >/dev/null 2>&1 || wait_until 15 docker network rm "$RESEAU"; then
    ok "L'application n'est plus dans l'essaim, et son réseau est supprimé. Ta production d'avant n'a pas bougé."
  else
    warn "réseau $RESEAU gardé : un conteneur l'utilise encore"
  fi
  info "L'orchestrateur reste allumé : il ne gêne rien, et n'a plus rien à faire."
}

main() {
  local depot
  require_docker
  [[ "${1:-}" != fin ]] || { fin; exit 0; }
  [[ "$(container_state "$BASE")" == running ]] \
    || die "la base de production ne tourne pas. Lance usine suivre dans un autre terminal, puis recommence."
  if [[ "$(docker info --format '{{.Swarm.LocalNodeState}}')" != active ]]; then
    docker swarm init --advertise-addr 127.0.0.1 >/dev/null || die "l'orchestrateur ne démarre pas (message ci-dessus)."
  fi
  ok "L'orchestrateur est allumé, avec une seule machine : ton poste."
  docker network inspect "$RESEAU" >/dev/null 2>&1 || docker network create --driver overlay --attachable "$RESEAU" >/dev/null
  docker container inspect "$BASE" --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' | grep -qw -- "$RESEAU" \
    || docker network connect "$RESEAU" "$BASE"
  ok "La base de production a rejoint le réseau $RESEAU."
  depot="$(git -C "$USINE_ROOT" remote get-url origin | sed -nE 's#.*github\.com[:/]+([^/]+/[^/]+)$#\1#p' | tr '[:upper:]' '[:lower:]')"
  info "L'image à donner à l'orchestrateur, celle que ton pipeline a mise en production :"
  info "  ghcr.io/${depot%.git}:production"
}
main "$@"
exit
