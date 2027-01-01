import { distant } from '../../shared/distant.mjs';
import { derniereSurPrincipale, exigerVert } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Lire un autre outil';
export const explain = "Qu'est-ce qui déclenche ce Jenkinsfile, à quoi sert chaque étape, et qu'est-ce qui en sort ?";
export const instructions = `Une autre équipe de l'agglomération, celle de la cantine scolaire, travaille avec Jenkins. Tu n'as jamais vu son pipeline :
  .othila-lab/labs/pipeline-ci/Jenkinsfile
Lis-le en entier une première fois, sans chercher chaque mot. Puis retrouve ce que tu connais déjà : ce qui le déclenche, la
machine où il tourne, ses étapes, ce qu'il garde à la fin. Ne décris pas ligne par ligne : dis à quoi sert chaque étape.

Il n'y a rien à écrire ici, sinon ta réponse. Le formateur la lira.

À expliquer (npx lab submit) : qu'est-ce qui déclenche ce Jenkinsfile, à quoi sert chaque étape, et qu'est-ce qui en sort ?`;

export const prediction = {
  promptId: 'cicd-pipeline-comparer-outil',
  question: 'Ton équipe passe de GitHub Actions à Jenkins. Que faut-il réécrire ?',
  choices: ['les tests', 'le fichier du pipeline', 'les deux'],
  expected: 'le fichier du pipeline'
};

export const checks = avecIndice('pipeline-ci', 'comparer', [
  distant({
    id: 'toujours-vert',
    label: 'pendant ce temps, ton propre pipeline est toujours vert sur my-project',
    run: async () => { exigerVert(await derniereSurPrincipale(), 'my-project'); }
  })
]);

export const hints = [
  'Dans ton pipeline, quelle clé dit quand il se lance ? Quel bloc du Jenkinsfile joue ce rôle ?',
  'triggers ressemble à on:, agent à runs-on:, stages et stage aux étapes, sh à run:. post dit quoi faire à la fin, selon le résultat.',
  'Il se lance quand le dépôt change et chaque nuit ; il prépare, vérifie (tests et analyse en même temps), puis emballe seulement sur la branche principale. Il en sort un rapport de tests et un fichier à livrer.'
];

export const points = 75;
