import { assert } from '@othila-academy/lab';
import { BRANCHE, commitsDeLaBranche, PRINCIPALE } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Ranger son travail en commits';
export const explain = "Pourquoi plusieurs commits plutôt qu'un seul ?";
export const instructions = `Crée une branche ${BRANCHE}. Commite ton travail du matin (Dockerfile, .dockerignore s'il existe, page d'accueil) en séparant
ce qui n'a pas le même but.
Puis une demande arrive : la médiathèque « Les Tilleuls » change de nom, elle devient « Les Grands Tilleuls ». Fais-le dans
app/src/app.js, dans un commit à part. Pousse ta branche sur GitHub.

À expliquer (npx lab submit) : pourquoi plusieurs commits plutôt qu'un seul ?`;

export const prediction = {
  promptId: 'cicd-revue-commits-combien',
  question: 'Tu fais trois commits, puis un seul git push. Combien de commits verra ton équipe sur GitHub ?',
  choices: ['un seul, qui réunit tout', 'trois', 'aucun'],
  expected: 'trois'
};

const NOM = 'Les Grands Tilleuls';

export const checks = avecIndice('revue', 'commits', [
  distant({
    id: 'branche-poussee',
    label: `la branche ${BRANCHE} est sur ton dépôt GitHub, et apporte quelque chose à ${PRINCIPALE}`,
    run: async () => {
      const commits = await commitsDeLaBranche();
      assert(commits.length > 0, `Attendu : des commits que ${PRINCIPALE} n'a pas. Constaté : aucun. Dans quelle branche as-tu commité ? git log --oneline ${PRINCIPALE}..${BRANCHE}`);
    }
  }),
  distant({
    id: 'commits-separes',
    label: 'au moins deux commits, et le changement de nom est seul dans le sien',
    run: async () => {
      const repo = await requireFork();
      const commits = await commitsDeLaBranche();
      assert(commits.length >= 2, `Attendu : au moins deux commits. Constaté : ${commits.length}. Tout ce que tu as rangé a-t-il le même but ?`);
      for (const { sha, commit } of commits) {
        const { files = [] } = await ghApi(`/repos/${repo}/commits/${sha}`);
        if (!files.some((f) => f.patch?.split('\n').some((l) => l.startsWith('+') && l.includes(NOM)))) continue;
        const titre = commit.message.split('\n')[0];
        const lignes = files.reduce((n, f) => n + f.additions, 0);
        assert(files.length === 1 && lignes === 1, `Attendu : le changement de nom dans un commit à lui. Constaté : « ${titre} » touche ${files.length} fichier(s) et ajoute ${lignes} lignes. Que montre git show --stat ${sha.slice(0, 7)} ?`);
        return;
      }
      throw new Error(`Attendu : un commit qui renomme la médiathèque en « ${NOM} ». Constaté : aucun sur GitHub. L'as-tu commité, puis poussé ?`);
    }
  })
]);

export const hints = [
  'Que montre git status ? Ces fichiers répondent-ils tous à la même demande ?',
  'git add choisit ce qui entre dans le prochain commit : tu peux ajouter un fichier, commiter, puis recommencer avec un autre.',
  'git switch -c tilleuls ; git add app/Dockerfile app/.dockerignore ; git commit -m "Ajoute l\'image de l\'application" ; git add app/src/app.js ; git commit -m "Change la phrase d\'accueil" ; renomme la médiathèque, git add, git commit ; puis git push -u origin tilleuls.'
];

export const points = 75;
