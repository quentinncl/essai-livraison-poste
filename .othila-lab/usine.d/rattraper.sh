#!/usr/bin/env bash
# usine: Repart du début d'un lab, avec my-project au bon endroit (usine rattraper <lab>)
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# lab catchup crée une branche catchup-<lab> ; la suite du cours a besoin que ta branche principale s'appelle my-project.
# L'ancienne est gardée, sous le nom avant-<lab>.
main() {
  local lab="${1:-}" branch=my-project kept n=2 new
  [[ -n "$lab" ]] || die "dis quel lab : usine rattraper <lab>"
  cd "$USINE_ROOT"
  [[ -z "$(git status --porcelain)" ]] || die "tu as du travail non commité : git add -A && git commit -m \"Mon travail avant $lab\", puis recommence."
  npx lab catchup "$lab" || die "le rattrapage n'a pas eu lieu, rien n'a changé."
  new="$(git branch --show-current)"
  kept="avant-$lab"
  while git show-ref -q --verify "refs/heads/$kept"; do
    kept="avant-$lab-$n"
    n=$((n + 1))
  done
  if git show-ref -q --verify "refs/heads/$branch"; then
    git branch -m "$branch" "$kept"
    git branch -q --unset-upstream "$kept" 2>/dev/null || true
  fi
  git branch -m "$new" "$branch"
  title "Tes branches"
  ok "$branch part maintenant du début du lab $lab ; ton travail d'avant est dans $kept."
  if git push -q origin "$kept" 2>/dev/null && git push -q --force -u origin "$branch" 2>/dev/null; then
    ok "Poussées sur ton dépôt GitHub."
  else
    warn "Pas poussées : vérifie ta connexion, puis git push --force -u origin $branch"
  fi
  npm install --no-audit --no-fund --silent || warn "npm install a échoué : relance-le"
  npm --prefix app ci --no-audit --no-fund --silent || warn "npm ci a échoué dans app/ : relance-le"
  bash "$USINE_D/rebuild.sh"
  echo
  info "Ensuite : npx lab start $lab"
}
main "$@"
exit
