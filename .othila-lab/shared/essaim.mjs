// L'orchestrateur vu d'un check : le service guichet, ses exemplaires en marche, et ceux qu'il a dû remplacer.
import { assert } from '@othila-academy/lab';
import { dockerExec, requireDocker } from './docker.mjs';
import { run } from './run.mjs';

export const SERVICE = 'valmorin_guichet';
export const DEPLOYER = 'docker stack deploy --detach=true --resolve-image never -c environnements/essaim.yml valmorin';

const lignes = (r) => r.stdout.trim().split('\n').filter(Boolean);

// Ce qui a été demandé et ce qui existe : { demandes, exemplaires: [{ id, nom, image }] }.
export async function guichet() {
  await requireDocker();
  const service = await run('docker', ['service', 'inspect', SERVICE]);
  assert(!/swarm/i.test(service.stderr), "Attendu : l'orchestrateur allumé. Constaté : éteint. Lance usine essaim.");
  assert(service.code === 0, `Attendu : un service ${SERVICE}. Constaté : aucun. As-tu lancé la commande docker stack deploy de la consigne ?`);
  const demandes = JSON.parse(service.stdout)[0].Spec.Mode.Replicated?.Replicas ?? 0;
  const ps = await run('docker', ['ps', '--filter', `label=com.docker.swarm.service.name=${SERVICE}`, '--format', '{{.ID}} {{.Names}} {{.Image}}']);
  return { demandes, exemplaires: lignes(ps).map((l) => l.split(' ')).map(([id, nom, image]) => ({ id, nom, image })) };
}

// Chaque exemplaire, interrogé chez lui : combien sont prêts, et pourquoi un autre ne l'est pas.
export async function prets(exemplaires) {
  const demande = `fetch('http://127.0.0.1:8080/ready', { signal: AbortSignal.timeout(4000) }).then(async (r) => console.log(await r.text()), () => console.log('{}'))`;
  const reponses = await Promise.all(exemplaires.map(async ({ id }) => JSON.parse((await dockerExec(id, ['node', '-e', demande])).stdout.trim() || '{}')));
  return { nombre: reponses.filter((r) => r.status === 'ready').length, raison: reponses.find((r) => r.reason)?.reason ?? null };
}

// Les exemplaires qui ont disparu sans qu'on l'ait demandé. Un changement de réglage ou de nombre, lui, finit en « Shutdown ».
export async function perdus() {
  const r = await run('docker', ['service', 'ps', SERVICE, '--filter', 'desired-state=shutdown', '--format', '{{.CurrentState}}']);
  return lignes(r).filter((etat) => /^(Failed|Complete)/.test(etat)).length;
}
