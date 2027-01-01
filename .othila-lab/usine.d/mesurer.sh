#!/usr/bin/env bash
# usine: Mesure ton pipeline sur GitHub : combien d'exécutions réussissent, et le temps de chaque étape
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# Tout vient de l'historique que GitHub garde : rien n'est chronométré ici. L'attente de ton accord n'est pas comptée, parce
# qu'elle ne dit rien du pipeline.
PIPELINE=ci.yml BRANCHE=my-project

main() {
  local depot runs id
  cd "$USINE_ROOT"
  depot="$(git remote get-url origin | sed -nE 's#.*github\.com[:/]+([^/]+/[^/]+)$#\1#p')"
  depot="${depot%.git}"
  [[ -n "$depot" && "$depot" != othila-academy/* ]] || die "origin doit pointer vers ton fork sur GitHub : git remote -v."
  runs="$(gh api "repos/$depot/actions/workflows/$PIPELINE/runs?branch=$BRANCHE&event=push&per_page=20")" \
    || die "GitHub n'a pas répondu, ou il ne connaît pas encore $PIPELINE."
  jq -e 'any(.workflow_runs[]; .status == "completed")' <<<"$runs" >/dev/null || die "aucune exécution terminée sur $BRANCHE."

  printf '## Mon pipeline, le %s\n\n' "$(date '+%d/%m/%Y à %H:%M')"
  jq -r '[.workflow_runs[] | select(.status == "completed") | .conclusion] | (map(select(. == "success")) | length) as $ok
    | "Exécutions réussies : \($ok) sur les \(length) dernières (\($ok * 100 / length | round) %)"' <<<"$runs"

  id="$(jq -r 'first(.workflow_runs[] | select(.conclusion == "success" or .status == "waiting") | .id) // empty' <<<"$runs")"
  [[ -n "$id" ]] || exit 0
  gh api "repos/$depot/actions/runs/$id/jobs?per_page=50" | jq -r '
    def duree: ((.completed_at | fromdate) - (.started_at | fromdate));
    .jobs |= map(select(.conclusion == "success")) |
    "Dernière version vérifiée : \(.jobs[0].head_sha[0:7]), \([.jobs[] | duree] | add) s de travail, sans compter ton accord\n",
    "| Job | Étape | Secondes |", "|---|---|---|",
    (.jobs | sort_by(.started_at)[] | .name as $job | .steps[]
      | select(.completed_at and (.name | test("^(Set up job|Complete job|Post )") | not))
      | "| \($job) | \(.name) | \(duree) |"),
    ""'
}
main "$@"
exit
