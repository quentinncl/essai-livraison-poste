import { assert } from '@othila-academy/lab';
import { COLLEGUE, commitDuCollegue, git, PRINCIPALE, SUJETS } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { enService } from '../../shared/environnements.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Refaire le trajet seul';
export const explain = "Sur la plateforme de décembre, qu'est-ce qui revient à Terraform, à Ansible, et au pipeline que tu viens d'écrire ?";
export const instructions = `Choisis un changement de l'application, petit et visible. Mène-le jusqu'en production, sans la fiche : c'est à toi de retrouver
les étapes, dans l'ordre.

À expliquer (npx lab submit) : sur la plateforme de décembre, qu'est-ce qui revient à Terraform, à Ansible, et au pipeline que tu viens d'écrire ?`;

export const prediction = {
  promptId: 'cicd-deploiement-seul-gestes',
  question: 'Entre ta fusion et la production, combien de gestes te reste-t-il à faire ?',
  choices: ['aucun', 'un', 'deux ou plus'],
  expected: 'un'
};

export const checks = avecIndice('deploiement', 'seul', [
  distant({
    id: 'mon-changement-en-production',
    label: "un changement à toi, fait après celui de Camille, est en production, et c'est le dernier de my-project",
    run: async () => {
      const sha = (await ghApi(`/repos/${await requireFork()}/branches/${PRINCIPALE}`)).commit.sha;
      const camille = await commitDuCollegue('HEAD', SUJETS.duree);
      assert(camille, "Attendu : le travail de Camille dans ta branche. Constaté : absent. C'est l'étape reglage.");
      await git('fetch', '-q', 'origin', PRINCIPALE);
      const { out } = await git('log', '--no-merges', '--format=%ae', `${camille}..${sha}`, '--', 'app/src');
      assert(out.split('\n').some((e) => e && e !== COLLEGUE), "Attendu : un changement de app/src à toi, après celui de Camille. Constaté : aucun dans my-project. L'as-tu fusionné ?");
      const { commit } = await enService('production');
      assert(commit === sha, `Attendu : le commit ${sha.slice(0, 7)} en production. Constaté : ${commit?.slice(0, 7)}. Où en est cette version dans l'onglet Actions ?`);
    }
  })
]);

export const hints = [
  'Écris d’abord les étapes sur un papier, du fichier modifié jusqu’à l’habitant. Laquelle te manque ?',
  'Une branche, un commit, une pull request verte, la fusion, un coup d’œil en test, puis un accord.',
  'git switch my-project ; git pull ; git switch -c mon-changement ; modifie une phrase de app/src/app.js ; commit, push, gh pr create ; fusionne ; regarde http://127.0.0.1:18081 ; onglet Actions, « Review deployments ».'
];

export const points = 75;
