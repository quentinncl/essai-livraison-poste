#!/usr/bin/env bash
# usine: Joue Camille, de ton équipe, qui pousse son travail dans my-project sur GitHub (usine collegue [cartes|duree|chiffre|annonce|dates|parcours])
set -euo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# Un passage par lab. Chacun dit : le titre du commit, le fichier et la ligne qu'il doit trouver avant, et le changement.
#   tilleuls (revue)        la médiathèque déménage ; une « correction » de la date de retrait, glissée dedans, retire un jour
#   cartes   (pipeline-ci)  les cartes en minuscules ; la vérification qui suit, elle, attend des majuscules
#   duree    (deploiement)  la durée de mise de côté devient obligatoire ; le poste et le test la reçoivent, la production non
#   chiffre  (garde-fou)    les échanges avec la base sont chiffrés ; les tests passent, mais la base de Valmorin ne sait pas le faire
#   annonce  (securite)     un workflow de plus, utile et vert, avec tous les droits et une action jamais fixée
#   dates    (securite)     la date de retrait en toutes lettres, avec une bibliothèque qui a des failles connues
#   parcours (securite)     six tests de plus, justes et utiles, qui passent leur temps à attendre
AVANT_TILLEULS="nom: 'Les Tilleuls', ville: 'Valmorin'"
AVANT_CARTES="const carte = String(body.numero_carte ?? '');"

choisir() {
  FICHIER=app/src/app.js
  case "$1" in
    tilleuls) SUJET="Déplace Les Tilleuls à Saint-Aubin-sur-Morin" AVANT="$AVANT_TILLEULS" ;;
    cartes) SUJET="Accepte les numéros de carte en minuscules" AVANT="$AVANT_CARTES" ;;
    duree) SUJET="Rend réglable la durée de mise de côté" AVANT="DB_HOST=valmorin-test-db" FICHIER=environnements/test.env ;;
    chiffre) SUJET="Chiffre les échanges avec la base" AVANT="    connectionTimeoutMillis: 2000," FICHIER=app/src/db.js ;;
    annonce) SUJET="Annonce chaque nouveauté aux médiathèques" AVANT="export const SITES" ;;
    dates) SUJET="Donne la date de retrait en toutes lettres" AVANT="return send(res, 201, rows[0]);" ;;
    parcours) SUJET="Teste le parcours d'un habitant dans chaque médiathèque" AVANT="export const SITES" ;;
    *) die "je ne connais pas « $1 ». Passages de Camille : tilleuls (revue), cartes (pipeline-ci), duree (deploiement), chiffre (garde-fou), annonce, dates et parcours (securite)." ;;
  esac
}

changer() {
  case "$1" in
    tilleuls)
      sed -i.bak -e "s/$AVANT_TILLEULS/nom: 'Les Tilleuls', ville: 'Saint-Aubin-sur-Morin'/" \
        -e "s/d.getUTCDate() + days)/d.getUTCDate() + days - 1)/" app/src/app.js
      ;;
    cartes) sed -i.bak "s/String(body.numero_carte ?? '');/String(body.numero_carte ?? '').trim().toLowerCase();/" app/src/app.js ;;
    duree)
      printf '\n# Cette version ne démarre pas sans savoir combien de jours un livre réservé est gardé.\nENV APP_REQUIRED_ENV=RESERVATION_HOLD_DAYS\n' >>app/Dockerfile
      printf '# Jours pendant lesquels un livre réservé est mis de côté.\nRESERVATION_HOLD_DAYS=14\n' >>environnements/test.env
      printf '# Jours pendant lesquels un livre réservé est mis de côté.\nRESERVATION_HOLD_DAYS=7\n' >>app/.env
      ;;
    chiffre) sed -i.bak "s/^    connectionTimeoutMillis: 2000,/    ssl: true, \/\/ les échanges avec la base sont chiffrés\n&/" app/src/db.js ;;
    annonce) cp "$USINE_LABS_D/camille/annonce.yml" .github/workflows/annonce.yml ;;
    dates)
      node "$USINE_LABS_D/camille/dates.mjs" app/src/app.js
      (cd app && npm install moment@2.29.1 --save-exact --package-lock-only --ignore-scripts --no-audit --no-fund --silent) \
        || die "le registre npm est injoignable. Vérifie ta connexion, puis recommence."
      ;;
    parcours) cp "$USINE_LABS_D/camille/parcours.test.js" app/test/parcours.test.js ;;
  esac
  rm -f app/src/*.bak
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
  git cat-file -e "FETCH_HEAD:$FICHIER" 2>/dev/null \
    || die "$FICHIER n'est pas encore dans $branch sur GitHub. Commite-le, pousse, puis recommence."
  grep -qF "$AVANT" <<<"$(git show "FETCH_HEAD:$FICHIER")" \
    || die "dans $branch sur GitHub, ce que Camille devait changer dans $FICHIER a déjà bougé. Appelle le formateur."

  # Une copie de travail jetable : ta branche et tes fichiers ne bougent pas.
  dir="$(mktemp -d)"
  trap 'git worktree remove --force "'"$dir"'/depot" >/dev/null 2>&1 || true; rm -rf "'"$dir"'"' EXIT
  git worktree add -q --detach "$dir/depot" FETCH_HEAD
  (cd "$dir/depot" && changer "$passage")
  git -C "$dir/depot" add -A
  GIT_AUTHOR_NAME="Camille Roy" GIT_AUTHOR_EMAIL="$email" GIT_COMMITTER_NAME="Camille Roy" GIT_COMMITTER_EMAIL="$email" \
    git -C "$dir/depot" -c commit.gpgsign=false commit -q --no-verify -m "$SUJET"
  git -C "$dir/depot" push -q origin "HEAD:refs/heads/$branch" \
    || die "GitHub a refusé le travail de Camille. Lis le message ci-dessus, puis recommence."
  ok "Camille a poussé un commit dans $branch, sur ton dépôt GitHub : « $SUJET »."
}
main "$@"
exit
