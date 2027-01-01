import { assert } from '@othila-academy/lab';
import { distant } from '../../shared/distant.mjs';
import { derniereSurMonCommit, exigerVert, journal, testsDansLeJournal, WORKFLOW } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Écrire le pipeline';
export const explain = "Ton pipeline est vert. Qu'a-t-il réellement vérifié, journal à l'appui ?";
export const instructions = `Pars de my-project à jour, et crée une branche pipeline. Écris .github/workflows/${WORKFLOW} en partant de rien :
  - il se déclenche à chaque pull request, et à chaque push sur my-project ;
  - sur une machine ubuntu-24.04, il récupère le code (actions/checkout@v7) et installe Node.js 24.22.3 (actions/setup-node@v7) ;
  - dans app/, il installe les dépendances, lance l'analyse statique, puis les tests. app/README.md donne les trois commandes.
Pousse ta branche, ouvre une pull request vers my-project, et suis l'exécution dans l'onglet Actions (ou gh run watch).
Ouvre son journal : cherche la ligne qui compte les tests. Ne fusionne pas encore.

À expliquer (npx lab submit) : ton pipeline est vert. Qu'a-t-il réellement vérifié, journal à l'appui ?`;

export const prediction = {
  promptId: 'cicd-pipeline-ecrire-machine',
  question: "Le pipeline tourne sur une machine neuve. Qu'y a-t-il dessus au départ ?",
  choices: ['mon projet et ses dépendances', 'mon projet seulement', 'ni mon projet, ni ses dépendances'],
  expected: 'ni mon projet, ni ses dépendances'
};

export const checks = avecIndice('pipeline-ci', 'ecrire', [
  distant({
    id: 'pipeline-vert',
    label: 'sur ton dernier commit, le pipeline ci.yml s’est lancé et il est vert',
    run: async () => {
      const { sha, execution } = await derniereSurMonCommit();
      exigerVert(execution, `ton dernier commit (${sha.slice(0, 7)})`);
    }
  }),
  distant({
    id: 'tests-dans-le-journal',
    label: "son journal montre que les tests de l'application ont tourné",
    run: async () => {
      const { execution } = await derniereSurMonCommit();
      assert(execution?.status === 'completed', "Attendu : une exécution terminée sur ton dernier commit. Constaté : aucune, ou encore en cours.");
      const tests = testsDansLeJournal(await journal(execution));
      assert(tests, "Attendu : le décompte des tests dans le journal. Constaté : aucun test n'a tourné. Quelle étape de ton pipeline devait les lancer, et dans quel dossier ?");
      assert(tests.passes >= 21, `Attendu : les 21 tests de l'application. Constaté : ${tests.passes}. Lesquels manquent ?`);
    }
  })
]);

export const hints = [
  "Hier, quelles commandes as-tu tapées, et dans quel dossier, pour lancer les tests ? La machine du pipeline part de rien : que faut-il lui dire avant ?",
  'Trois clés au premier niveau : name, on, jobs. Sous on: pull_request, et push avec branches: [my-project]. Dans le job : runs-on, puis steps. Une action s’écrit « - uses: », une commande « - run: ». Pour travailler dans app/, le job accepte defaults: run: working-directory: app.',
  'on: { push: { branches: [my-project] }, pull_request: {} } ; jobs: verifier: runs-on: ubuntu-24.04 ; defaults: { run: { working-directory: app } } ; steps : uses: actions/checkout@v7 ; uses: actions/setup-node@v7 avec with: node-version: 24.22.3 ; run: npm ci ; run: npm run lint ; run: npm test.'
];

export const points = 125;
