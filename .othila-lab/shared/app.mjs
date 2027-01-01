// L'application vue d'un check : on l'interroge depuis son propre conteneur, par le port où elle écoute. Ça marche à
// toutes les étapes, réseau commun ou pas, depuis le devcontainer comme depuis le poste.
import { assert } from '@othila-academy/lab';
import { attendre } from './attendre.mjs';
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

// L'application est prête : elle répond, et sa base aussi. On lui laisse quelques secondes après un démarrage.
export async function requireReady() {
  await requireContainer(APP);
  return attendre(async () => (await ask('/ready')).status === 200, {
    delai: 8, pas: 1, attendu: "une application prête (/ready)",
    constat: async () => {
      const r = await ask('/ready');
      return r.json?.reason ? `« ${r.json.reason} ». Les deux conteneurs sont-ils sur le même réseau, avec les bons réglages ?` : `aucune réponse (${r.error ?? r.status})`;
    }
  });
}

// La phrase d'accueil que rend le code de app/, tel qu'il est sur le disque : on le lance à part, sans base ni image.
export async function phraseDuCode() {
  const script = `import { createApp } from './src/app.js';
const rien = () => {};
const log = { debug: rien, info: rien, warn: rien, error: rien, fatal: rien };
const { server } = createApp({ config: { service: 'reservations', version: '0', commit: '0', holdDays: 7, faultToken: '', shutdownDelayMs: 0 }, log, db: { check: async () => ({ ok: false, reason: '' }), query: rien, close: rien } });
server.listen(0, '127.0.0.1', async () => {
  const r = await fetch('http://127.0.0.1:' + server.address().port + '/');
  console.log(JSON.stringify(await r.json()));
  process.exit(0);
});`;
  const r = await run('node', ['--input-type=module', '-e', script], { cwd: `${ROOT}app`, timeout: 10000 });
  assert(r.code === 0, `Attendu : le code de app/ démarre. Constaté : ${r.stderr.split('\n').find((l) => /Error/.test(l)) ?? 'une erreur'}. Relis ta dernière modification.`);
  return JSON.parse(r.stdout).description;
}
