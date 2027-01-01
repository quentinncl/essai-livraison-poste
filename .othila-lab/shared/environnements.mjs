// Les deux environnements du poste, mis en service par « usine suivre » : leurs conteneurs, et l'image que chacun lance.
import { existsSync, readFileSync } from 'node:fs';
import { assert } from '@othila-academy/lab';
import { dockerExec, inspect, requireDocker } from './docker.mjs';
import { ROOT, run } from './run.mjs';

const READY = `fetch('http://127.0.0.1:8080' + process.argv[1], { signal: AbortSignal.timeout(4000) })
  .then(async (r) => console.log(JSON.stringify({ status: r.status, json: await r.json() })), (e) => console.log(JSON.stringify({ error: e.cause?.code ?? e.name })));`;

// Ce qui tourne dans un environnement : { condensat, commit, version, reglages }. Lève si rien n'y tourne, ou si
// l'application n'est pas prête ; le message renvoie à ce qu'en dit l'application, jamais à la réponse.
export async function enService(env) {
  await requireDocker();
  const nom = `valmorin-${env}`;
  const info = await inspect(nom);
  assert(info, `Attendu : une version en service dans l'environnement ${env} de ton poste. Constaté : aucun conteneur ${nom}. Ton pipeline a fini, mais qui lance l'application sur ton poste ?`);
  assert(info.State.Running, `Attendu : ${env} en service. Constaté : l'application s'est arrêtée au démarrage. Que dit usine suivre, ou la dernière ligne de docker logs ${nom} ?`);
  const demander = async (chemin) => JSON.parse((await dockerExec(nom, ['node', '-e', READY, chemin])).stdout.trim().split('\n').pop() || '{"error":"aucune réponse"}');
  const pret = await demander('/ready');
  assert(pret.status === 200, `Attendu : une version prête en ${env}. Constaté : ${pret.json?.reason ?? pret.error ?? `HTTP ${pret.status}`}. docker logs ${nom}.`);
  const { version, commit } = (await demander('/version')).json ?? {};
  return { condensat: info.Config.Image.split('@')[1] ?? null, commit, version, reglages: info.Config.Env ?? [] };
}

export const fichierDe = (env) => `environnements/${env}.env`;
export function reglagesDe(env) {
  const fichier = `${ROOT}${fichierDe(env)}`;
  assert(existsSync(fichier), `Attendu : ${fichierDe(env)}. Constaté : absent. usine suivre le crée à son premier lancement.`);
  return Object.fromEntries(readFileSync(fichier, 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
}

// Ce fichier, tel qu'il est sur la branche principale de GitHub, est-il celui du poste ?
export async function memeSurGitHub(fichier, branche) {
  await run('git', ['fetch', '-q', 'origin', branche], { timeout: 15000 });
  const r = await run('git', ['show', `FETCH_HEAD:${fichier}`]);
  return r.code === 0 && r.stdout === readFileSync(`${ROOT}${fichier}`, 'utf8');
}
