#!/usr/bin/env bash
# usine: Joue Camille, de ton équipe, qui pousse son travail dans my-project sur GitHub (usine collegue [cartes])
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# Un passage par lab. Chacun dit : le titre du commit, ce que le code doit contenir avant, et le changement.
#   tilleuls (revue)        la médiathèque déménage ; une « correction » de la date de retrait, glissée dedans, retire un jour
#   cartes   (pipeline-ci)  les cartes en minuscules ; la vérification qui suit, elle, attend des majuscules
AVANT_TILLEULS="nom: 'Les Tilleuls', ville: 'Valmorin'"
AVANT_CARTES="const carte = String(body.numero_carte ?? '');"

choisir() {
  case "$1" in
    tilleuls) SUJET="Déplace Les Tilleuls à Saint-Aubin-sur-Morin" AVANT="$AVANT_TILLEULS" ;;
    cartes) SUJET="Accepte les numéros de carte en minuscules" AVANT="$AVANT_CARTES" ;;
    *) die "je ne connais pas « $1 ». Passages de Camille : tilleuls (lab revue), cartes (lab pipeline-ci)." ;;
  esac
}

changer() {
  case "$1" in
    tilleuls)
      sed -i.bak -e "s/$AVANT_TILLEULS/nom: 'Les Tilleuls', ville: 'Saint-Aubin-sur-Morin'/" \
        -e "s/d.getUTCDate() + days)/d.getUTCDate() + days - 1)/" app/src/app.js
      ;;
    cartes) sed -i.bak "s/String(body.numero_carte ?? '');/String(body.numero_carte ?? '').trim().toLowerCase();/" app/src/app.js ;;
  esac
  rm app/src/app.js.bak
}

main() {
  local passage="${1:-tilleuls}" email=camille.roy@valmorin.example branch=my-project dir
  choisir "$passage"
  cd "$USINE_ROOT"
  git fetch -q origin "$branch" 2>/dev/null \
    || die "$branch n'est pas sur ton dépôt GitHub, ou GitHub est injoignable. git push -u origin $branch, puis recommence."
  if grep -qxF "$email $SUJET" <<<"$(git log --format='%ae %s' FETCH_HEAD)"; then
    ok "Ce travail de Camille est déjà dans $branch."
    exit 0
  fi
  grep -qF "$AVANT" <<<"$(git show FETCH_HEAD:app/src/app.js)" \
    || die "dans $branch sur GitHub, la ligne que Camille devait changer a déjà bougé. Appelle le formateur."

  # Une copie de travail jetable : ta branche et tes fichiers ne bougent pas.
  dir="$(mktemp -d)"
  trap 'git worktree remove --force "'"$dir"'/depot" >/dev/null 2>&1 || true; rm -rf "'"$dir"'"' EXIT
  git worktree add -q --detach "$dir/depot" FETCH_HEAD
  (cd "$dir/depot" && changer "$passage")
  GIT_AUTHOR_NAME="Camille Roy" GIT_AUTHOR_EMAIL="$email" GIT_COMMITTER_NAME="Camille Roy" GIT_COMMITTER_EMAIL="$email" \
    git -C "$dir/depot" -c commit.gpgsign=false commit -q --no-verify -a -m "$SUJET"
  git -C "$dir/depot" push -q origin "HEAD:refs/heads/$branch" \
    || die "GitHub a refusé le travail de Camille. Lis le message ci-dessus, puis recommence."
  ok "Camille a poussé un commit dans $branch, sur ton dépôt GitHub : « $SUJET »."
}
main "$@"
exit
