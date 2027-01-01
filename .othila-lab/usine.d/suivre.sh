#!/usr/bin/env bash
# usine: Surveille ton registre et met en service, sur ton poste, les versions que ton pipeline désigne (Ctrl-C pour arrêter)
set -uo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# GitHub ne peut pas joindre ton poste : c'est donc ton poste qui va voir. Toutes les cinq secondes, cette commande regarde
# deux étiquettes de ton registre, « test » et « production ». Quand l'une désigne une nouvelle image, ou quand le fichier
# de réglages de l'environnement change, elle relance l'application de cet environnement, et vérifie qu'elle est prête.
# Un mot de passe peut vivre à part, dans environnements/<env>.secret.env, un fichier que Git ne doit pas suivre.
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

# Les fichiers de réglages d'un environnement : celui que Git suit, puis le secret s'il existe. Le dernier l'emporte.
fichiers() {
  echo "$USINE_ROOT/environnements/$1.env"
  [[ ! -f "$USINE_ROOT/environnements/$1.secret.env" ]] || echo "$USINE_ROOT/environnements/$1.secret.env"
}

mot_de_passe() {
  local file
  while read -r file; do sed -n 's/^DB_PASSWORD=//p' "$file"; done < <(fichiers "$1") | tail -n 1
}

# Après un rattrapage, le mot de passe de production n'est nulle part : Git ne l'a jamais vu. On en tire un nouveau, et on
# le donne aussi à la base si elle tourne déjà.
poser_secret() {
  local env="$1" nouveau
  [[ -z "$(mot_de_passe "$env")" ]] || return 0
  nouveau="lab-$(od -An -N6 -tx1 /dev/urandom | tr -d ' \n')"
  printf '# Mot de passe de LAB, propre à ce poste. Git ne doit pas suivre ce fichier.\nDB_PASSWORD=%s\n' "$nouveau" \
    >"$USINE_ROOT/environnements/$env.secret.env"
  [[ "$(container_state "valmorin-$env-db")" != running ]] || docker exec "valmorin-$env-db" \
    psql -q -U reservations -c "ALTER ROLE reservations PASSWORD '$nouveau'" >/dev/null
  dire "$env : aucun mot de passe trouvé, j'en ai tiré un nouveau dans environnements/$env.secret.env"
}

preparer_base() {
  local env="$1" name="valmorin-$1-db" password
  [[ "$(container_state "$name")" == running ]] && return 0
  docker rm -f "$name" >/dev/null 2>&1
  password="$(mot_de_passe "$env")"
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

empreinte() { while read -r file; do cat "$file"; done < <(fichiers "$1") | cksum; }

# Ce que le poste a vu en test s'écrit sur le commit, dans GitHub : toute l'équipe le voit, et le pipeline peut le lire.
# Deux résultats : poste/debout (l'application répond-elle ?) et poste/prete (peut-elle travailler, base comprise ?).
annoncer() {
  local commit="$1" debout="$2" prete="$3" resultat etat
  for resultat in "debout $debout" "prete $prete"; do
    read -r resultat etat <<<"$resultat"
    gh api -X POST "repos/$DEPOT/statuses/$commit" -f state="$etat" -f context="poste/$resultat" \
      -f description="vu en test, sur le poste" --silent 2>/dev/null \
      || { dire "test : GitHub n'a pas pris le résultat (gh auth status ?)"; return 1; }
  done
  dire "test : résultats écrits sur le commit, dans GitHub (poste/debout : $debout, poste/prete : $prete)"
}

deployer() {
  local env="$1" ref="$IMAGE@$2" name="valmorin-$1" port commit version reponse="" debout=failure n file
  local -a reglages=()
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
  while read -r file; do reglages+=(--env-file "$file"); done < <(fichiers "$env")
  docker rm -f "$name" >/dev/null 2>&1
  docker run -d --name "$name" --network "$USINE_NETWORK" -p "127.0.0.1:$port:8080" \
    "${reglages[@]}" "$ref" >/dev/null 2>"${TMPDIR:-/tmp}/usine-suivre.err" \
    || { dire "$env : lancement impossible : $(tail -n 1 "${TMPDIR:-/tmp}/usine-suivre.err")"; return 1; }
  for ((n = 0; n < ESSAIS; n++)); do
    sleep 1
    [[ "$(container_state "$name")" == running ]] || break
    reponse="$(docker exec "$name" node -e "fetch('http://127.0.0.1:8080/ready').then(async (r) => console.log(await r.text()), () => {})" 2>/dev/null)"
    if [[ "$reponse" == *'"ready"'* ]]; then
      dire "$env : version ${version:-?} (commit ${commit:0:7}) en service : http://127.0.0.1:$port"
      [[ "$env" != test ]] || annoncer "$commit" success success
      return 0
    fi
  done
  if [[ "$(container_state "$name")" == running ]]; then
    docker exec "$name" node -e "fetch('http://127.0.0.1:8080/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" \
      >/dev/null 2>&1 && debout=success
    dire "$env : version ${version:-?} (commit ${commit:0:7}) PAS PRÊTE : $(jq -r '.reason // empty' <<<"$reponse" 2>/dev/null || true)"
  else
    dire "$env : version ${version:-?} (commit ${commit:0:7}) REFUSE DE DÉMARRER : $(docker logs "$name" 2>&1 | tail -n 1 | jq -r '.msg // empty' 2>/dev/null || true)"
  fi
  [[ "$env" != test ]] || annoncer "$commit" "$debout" failure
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
  for env in test production; do
    poser_secret "$env"
    preparer_base "$env"
  done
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
