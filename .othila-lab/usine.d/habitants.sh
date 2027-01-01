#!/usr/bin/env bash
# usine: Joue des habitants qui réservent sans arrêt dans l'essaim (Ctrl-C pour arrêter et lire le bilan)
set -uo pipefail
# shellcheck source=../../scripts/usine.d/_lib.sh
source "$USINE_D/_lib.sh"

# Un habitant par quart de seconde. Si sa réservation échoue, il recharge la page, comme tout le monde. Le bilan est gardé
# dans .othila-lab/local/habitants.json : le check du lab compare ce qui a été promis et ce que la base a gardé.
RESEAU=valmorin-essaim SERVICE=valmorin_guichet
BILAN="$USINE_ROOT/.othila-lab/local/habitants.json"

HABITANTS=$(cat <<'JS'
const [serie, secondes] = process.argv.slice(-2);
const fin = secondes === '0' ? Infinity : Date.now() + Number(secondes) * 1000;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const heure = () => process.env.DECALAGE ? new Date(Date.now() + Number(process.env.DECALAGE) * 1000).toISOString().slice(11, 19) : '';
const bilan = { serie, promises: 0, reprises: 0, attente: 0 };
let arret = false;
process.on('SIGINT', () => { arret = true; });
process.on('SIGTERM', () => { arret = true; });
while (!arret && Date.now() < fin) {
  const debut = Date.now();
  const body = JSON.stringify({ numero_carte: 'VAL000123', titre: `Essai ${serie} n° ${bilan.promises + 1}`, site_id: 1 + (bilan.promises % 6) });
  for (;;) {
    try {
      const r = await fetch('http://guichet:8080/api/reservations', { method: 'POST', headers: { connection: 'close' }, body, signal: AbortSignal.timeout(3000) });
      if (r.status !== 201) throw new Error(`le guichet répond HTTP ${r.status}`);
      bilan.promises += 1;
      break;
    } catch (e) {
      if (arret) break;
      if (e.cause?.code === 'ENOTFOUND') { console.log('Aucun guichet à cette adresse. docker service ls dit ce qui tourne.'); process.exit(1); }
      bilan.reprises += 1;
      console.log(`${heure()}  raté (${e.cause?.code ?? e.message}), l'habitant recharge la page`);
      await pause(500);
    }
  }
  const attente = Date.now() - debut;
  bilan.attente = Math.max(bilan.attente, attente);
  if (bilan.promises % 20 === 0) console.log(`${heure()}  ${bilan.promises} réservations enregistrées`);
  await pause(250);
}
console.log('BILAN ' + JSON.stringify(bilan));
JS
)

main() {
  local secondes="${1:-0}" serie ligne code
  require_docker
  docker network inspect "$RESEAU" >/dev/null 2>&1 || die "l'essaim n'est pas prêt : lance usine essaim."
  docker service inspect "$SERVICE" >/dev/null 2>&1 || die "aucun service $SERVICE : as-tu lancé docker stack deploy ?"
  serie="$(date +%H%M%S)"
  echo "Des habitants réservent, quatre par seconde. Ctrl-C pour arrêter et lire le bilan."
  # Ctrl-C s'adresse aux habitants : cette commande-ci reste là pour lire leur bilan.
  trap : INT
  while IFS= read -r ligne || [[ -n "$ligne" ]]; do
    if [[ "$ligne" == BILAN* ]]; then
      mkdir -p "$(dirname "$BILAN")"
      echo "${ligne#BILAN }" >"$BILAN"
      echo
      jq -r '"Bilan : \(.promises) réservations enregistrées, \(.reprises) à refaire. L’habitant le moins chanceux a attendu \(if .attente < 1000 then "\(.attente) ms" else "\(.attente / 100 | round / 10) s" end)."' "$BILAN"
    else
      echo "$ligne"
    fi
  done < <(docker run --rm --init --network "$RESEAU" -e DECALAGE="$(($(date +%z | sed -E 's/([+-])([0-9]{2})([0-9]{2})/\1(10#\2*3600+10#\3*60)/')))" \
    node:24.22.3-trixie-slim node --input-type=module -e "$HABITANTS" essai "$serie" "$secondes" 2>&1)
  code=0
  return "$code"
}
main "$@"
exit
