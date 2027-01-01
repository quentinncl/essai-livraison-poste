import { assert } from '@othila-academy/lab';
import { commitDuCollegue, SUJETS } from '../../shared/depot.mjs';
import { distant, ghApiOuRien, requireFork } from '../../shared/distant.mjs';
import { derniereSurPrincipale, executions, exigerVert, journaux, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run } from '../../shared/run.mjs';

export const title = 'Mesurer, puis accélérer';
export const explain = 'Quel est le taux de réussite de ton pipeline, sa durée, son étape la plus lente, et qu’as-tu changé ?';
export const instructions = `Camille a ajouté des tests utiles : le parcours d'un habitant, dans chaque médiathèque.
  usine collegue parcours
  git pull
Depuis, chacun attend son pipeline plus longtemps, et commence à fusionner sans attendre.

1. Quand les tests sont verts, mesure ce pipeline, et garde les chiffres dans ton projet :
     usine mesurer > MESURES.md
   Trouve l'étape la plus lente, puis ce qui lui prend ce temps. Ne change rien avant de le savoir.
2. Rends-la plus rapide, sur une branche, sans retirer une seule vérification : les mêmes tests, l'analyse et le scan.
   Ajoute MESURES.md à ton commit, et fusionne.
3. Mesure de nouveau, et compare.

À expliquer (npx lab submit) : quel est le taux de réussite de ton pipeline, sa durée, son étape la plus lente, et qu'as-tu changé ?`;

export const prediction = {
  promptId: 'cicd-securite-mesurer-lente',
  question: 'Avant de mesurer : quelle est l’étape la plus lente de ton pipeline ?',
  choices: ['installer les bibliothèques', 'les tests', 'construire l’image', 'mettre en production'],
  expected: 'les tests'
};

const nomsDesTests = (texte) => [...texte.matchAll(/✔ (.+?) \([\d.]+ms\)/g)].map((m) => m[1]);

// Les vérifications d'une exécution : les tests passés, l'analyse, le scan, et le temps entre le premier et le dernier.
async function verifications(execution) {
  const jobs = (await journaux(execution)).filter(({ texte }) => nomsDesTests(texte).length || /Run npm (run lint|audit)/.test(texte));
  const texte = jobs.map((j) => j.texte).join('\n');
  const bornes = jobs.map(({ job }) => [new Date(job.started_at).getTime(), new Date(job.completed_at).getTime()]);
  return {
    tests: new Set(nomsDesTests(texte)),
    analyse: /Run npm run lint/.test(texte),
    scan: /Run npm audit/.test(texte),
    secondes: Math.round((Math.max(...bornes.map((b) => b[1])) - Math.min(...bornes.map((b) => b[0]))) / 1000)
  };
}

// Une exécution dont les vérifications sont passées : verte, ou arrêtée à la porte de la production, où elle attend l'accord.
const exigerVerifiee = (execution, quoi) => (execution?.status === 'waiting' ? execution : exigerVert(execution, quoi));

async function avantApres() {
  await teteDePrincipale();
  const camille = await commitDuCollegue('FETCH_HEAD', SUJETS.parcours);
  assert(camille, 'Attendu : les tests de Camille dans my-project. Constaté : absents. Lance usine collegue parcours.');
  const avant = exigerVerifiee((await executions({ head_sha: camille, event: 'push' }))[0], 'les tests de Camille');
  const apres = exigerVerifiee(await derniereSurPrincipale(), 'my-project');
  assert(apres.head_sha !== camille, "Attendu : ton changement fusionné après celui de Camille. Constaté : rien de nouveau dans my-project.");
  return { avant: await verifications(avant), apres: await verifications(apres) };
}

export const checks = avecIndice('securite', 'mesurer', [
  {
    id: 'parcours-gardes',
    label: 'les six parcours de Camille passent toujours',
    run: async () => {
      const r = await run('node', ['--test', '--test-reporter=tap', 'test/**/*.test.js'], { cwd: `${ROOT}app`, timeout: 90000 });
      const parcours = new Set([...r.stdout.matchAll(/^\s*ok \d+ - (un habitant réserve un livre .+)$/gm)].map((m) => m[1]));
      assert(parcours.size >= 6, `Attendu : un parcours réussi dans chacune des six médiathèques. Constaté : ${parcours.size}.`);
    }
  },
  distant({
    id: 'rien-retire',
    label: 'le pipeline fait encore toutes ses vérifications : chaque test, l’analyse et le scan',
    run: async () => {
      const { avant, apres } = await avantApres();
      const perdus = [...avant.tests].filter((t) => !apres.tests.has(t));
      assert(perdus.length === 0, `Attendu : les ${avant.tests.size} tests d'avant. Constaté : ${perdus.length} ne tourne(nt) plus, dont « ${perdus[0]} ». Plus rapide, mais pour vérifier quoi ?`);
      assert(!avant.analyse || apres.analyse, 'Attendu : npm run lint tourne encore. Constaté : il a disparu.');
      assert(!avant.scan || apres.scan, 'Attendu : npm audit tourne encore. Constaté : il a disparu.');
    }
  }),
  distant({
    id: 'plus-rapide',
    label: 'les vérifications prennent nettement moins de temps qu’avant ton changement',
    run: async () => {
      const { avant, apres } = await avantApres();
      assert(apres.secondes <= avant.secondes - 15, `Attendu : au moins 15 secondes de gagnées. Constaté : ${avant.secondes} s avant, ${apres.secondes} s après. As-tu travaillé sur l'étape la plus lente ? usine mesurer`);
    }
  }),
  distant({
    id: 'mesures-gardees',
    label: 'tes chiffres sont dans my-project : MESURES.md',
    run: async () => {
      const fichier = await ghApiOuRien(`/repos/${await requireFork()}/contents/MESURES.md?ref=my-project`);
      assert(fichier?.size > 0, `Attendu : MESURES.md dans my-project. Constaté : ${fichier ? 'vide' : 'absent'}. Sans point de départ, comment dire que c'est mieux ?`);
    }
  })
]);

export const hints = [
  'Dans le tableau de usine mesurer, quelle ligne dépasse toutes les autres ? Et que fait-elle pendant tout ce temps : elle travaille, ou elle attend ?',
  'Ouvre app/test/parcours.test.js. Les six tests passent l’un après l’autre, et chacun attend sans rien vérifier. Deux pistes : ne plus attendre, ou les faire passer en même temps.',
  "Le plus simple : la ligne await pause(6000) ne vérifie rien, retire-la (et la fonction pause). Autre façon, sans toucher aux attentes : entoure la boucle de describe('parcours', { concurrency: true }, () => { … }), avec describe importé de node:test. Garde les six tests."
];

export const points = 100;
