import { assert } from '@othila-academy/lab';
import { distant } from '../../shared/distant.mjs';
import { derniereSurPrincipale, executions, exigerVert, journal, testsDansLeJournal } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Le faire échouer exprès';
export const explain = 'Pourquoi casser un test exprès ? Que saurais-tu de moins sans ça ?';
export const instructions = `Un pipeline toujours vert ne prouve rien. Sur ta branche pipeline, casse un test : change une valeur attendue dans
app/test/app.test.js, commite, pousse. Regarde ce que devient ta pull request, et lis le journal de l'échec.
Répare ensuite le test dans un nouveau commit et pousse. Quand tout est vert, fusionne la pull request, puis mets my-project à
jour sur ton poste.

À expliquer (npx lab submit) : pourquoi casser un test exprès ? Que saurais-tu de moins sans ça ?`;

export const prediction = {
  promptId: 'cicd-pipeline-casser-pr',
  question: 'Le pipeline passe au rouge sur ta pull request. GitHub t’empêche-t-il de la fusionner ?',
  choices: ['oui', 'non'],
  expected: 'non'
};

export const checks = avecIndice('pipeline-ci', 'casser', [
  distant({
    id: 'rouge-expres',
    label: 'une exécution a échoué à cause d’un test',
    run: async () => {
      const echecs = (await executions()).filter((e) => e.conclusion === 'failure').slice(0, 6);
      assert(echecs.length > 0, 'Attendu : une exécution en échec. Constaté : elles sont toutes vertes. As-tu poussé le test cassé ? Si oui, ton pipeline lance-t-il vraiment les tests ?');
      for (const execution of echecs) if (testsDansLeJournal(await journal(execution))?.echecs > 0) return;
      throw new Error("Attendu : un échec causé par un test. Constaté : tes exécutions rouges se sont arrêtées avant les tests. Que dit leur journal ?");
    }
  }),
  distant({
    id: 'fusionne-et-vert',
    label: 'le pipeline est dans my-project, et il est vert',
    run: async () => {
      const execution = exigerVert(await derniereSurPrincipale(), 'my-project, après la fusion');
      const tests = testsDansLeJournal(await journal(execution));
      assert(tests?.passes >= 21, `Attendu : les 21 tests tournent toujours. Constaté : ${tests?.passes ?? 0}. Le test cassé a-t-il été réparé, ou retiré ?`);
    }
  })
]);

export const hints = [
  'Quelle valeur, dans app/test/app.test.js, suffit-il de changer pour qu’un test ait tort ?',
  'Remplace un code HTTP attendu par un autre, commite, pousse. Pour réparer : git revert HEAD crée le commit inverse.',
  'Dans app/test/app.test.js, un assert.equal(res.status, 200) devient 201 ; git commit -am "Casse un test, exprès" ; git push. Puis git revert --no-edit HEAD ; git push. Quand c’est vert, fusionne sur GitHub ; git switch my-project ; git pull.'
];

export const points = 75;
