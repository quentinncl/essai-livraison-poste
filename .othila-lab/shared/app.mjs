// L'application vue d'un check : on l'interroge depuis son propre conteneur, par le port où elle écoute. Ça marche à
// toutes les étapes, réseau commun ou pas, depuis le devcontainer comme depuis le poste.
import { assert } from '@othila-academy/lab';
import { pause } from './attendre.mjs';
import { dockerExec, inspect, requireDocker } from './docker.mjs';
import { ROOT, run } from './run.mjs';

export const APP = 'reservations';
export const DB = 'reservations-db';
export const PHRASE = 'Service de réservation des médiathèques de Valmorin';

const ASK = `const [path, method, body] = process.argv.slice(1);
fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + path, { method, body: body || undefined, signal: AbortSignal.timeout(4000) })
  .then(async (r) => console.log(JSON.stringify({ status: r.status, text: await r.text() })), (e) => console.log(JSON.stringify({ error: e.cause?.code ?? e.name })));`;

// Le conteneur, en marche. Sinon, un message qui renvoie à la liste ou aux logs, jamais à la réponse.
export async function requireContainer(name) {
  await requireDocker();
  const info = await inspect(name);
  assert(info, `Attendu : un conteneur nommé ${name}. Constaté : aucun. Que montre docker ps -a ?`);
  assert(info.State.Running, `Attendu : ${name} en marche. Constaté : conteneur arrêté. Que dit la dernière ligne de ses logs ? docker logs ${name}`);
  return info;
}

// Une requête à l'application : { status, json, text }, ou { error }.
export async function ask(path, { method = 'GET', body } = {}) {
  await requireContainer(APP);
  const args = ['node', '-e', ASK, path, method, ...(body ? [JSON.stringify(body)] : [])];
  const r = await dockerExec(APP, args);
  assert(r.code === 0, `Attendu : Node.js dans l'image de ${APP}. Constaté : la commande node n'y répond pas. Quelle image as-tu mise dans FROM ?`);
  const answer = JSON.parse(r.stdout.trim().split('\n').pop());
  try {
    answer.json = JSON.parse(answer.text);
  } catch {
    answer.json = null;
  }
  return answer;
}

// L'application est prête : elle répond, et sa base aussi. Un démarrage prend quelques secondes ; un réglage absent ou un
// nom introuvable ne s'arrangera pas tout seul : on le dit aussitôt.
const DEMARRAGE = /refusée par l'hôte|ne répond pas|injoignable/;
export async function requireReady({ delai = 8 } = {}) {
  await requireContainer(APP);
  const fin = Date.now() + delai * 1000;
  for (;;) {
    const r = await ask('/ready');
    if (r.status === 200) return;
    const raison = r.json?.reason;
    if (Date.now() >= fin || (raison && !DEMARRAGE.test(raison))) {
      throw new Error(raison
        ? `Attendu : une application prête. Constaté : /ready répond « ${raison} ». A-t-elle ses réglages, et est-elle sur le même réseau que sa base ?`
        : `Attendu : une application prête. Constaté : aucune réponse sur /ready (${r.error ?? `HTTP ${r.status}`}). Que disent ses logs ?`);
    }
    await pause(1000);
  }
}

// Ce que rend le code de app/, tel qu'il est sur le disque : on le lance à part, sans base ni image.
async function duCode(chemin, corps) {
  const script = `import { createApp } from './src/app.js';
const rien = () => {};
const log = { debug: rien, info: rien, warn: rien, error: rien, fatal: rien };
const { server } = createApp({ config: { service: 'reservations', version: '0', commit: '0', holdDays: 7, faultToken: '', shutdownDelayMs: 0 }, log, db: { check: async () => ({ ok: false, reason: '' }), query: async (texte, [carte, titre, site]) => ({ rows: [{ id: 1, numero_carte: carte, titre, site_id: site }] }), close: rien } });
server.listen(0, '127.0.0.1', async () => {
  const corps = process.argv[2];
  const r = await fetch('http://127.0.0.1:' + server.address().port + process.argv[1], corps ? { method: 'POST', body: corps } : {});
  console.log(JSON.stringify({ status: r.status, json: await r.json() }));
  process.exit(0);
});`;
  const r = await run('node', ['--input-type=module', '-e', script, chemin, ...(corps ? [JSON.stringify(corps)] : [])], { cwd: `${ROOT}app`, timeout: 10000 });
  const manque = /Cannot find (?:package|module) '([^'./][^']*)'/.exec(r.stderr)?.[1];
  assert(!manque, `Attendu : le code de app/ démarre. Constaté : il manque le paquet « ${manque} ». Lance npm ci dans app/.`);
  assert(r.code === 0, `Attendu : le code de app/ démarre. Constaté : ${r.stderr.split('\n').find((l) => /Error/.test(l)) ?? 'une erreur'}. Relis ta dernière modification : git diff.`);
  return JSON.parse(r.stdout);
}
export const phraseDuCode = async () => (await duCode('/')).json.description;
export const sitesDuCode = async () => (await duCode('/api/sites')).json;
// Une réservation avec ce numéro de carte : { status, json }.
export const reserverAvecLeCode = (carte) => duCode('/api/reservations', { numero_carte: carte, titre: 'Essai du check', site_id: 1 });
