#!/usr/bin/env bash
# Fonctions communes aux commandes de usine. À sourcer : source "$USINE_D/_lib.sh"

USINE_ROOT="${USINE_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
USINE_D="${USINE_D:-$USINE_ROOT/scripts/usine.d}"

# Le projet : deux conteneurs et un réseau, où ils se retrouvent par leur nom (le devcontainer aussi).
USINE_NETWORK="${USINE_NETWORK:-valmorin}"
export APP_CONTAINER=reservations DB_CONTAINER=reservations-db
export APP_IMAGE=reservations:1.0 DB_IMAGE=postgres:18-alpine
USINE_IMAGES_FILE="${USINE_IMAGES_FILE:-$USINE_ROOT/infra/images.txt}"

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
  _c_ok=$'\033[32m' _c_warn=$'\033[33m' _c_fail=$'\033[31m' _c_dim=$'\033[2m' _c_bold=$'\033[1m' _c_off=$'\033[0m'
else
  _c_ok='' _c_warn='' _c_fail='' _c_dim='' _c_bold='' _c_off=''
fi

title() { printf '\n%s%s%s\n' "$_c_bold" "$*" "$_c_off"; }
info() { printf '  %s\n' "$*"; }
ok() { printf '  %s✓%s %s\n' "$_c_ok" "$_c_off" "$*"; }
warn() { printf '  %s⚠%s %s\n' "$_c_warn" "$_c_off" "$*"; }
fail() { printf '  %s✗%s %s\n' "$_c_fail" "$_c_off" "$*"; }
hint() { printf '      %s→ %s%s\n' "$_c_dim" "$*" "$_c_off"; }
die() {
  printf '%susine :%s %s\n' "$_c_fail" "$_c_off" "$*" >&2
  exit 1
}

# Le démon Docker répond-il ?
docker_ok() { docker info >/dev/null 2>&1; }

require_docker() {
  docker_ok || die "Docker ne répond pas. Lance Docker Desktop (ou le service docker), puis recommence."
}

# Liste les images de infra/images.txt : une référence par ligne, commentaires (#) et lignes vides ignorés.
list_images() {
  [[ -f "$USINE_IMAGES_FILE" ]] || return 0
  sed -e 's/[[:space:]]*#.*$//' -e 's/^[[:space:]]*//' -e '/^$/d' "$USINE_IMAGES_FILE"
}

# L'image est-elle déjà sur le poste ?
image_present() { docker image inspect "$1" >/dev/null 2>&1; }

# Identifiant du conteneur dans lequel on tourne (le devcontainer), vide si on est sur l'hôte.
# Lu dans mountinfo, car sur Codespaces le hostname n'est pas l'identifiant ; à défaut, le hostname.
self_container() {
  local id
  [[ -f /.dockerenv ]] || return 0
  id="$(grep -o 'containers/[0-9a-f]\{64\}' /proc/self/mountinfo 2>/dev/null | head -n 1 || true)"
  id="${id#containers/}"
  docker container inspect "${id:-$(hostname)}" --format '{{.Id}}' 2>/dev/null || true
}

# Crée un réseau Docker s'il manque (celui du cours par défaut), et y rattache le devcontainer. Idempotent.
ensure_network() {
  local network="${1:-$USINE_NETWORK}"
  docker network inspect "$network" >/dev/null 2>&1 || docker network create "$network" >/dev/null
  attach_self "$network"
}

# Rattache le devcontainer à un réseau existant, pour joindre ses conteneurs par leur nom. Idempotent.
attach_self() {
  local network="${1:-$USINE_NETWORK}" self
  self="$(self_container)"
  [[ -n "$self" ]] || return 0
  docker network inspect "$network" >/dev/null 2>&1 || return 0
  # Sur Codespaces, le devcontainer partage le réseau de la machine (mode host) : il ne peut rejoindre aucun
  # réseau, mais il joint chaque conteneur par son adresse. On écrit donc les noms dans /etc/hosts.
  if [[ "$(docker inspect "$self" --format '{{.HostConfig.NetworkMode}}')" == host ]]; then
    hosts_fallback "$network"
    return 0
  fi
  if ! docker inspect "$self" --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' | grep -qw -- "$network"; then
    docker network connect "$network" "$self"
  fi
}

# Écrit dans /etc/hosts « adresse nom » pour chaque conteneur du réseau, dans un bloc repéré par « # usine:<réseau> »,
# réécrit à chaque appel (les adresses changent à chaque démarrage). Le reste du fichier ne bouge pas.
hosts_fallback() {
  local network="$1" file="${USINE_HOSTS_FILE:-/etc/hosts}" mark lines content
  mark=" # usine:$network"
  lines="$(docker network inspect "$network" \
    --format '{{range .Containers}}{{.IPv4Address}} {{.Name}}{{"\n"}}{{end}}' | sed -e 's#/[0-9]* # #' -e '/^$/d')"
  content="$(grep -vF -- "$mark" "$file" || true)"
  # shellcheck disable=SC2001 # une substitution par ligne : sed est ici plus lisible qu'un développement Bash
  [[ -z "$lines" ]] || content+=$'\n'"$(sed -e "s|\$|$mark|" <<<"$lines")"
  [[ "$content" == "$(cat "$file")" ]] && return 0
  # /etc/hosts est monté dans le conteneur : on le réécrit en place, jamais par remplacement.
  if [[ -w "$file" ]]; then
    printf '%s\n' "$content" >"$file"
  else
    printf '%s\n' "$content" | sudo -n tee "$file" >/dev/null \
      || die "devcontainer en réseau host : impossible d'écrire dans $file (sudo refusé)"
  fi
}

# État d'un conteneur (running, exited…), ou « absent ».
container_state() {
  local state
  state="$(docker container inspect "$1" --format '{{.State.Status}}' 2>/dev/null || true)"
  echo "${state:-absent}"
}

# Attend qu'une commande réussisse (au plus $1 secondes).
wait_until() {
  local deadline=$((SECONDS + $1))
  shift
  until "$@" >/dev/null 2>&1; do
    ((SECONDS < deadline)) || return 1
    sleep 1
  done
}
