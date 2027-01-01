#!/usr/bin/env bash
# usine: Surveille ton registre et met en service, sur ton poste, les versions que ton pipeline désigne (Ctrl-C pour arrêter)
set -uo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# GitHub ne peut pas joindre ton poste : c'est donc ton poste qui va voir. Toutes les cinq secondes, cette commande regarde
# deux étiquettes de ton registre, « test » et « production ». Quand l'une désigne une nouvelle image, ou quand le fichier
# de réglages de l'environnement change, elle relance l'application de cet environnement, et vérifie qu'elle est prête.
#
#   environnement   conteneur               base                       adresse sur ton poste        réglages
#   test            valmorin-test           valmorin-test-db           http://127.0.0.1:18081       environnements/test.env
#   production      valmorin-production     valmorin-production-db     http://127.0.0.1:18082       environnements/production.env
PAUSE="${USINE_SUIVRE_PAUSE:-5}"
ESSAIS="${USINE_SUIVRE_ESSAIS:-20}"

dire() { printf '%s  %s\n' "$(date +%H:%M:%S)" "$*"; }
port_de() { if [[ "$1" == test ]]; then echo 18081; else echo 18082; fi; }

# propriétaire/dépôt du fork, d'après origin.
depot() {
  local url
  url="$(git -C "$USINE_ROOT" remote get-url origin 2>/dev/null)" || return 1
  sed -nE 's#.*github\.com[:/]+([^/]+/[^/]+)$#\1#p' <<<"${url%.git}" | tr '[:upper:]' '[:lower:]'
}

# Les deux fichiers de réglages, posés au premier lancement : ils font partie de ton projet, commite-les.
poser_reglages() {
  local env file
  mkdir -p "$USINE_ROOT/environnements"
  for env in test production; do
    file="$USINE_ROOT/environnements/$env.env"
    [[ -f "$file" ]] && continue
    cat >"$file" <<EOF
# Réglages de l'environnement « $env », donnés à l'application au lancement. Identifiants de lab, factices.
DB_HOST=valmorin-$env-db
DB_NAME=reservations
DB_USER=reservations
DB_PASSWORD=lab-$env-password
EOF
    dire "environnements/$env.env créé : il fait partie de ton projet"
  done
}

preparer_base() {
  local env="$1" name="valmorin-$1-db" password
  [[ "$(container_state "$name")" == running ]] && return 0
  docker rm -f "$name" >/dev/null 2>&1
  password="$(sed -n 's/^DB_PASSWORD=//p' "$USINE_ROOT/environnements/$env.env" | tail -n 1)"
  docker run -d --name "$name" --network "$USINE_NETWORK" -e POSTGRES_USER=reservations -e POSTGRES_DB=reservations \
    -e POSTGRES_PASSWORD="$password" "$DB_IMAGE" >/dev/null || dire "$env : la base ne démarre pas (docker logs $name)"
}

# Le condensat (sha256:…) que désigne une étiquette du registre, sans rien télécharger. Vide si elle n'existe pas.
condensat() {
  local token
  token="$(curl -s -m 10 "https://ghcr.io/token?scope=repository:$DEPOT:pull" | jq -r '.token // empty' 2>/dev/null)"
  curl -s -m 10 -o /dev/null -D - \
    -H "Authorization: Bearer $token" \
    -H 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json' \
    "https://ghcr.io/v2/$DEPOT/manifests/$1" \
    | tr -d '\r' | awk 'NR == 1 && $2 != 200 { exit } tolower($1) == "docker-content-digest:" { print $2 }'
}

empreinte() { cksum <"$USINE_ROOT/environnements/$1.env"; }

# Le résultat du test s'écrit sur le commit, dans GitHub : toute l'équipe le voit, et le pipeline peut le lire.
annoncer() {
  if gh api -X POST "repos/$DEPOT/statuses/$1" -f state="$2" -f context=poste/test -f description="$3" --silent 2>/dev/null; then
    dire "test : résultat écrit sur le commit dans GitHub ($3)"
  else
    dire "test : GitHub n'a pas pris le résultat (gh auth status ?)"
  fi
}

deployer() {
  local env="$1" ref="$IMAGE@$2" name="valmorin-$1" port commit version reponse="" n
  port="$(port_de "$env")"
  ensure_network
  preparer_base "$env"
  if ! docker image inspect "$ref" >/dev/null 2>&1; then
    docker pull --quiet "$ref" >/dev/null 2>"${TMPDIR:-/tmp}/usine-suivre.err" \
      || { dire "$env : téléchargement impossible : $(tail -n 1 "${TMPDIR:-/tmp}/usine-suivre.err")"; return 1; }
  fi
  variable() { docker image inspect "$ref" --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n "s/^$1=//p"; }
  commit="$(variable APP_COMMIT)"
  version="$(variable APP_VERSION)"
  docker rm -f "$name" >/dev/null 2>&1
  docker run -d --name "$name" --network "$USINE_NETWORK" -p "127.0.0.1:$port:8080" \
    --env-file "$USINE_ROOT/environnements/$env.env" "$ref" >/dev/null 2>"${TMPDIR:-/tmp}/usine-suivre.err" \
    || { dire "$env : lancement impossible : $(tail -n 1 "${TMPDIR:-/tmp}/usine-suivre.err")"; return 1; }
  for ((n = 0; n < ESSAIS; n++)); do
    sleep 1
    [[ "$(container_state "$name")" == running ]] || break
    reponse="$(docker exec "$name" node -e "fetch('http://127.0.0.1:8080/ready').then(async (r) => console.log(await r.text()), () => {})" 2>/dev/null)"
    if [[ "$reponse" == *'"ready"'* ]]; then
      dire "$env : version ${version:-?} (commit ${commit:0:7}) en service : http://127.0.0.1:$port"
      [[ "$env" != test ]] || annoncer "$commit" success "prête"
      return 0
    fi
  done
  if [[ "$(container_state "$name")" == running ]]; then
    dire "$env : version ${version:-?} (commit ${commit:0:7}) PAS PRÊTE : $(jq -r '.reason // empty' <<<"$reponse" 2>/dev/null || true)"
  else
    dire "$env : version ${version:-?} (commit ${commit:0:7}) REFUSE DE DÉMARRER : $(docker logs "$name" 2>&1 | tail -n 1 | jq -r '.msg // empty' 2>/dev/null || true)"
  fi
  [[ "$env" != test ]] || annoncer "$commit" failure "pas prête"
  return 1
}

main() {
  local env courant reglages
  local -A vu=() vus_reglages=() absent=()
  require_docker
  DEPOT="$(depot)"
  [[ -n "$DEPOT" && "$DEPOT" != othila-academy/* ]] || die "origin doit pointer vers ton fork sur GitHub : git remote -v."
  IMAGE="ghcr.io/$DEPOT"
  for env in test production; do
    docker ps --filter "publish=$(port_de "$env")" --format '{{.Names}}' | grep -vx "valmorin-$env" | while read -r courant; do
      dire "attention : le port $(port_de "$env") est pris par le conteneur $courant (docker rm -f $courant)"
    done
  done
  ensure_network
  poser_reglages
  preparer_base test
  preparer_base production
  # Ce qui tourne déjà n'est pas relancé : on reprend la surveillance où elle s'était arrêtée.
  for env in test production; do
    if [[ "$(container_state "valmorin-$env")" == running ]]; then
      courant="$(docker container inspect "valmorin-$env" --format '{{.Config.Image}}')"
      vu[$env]="${courant#*@}"
      vus_reglages[$env]="$(empreinte "$env")"
    fi
  done
  dire "Je surveille $IMAGE (étiquettes test et production). Ctrl-C pour arrêter."
  while true; do
    for env in test production; do
      courant="$(condensat "$env")"
      if [[ -z "$courant" ]]; then
        [[ -n "${absent[$env]:-}" ]] || dire "$env : rien de publié pour l'instant"
        absent[$env]=oui
        continue
      fi
      reglages="$(empreinte "$env")"
      # Un conteneur supprimé à la main revient ; un conteneur qui refuse de démarrer, non : il attend un changement.
      if [[ "$courant" == "${vu[$env]:-}" && "$reglages" == "${vus_reglages[$env]:-}" ]]; then
        [[ "$(container_state "valmorin-$env")" == absent ]] || continue
        dire "$env : le conteneur a disparu, je le relance"
      elif [[ "$courant" == "${vu[$env]:-}" ]]; then
        dire "$env : réglages changés, je relance la même image"
      else
        dire "$env : nouvelle image désignée par ton pipeline, je la prends"
      fi
      vu[$env]="$courant"
      vus_reglages[$env]="$reglages"
      deployer "$env" "$courant"
    done
    sleep "$PAUSE"
  done
}
main
exit
