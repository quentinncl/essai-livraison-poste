#!/usr/bin/env bash
# usine: Dit ce qui tourne, et sur quelle image
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

require_docker
for name in "$DB_CONTAINER" "$APP_CONTAINER"; do
  state="$(container_state "$name")"
  if [[ "$state" == running ]]; then
    ok "$name — $(docker container inspect "$name" --format '{{.Config.Image}}')"
  else
    warn "$name — $state"
  fi
done
