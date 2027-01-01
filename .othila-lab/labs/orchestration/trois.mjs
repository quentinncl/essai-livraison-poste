import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { assert } from '@othila-academy/lab';
import { poste } from '../../shared/distant.mjs';
import { DEPLOYER, guichet, prets } from '../../shared/essaim.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run, tail } from '../../shared/run.mjs';

const FICHIER = 'environnements/essaim.yml';

export const title = 'Demander trois exemplaires';
export const explain = "Qu'as-tu demandé à l'orchestrateur, et qu'a-t-il décidé lui-même ?";
export const instructions = `1. Allume l'orchestrateur, et donne-lui accès à la base de production :
     usine essaim
2. Copie .othila-lab/labs/orchestration/essaim.yml dans environnements/, et complète l'image : usine essaim te dit laquelle.
   Ce fichier dit ce que tu veux, pas comment l'obtenir. Confie-le à l'orchestrateur :
     ${DEPLOYER}
     docker service ps valmorin_guichet
3. Passe à trois exemplaires : change le fichier, puis relance les deux mêmes commandes. Lis bien l'âge de chacun.
4. Fais réserver des habitants quelques secondes, puis regarde qui les a servis :
     usine habitants                          (Ctrl-C pour arrêter)
     docker service logs --since 30s valmorin_guichet
   Commite environnements/essaim.yml.

À expliquer (npx lab submit) : qu'as-tu demandé à l'orchestrateur, et qu'a-t-il décidé lui-même ?`;

export const prediction = {
  promptId: 'cicd-orchestration-trois-premier',
  question: "Un exemplaire tourne. Tu en demandes trois. Que devient celui qui tournait déjà ?",
  choices: ['il reste, et deux autres arrivent', 'il est arrêté, et trois neufs arrivent'],
  expected: 'il reste, et deux autres arrivent'
};

// Ce que Docker comprend du fichier. Les réglages secrets ne sont pas dans Git : on lui en donne de vides, à part.
async function demandes() {
  assert(existsSync(`${ROOT}${FICHIER}`), `Attendu : ${FICHIER}. Constaté : absent. Copie celui du lab.`);
  const dir = mkdtempSync(path.join(tmpdir(), 'essaim-'));
  try {
    copyFileSync(`${ROOT}${FICHIER}`, path.join(dir, 'essaim.yml'));
    for (const f of ['production.env', 'production.secret.env']) writeFileSync(path.join(dir, f), '');
    const r = await run('docker', ['stack', 'config', '-c', path.join(dir, 'essaim.yml')]);
    assert(r.code === 0, `Attendu : un fichier que Docker sait lire. Constaté : ${tail(r.stderr, 1)}`);
    return Number(/^\s*replicas: (\d+)/m.exec(r.stdout)?.[1] ?? 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const checks = avecIndice('orchestration', 'trois', [
  {
    id: 'trois-demandes',
    label: `${FICHIER} demande trois exemplaires`,
    run: async () => {
      const n = await demandes();
      assert(n === 3, `Attendu : trois exemplaires demandés. Constaté : ${n}.`);
    }
  },
  poste({
    id: 'trois-prets',
    label: 'trois exemplaires tournent, et chacun est prêt',
    run: async () => {
      const { demandes: voulus, exemplaires } = await guichet();
      assert(voulus === 3, `Attendu : trois exemplaires demandés à l'orchestrateur. Constaté : ${voulus}. Changer le fichier ne suffit pas : qui le lui a relu ?`);
      const { nombre, raison } = await prets(exemplaires);
      assert(nombre === 3, `Attendu : trois exemplaires prêts. Constaté : ${nombre}${raison ? `, l'un d'eux répond « ${raison} »` : ''}. docker service ps --no-trunc valmorin_guichet`);
    }
  })
]);

export const hints = [
  'Quelle ligne du fichier parle du nombre ? Et que dit docker service ps sur chaque exemplaire ?',
  "L'orchestrateur ne surveille pas ton fichier : il agit quand tu le lui redonnes, avec la même commande.",
  `image: ghcr.io/<toi>/<ton dépôt>:production, tel que l'affiche usine essaim ; replicas: 3 ; puis ${DEPLOYER}. S'il manque production.secret.env, relance usine suivre : elle le crée.`
];

export const points = 100;
