#!/usr/bin/env bash
# usine: Rattache le devcontainer au réseau du cours, pour joindre les conteneurs par leur nom (automatique au démarrage)
set -euo pipefail
# shellcheck source=_lib.sh
source "$USINE_D/_lib.sh"

# Silencieuse, idempotente, et ne doit jamais empêcher le devcontainer de démarrer.
docker_ok || exit 0
attach_self || true
