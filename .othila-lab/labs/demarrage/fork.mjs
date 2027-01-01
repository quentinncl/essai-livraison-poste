import { assert } from '@othila-academy/lab';
import { COURSE, distant, ghApi, ghApiOuRien, poste, remote, repoOf, requireFork } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { run } from '../../shared/run.mjs';

export const title = 'Forker le dépôt du cours';
export const explain = 'Pourquoi le dépôt du cours devient-il « upstream », et à quoi servira-t-il pendant les trois jours ?';
export const instructions = `Ton projet vit dans ton propre dépôt GitHub : un fork du cours. Dans cet ordre :
  gh repo fork --remote                 crée ton fork : il devient origin, le cours devient upstream
  gh repo set-default                   choisis TON dépôt : tes pull requests iront chez toi, pas dans le cours
  npx lab join                          rejoins la session
  npx lab init                          crée my-project, ta branche principale, depuis le départ du cours
  git push -u origin my-project
  gh repo edit --default-branch my-project    sur GitHub aussi, c'est ta branche principale
Vérifie : git remote -v. Si lab init dit « tag base introuvable » : git fetch upstream --tags, puis recommence.

Ensuite, garde la page de suivi ouverte à côté de ton éditeur (npx lab page) : elle rappelle les commandes.

À expliquer (npx lab submit) : pourquoi le dépôt du cours devient-il upstream, et à quoi servira-t-il pendant les trois jours ?`;

export const prediction = {
  promptId: 'cicd-demarrage-fork-origin',
  question: 'Après gh repo fork --remote, vers quel dépôt pointe origin ?',
  choices: ['le dépôt du cours', 'ton fork'],
  expected: 'ton fork'
};

export const checks = avecIndice('demarrage', 'fork', [
  poste({
    id: 'remotes',
    label: 'origin est ton fork, upstream est le dépôt du cours',
    run: async () => {
      await requireFork();
      const up = await remote('upstream');
      assert(repoOf(up) === COURSE, `Attendu : upstream = ${COURSE}. Constaté : ${up ?? 'aucun upstream'}. git remote -v pour voir.`);
    }
  }),
  poste({
    id: 'depot-par-defaut',
    label: 'gh travaille sur ton fork par défaut',
    run: async () => {
      const repo = await requireFork();
      const { stdout } = await run('gh', ['repo', 'set-default', '--view'], { timeout: 15000 });
      const actuel = stdout.trim().toLowerCase();
      assert(actuel === repo, `Attendu : ${repo}. Constaté : ${actuel || 'aucun choix'}. Lance gh repo set-default et choisis ton dépôt.`);
    }
  }),
  distant({
    id: 'my-project-pousse',
    label: 'ta branche my-project est poussée sur ton fork',
    run: async () => {
      const repo = await requireFork();
      assert(await ghApiOuRien(`/repos/${repo}/branches/my-project`), `Attendu : my-project sur ${repo}. Constaté : absente. git push -u origin my-project.`);
    }
  }),
  distant({
    id: 'branche-par-defaut',
    label: 'my-project est la branche par défaut de ton dépôt sur GitHub',
    run: async () => {
      const { default_branch: actuelle } = await ghApi(`/repos/${await requireFork()}`);
      assert(actuelle === 'my-project', `Attendu : my-project. Constaté : ${actuelle}, la branche du cours. Lance gh repo edit --default-branch my-project, une fois my-project poussée.`);
    }
  })
]);

export const hints = [
  'git remote -v : combien de dépôts distants vois-tu, et lequel t’appartient ?',
  'gh repo fork --remote fait le fork et règle les deux dépôts distants. gh repo set-default dit à gh lequel est le tien.',
  'gh repo fork --remote ; gh repo set-default, en choisissant ton compte ; npx lab join ; npx lab init ; git push -u origin my-project ; gh repo edit --default-branch my-project.'
];

export const points = 10;
