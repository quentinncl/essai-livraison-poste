export const title = 'Proposer, relire, fusionner';
export const steps = ['commits', 'demande', 'conflit', 'fusion'];
export const duration = '1 h 30';
export const summary = `Ton travail du matin n'existe que sur ton poste, et rien n'empêche quiconque de changer directement la branche
principale. Tu vas proposer ce travail à ton équipe comme on le fait partout : des commits, une branche, une pull request.
Et pendant que tu la prépares, Camille, de ton équipe, touche au même fichier que toi.

Trois mots : un commit est une photo de ton travail, avec un message qui dit pourquoi ; une branche est une suite de commits
à part ; une pull request demande à faire entrer une branche dans une autre. Ta branche principale s'appelle my-project :
c'est le « main » de ton projet. Avant la première étape, fais la page docs/cours/revue.md (10 minutes).

Tu arrives par un rattrapage ? Ton travail du matin est déjà commité : change de nouveau la phrase d'accueil de
app/src/app.js avant de commencer, pour avoir deux choses à ranger.`;
export const objectives = [
  'ranger un travail en commits qui se lisent',
  'proposer un changement par une pull request, et dire ce qui sera intégré',
  'régler un conflit en gardant ce que chacun a voulu faire',
  'vérifier avant de fusionner, avec des tests et pas à l’œil'
];
// Rejeu : les tests de l'application ont besoin de ses dépendances.
export const replay = {
  start: ['npm --prefix app ci --no-audit --no-fund'],
  solution: ['npm --prefix app ci --no-audit --no-fund']
};
