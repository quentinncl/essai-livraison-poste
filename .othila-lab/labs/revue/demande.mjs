import { assert } from '@othila-academy/lab';
import { BRANCHE, COLLEGUE, PRINCIPALE, pullRequest } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Ouvrir une pull request';
export const explain = "Qu'est-ce qui sera intégré à la branche principale, et que manque-t-il à ta branche par rapport à elle ?";
export const instructions = `Ouvre une pull request de ${BRANCHE} vers ${PRINCIPALE}, sur ton propre dépôt. Relis l'onglet « Files changed », et dis dans la
description ce qu'elle apporte. Ne la fusionne pas.
Ensuite, Camille travaille aussi. Lance :
  usine collegue       pousse le travail de Camille dans ${PRINCIPALE}, sur GitHub
Recharge ta pull request et regarde ce qui a changé.

À expliquer (npx lab submit) : qu'est-ce qui sera intégré à la branche principale, et que manque-t-il à ta branche par rapport à elle ?`;

export const prediction = {
  promptId: 'cicd-revue-demande-integre',
  question: `Ta pull request est ouverte. Ton changement est-il déjà dans ${PRINCIPALE} ?`,
  choices: ['oui', 'non'],
  expected: 'non'
};

const requirePr = async () => {
  const pr = await pullRequest();
  assert(pr, `Attendu : une pull request de ${BRANCHE} vers ${PRINCIPALE}, sur ton dépôt. Constaté : aucune. Vers quel dépôt l'as-tu ouverte ?`);
  return pr;
};

export const checks = avecIndice('revue', 'demande', [
  distant({
    id: 'pr-ouverte',
    label: `une pull request de ${BRANCHE} vers ${PRINCIPALE} existe sur ton dépôt`,
    run: async () => { await requirePr(); }
  }),
  distant({
    id: 'pr-decrite',
    label: 'sa description dit ce qu’elle apporte',
    run: async () => {
      const pr = await requirePr();
      assert((pr.body ?? '').trim().length >= 10, 'Attendu : une description. Constaté : vide. Que doit savoir la personne qui relit ?');
    }
  }),
  distant({
    id: 'camille-a-pousse',
    label: `le travail de Camille est arrivé dans ${PRINCIPALE}`,
    run: async () => {
      const commits = await ghApi(`/repos/${await requireFork()}/commits?sha=${PRINCIPALE}&per_page=50`);
      assert(commits.some((c) => c.commit.author.email === COLLEGUE), `Attendu : un commit de Camille dans ${PRINCIPALE}. Constaté : aucun. Lance usine collegue, une fois ta pull request ouverte.`);
    }
  })
]);

export const hints = [
  'Une pull request a un départ et une arrivée : lesquels ici ?',
  "Attention au dépôt d'arrivée : depuis un fork, GitHub propose celui du cours. Il te faut le tien.",
  `gh repo set-default, en choisissant ton dépôt ; gh pr create --base ${PRINCIPALE} --head ${BRANCHE} --title "…" --body "…" ; puis usine collegue.`
];

export const points = 75;
