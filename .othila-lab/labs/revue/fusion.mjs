import { assert } from '@othila-academy/lab';
import { commitDuCollegue, git, PRINCIPALE, pullRequest } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run } from '../../shared/run.mjs';

export const title = 'Vérifier, puis fusionner';
export const explain = "La page s'affichait. Qu'est-ce qui était cassé, et à quelle étape du cycle s'en serait-on aperçu sans les tests ?";
export const instructions = `Avant de fusionner, regarde l'application : tout s'affiche, les deux changements sont là.
Lance maintenant ses tests :
  cd app && npm test
Lis celui qui échoue, trouve la cause dans ce que Camille a poussé, et répare-la, sans toucher aux tests. Commite, pousse,
fusionne la pull request sur GitHub, puis mets ta branche principale à jour sur ton poste.

À expliquer (npx lab submit) : la page s'affichait. Qu'est-ce qui était cassé, et à quelle étape du cycle s'en serait-on aperçu sans les tests ?`;

export const prediction = {
  promptId: 'cicd-revue-fusion-tests',
  question: "La page s'affiche et les deux changements sont là. Les tests vont-ils passer ?",
  choices: ['oui', 'non'],
  expected: 'non'
};

export const checks = avecIndice('revue', 'fusion', [
  {
    id: 'tests-verts',
    label: 'tous les tests passent, avec le travail de Camille, et aucun test n’a été modifié',
    run: async () => {
      assert(await commitDuCollegue(), `Attendu : le travail de Camille dans ta branche. Constaté : absent. C'est l'étape conflit.`);
      assert((await git('diff', '--quiet', 'base', '--', 'app/test')).ok, "Attendu : les tests d'origine. Constaté : app/test a changé. git checkout base -- app/test les remet.");
      const r = await run('node', ['--test', '--test-reporter=tap', 'test/**/*.test.js'], { cwd: `${ROOT}app`, timeout: 60000 });
      const sortie = `${r.stdout}\n${r.stderr}`;
      const manque = /Cannot find package '([^']+)'/.exec(sortie)?.[1];
      assert(!manque, `Attendu : tous les tests passent. Constaté : il manque le paquet « ${manque} ». Lance npm ci dans app/.`);
      const rates = Number(/^# fail (\d+)/m.exec(sortie)?.[1] ?? (r.code === 0 ? 0 : 1));
      const attendu = /^\s*expected: '?([^'\n]+)'?/m.exec(sortie)?.[1];
      const obtenu = /^\s*actual: '?([^'\n]+)'?/m.exec(sortie)?.[1];
      assert(rates === 0 && r.code === 0, `Attendu : tous les tests passent. Constaté : ${rates} échec(s)${attendu ? `, attendu ${attendu}, obtenu ${obtenu}` : ''}. Quelle fonction calcule cette valeur ?`);
    }
  },
  distant({
    id: 'pr-fusionnee',
    label: `ta pull request est fusionnée dans ${PRINCIPALE}`,
    run: async () => {
      const pr = await pullRequest();
      assert(pr, 'Attendu : une pull request fusionnée. Constaté : aucune pull request. C’est l’étape demande.');
      assert(pr.merged_at, `Attendu : pull request fusionnée. Constaté : la numéro ${pr.number} est encore ouverte.`);
    }
  }),
  distant({
    id: 'poste-a-jour',
    label: `${PRINCIPALE} est identique sur ton poste et sur GitHub`,
    run: async () => {
      const distante = (await ghApi(`/repos/${await requireFork()}/branches/${PRINCIPALE}`)).commit.sha;
      const locale = (await git('rev-parse', '--verify', '-q', PRINCIPALE)).out;
      if (locale === distante) return;
      const ici = (await git('merge-base', '--is-ancestor', distante, PRINCIPALE)).ok;
      throw new Error(`Attendu : les deux au même commit. Constaté : ${ici ? "ton poste a des commits que GitHub n'a pas" : 'ton poste est en retard sur GitHub'}. Dans quelle branche es-tu, et que dit git status ?`);
    }
  })
]);

export const hints = [
  "Quelle date le test attendait-il, et laquelle a-t-il obtenue ? Qu'est-ce que ça change pour un habitant ?",
  "Compare avec l'état d'avant : git show sur le commit de Camille montre tout ce qu'il contient, pas seulement la ville.",
  'Dans app/src/app.js, la fonction addDays retire un jour de trop : enlève le « - 1 ». Relance npm test, commite, pousse, fusionne sur GitHub, puis git switch my-project et git pull.'
];

export const points = 125;
