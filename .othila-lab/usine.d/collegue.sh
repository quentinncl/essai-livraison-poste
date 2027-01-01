#!/usr/bin/env bash
# usine: Joue Camille, de ton équipe, qui pousse son travail dans my-project sur GitHub (lab revue)
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# Le travail de Camille : la médiathèque « Les Tilleuls » déménage, et une « correction » du calcul de la date de retrait,
# glissée dans le même commit, qui retire un jour de trop.
main() {
  local email=camille.roy@valmorin.example branch=my-project dir
  cd "$USINE_ROOT"
  git fetch -q origin "$branch" 2>/dev/null \
    || die "$branch n'est pas sur ton dépôt GitHub, ou GitHub est injoignable. git push -u origin $branch, puis recommence."
  if grep -qx "$email" <<<"$(git log --format=%ae FETCH_HEAD)"; then
    ok "Le travail de Camille est déjà dans $branch."
    exit 0
  fi
  grep -q "nom: 'Les Tilleuls', ville: 'Valmorin'" <<<"$(git show FETCH_HEAD:app/src/app.js)" \
    || die "dans $branch sur GitHub, « Les Tilleuls » a déjà changé : ton commit y est-il parti ? Ta branche doit rester à part."

  # Une copie de travail jetable : ta branche et tes fichiers ne bougent pas.
  dir="$(mktemp -d)"
  trap 'git worktree remove --force "'"$dir"'/depot" >/dev/null 2>&1 || true; rm -rf "'"$dir"'"' EXIT
  git worktree add -q --detach "$dir/depot" FETCH_HEAD
  sed -i.bak \
    -e "s/nom: 'Les Tilleuls', ville: 'Valmorin'/nom: 'Les Tilleuls', ville: 'Saint-Aubin-sur-Morin'/" \
    -e "s/d.getUTCDate() + days)/d.getUTCDate() + days - 1)/" "$dir/depot/app/src/app.js"
  rm "$dir/depot/app/src/app.js.bak"
  GIT_AUTHOR_NAME="Camille Roy" GIT_AUTHOR_EMAIL="$email" GIT_COMMITTER_NAME="Camille Roy" GIT_COMMITTER_EMAIL="$email" \
    git -C "$dir/depot" -c commit.gpgsign=false commit -q --no-verify -a -m "Déplace Les Tilleuls à Saint-Aubin-sur-Morin"
  git -C "$dir/depot" push -q origin "HEAD:refs/heads/$branch" \
    || die "GitHub a refusé le travail de Camille. Lis le message ci-dessus, puis recommence."
  ok "Camille a poussé un commit dans $branch, sur ton dépôt GitHub."
  info "Recharge ta pull request."
}
main
exit
