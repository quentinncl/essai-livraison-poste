import { assert } from '@othila-academy/lab';
import { reserverAvecLeCode } from '../../shared/app.mjs';
import { commitDuCollegue, exigerTestsVerts, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { derniereSurPrincipale, exigerVert, journal, testsDansLeJournal } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Trouver la cause d’un échec';
export const explain = "Quelle ligne du journal t'a donné la cause, et pourquoi relancer n'aurait rien changé ?";
export const instructions = `Des habitants tapent leur numéro de carte en minuscules (val000123) et sont refusés. Camille a corrigé ça, et l'a poussé
directement dans my-project :
  usine collegue cartes
Le pipeline passe au rouge. Lis son journal avant de toucher à quoi que ce soit : quel test échoue, qu'attendait-il, qu'a-t-il
obtenu ? Répare ensuite le code, dans une branche, sans modifier ni retirer de test, et en gardant l'idée de Camille : une
carte en minuscules doit être acceptée. Fusionne quand ta pull request est verte, puis mets my-project à jour.

À expliquer (npx lab submit) : quelle ligne du journal t'a donné la cause, et pourquoi relancer n'aurait rien changé ?`;

export const prediction = {
  promptId: 'cicd-pipeline-enqueter-relancer',
  question: 'Tu relances le même pipeline, sans rien changer. Que se passe-t-il ?',
  choices: ['il finit par passer', 'le même test échoue', 'ça dépend des fois'],
  expected: 'le même test échoue'
};

const CARTES = SUJETS.cartes;
const requireCamille = async () => {
  const sha = await commitDuCollegue('HEAD', CARTES);
  assert(sha, 'Attendu : le travail de Camille sur les cartes dans ta branche. Constaté : absent. Lance usine collegue cartes, puis récupère my-project (git pull).');
  return sha;
};

export const checks = avecIndice('pipeline-ci', 'enqueter', [
  {
    id: 'cause-reparee',
    label: 'tous les tests passent avec le travail de Camille, et aucun n’a été modifié ni retiré',
    run: async () => { await exigerTestsVerts(await requireCamille()); }
  },
  {
    id: 'idee-gardee',
    label: 'une carte saisie en minuscules est acceptée, une carte fausse est refusée',
    run: async () => {
      await requireCamille();
      const minuscules = await reserverAvecLeCode('val000123');
      assert(minuscules.status === 201, `Attendu : la carte « val000123 » acceptée. Constaté : HTTP ${minuscules.status}, « ${minuscules.json?.error ?? ''} ». Que voulait faire Camille, et que fait vraiment sa ligne ?`);
      const fausse = await reserverAvecLeCode('val12');
      assert(fausse.status === 400, `Attendu : la carte « val12 » refusée. Constaté : HTTP ${fausse.status}. La vérification du numéro est-elle encore là ?`);
    }
  },
  distant({
    id: 'my-project-vert',
    label: 'le pipeline de my-project est revenu au vert, avec tous ses tests',
    run: async () => {
      const execution = exigerVert(await derniereSurPrincipale(), 'my-project');
      const tests = testsDansLeJournal(await journal(execution));
      assert(tests?.passes >= 21, `Attendu : les 21 tests tournent toujours. Constaté : ${tests?.passes ?? 0}. Un test a-t-il été retiré ?`);
    }
  })
]);

export const hints = [
  'Dans le journal, cherche la première ligne marquée d’une croix. Que compare-t-elle ?',
  'Le test attendait que la réservation soit traitée, et le code l’a refusée avec un 400. Qui renvoie ce 400 dans app/src/app.js ? Compare avec git show sur le commit de Camille.',
  'Camille met le numéro en minuscules (toLowerCase), mais la vérification juste après attend « VAL » en majuscules : plus aucune carte ne passe. Remplace toLowerCase par toUpperCase.'
];

export const points = 125;
