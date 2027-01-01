export const title = 'Vérifier à chaque changement';
export const steps = ['ecrire', 'casser', 'enqueter', 'comparer'];
export const duration = '1 h 30';
export const summary = `Hier, un changement de Camille a cassé le calcul d'une date, et seuls les tests l'ont vu. Encore fallait-il penser à les
lancer. Tu vas confier ce travail à une machine : à chaque pull request et à chaque changement de my-project, un pipeline
récupère le code, l'installe et le teste, sans que personne n'y pense.

Le vocabulaire de GitHub Actions : un workflow est un fichier de .github/workflows/ ; il se déclenche sur des évènements (on:)
et contient des jobs ; un job tourne sur une machine neuve (runs-on:) et enchaîne des étapes (steps:) ; une étape lance une
commande (run:) ou une action toute faite (uses:). L'onglet Actions de ton dépôt garde le journal de chaque exécution.

Travaille comme hier : une branche, une pull request, puis la fusion. Avant la première étape, fais la page
.othila-lab/cours/pipeline-ci.md (10 minutes).`;
export const objectives = [
  'écrire un pipeline qui teste chaque changement, et lire ce qu’il a fait',
  'prouver qu’il sait échouer',
  'trouver la cause d’un échec dans son journal, et la réparer',
  'reconnaître les mêmes idées dans un autre outil'
];
