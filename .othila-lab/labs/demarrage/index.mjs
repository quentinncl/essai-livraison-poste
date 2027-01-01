export const title = 'Démarrage';
export const steps = ['poste', 'fork', 'application'];
export const duration = '20 min';
export const summary = `Le service de réservation des médiathèques de Valmorin a une nouvelle version à sortir, et votre équipe n'a aucune
chaîne pour la livrer : chacun lance l'application sur son poste, à sa façon. En trois jours, vous allez construire le
chemin complet, du commit à la production, un maillon après l'autre.

Ce premier lab vérifie ton poste, crée ton dépôt et lance l'application une première fois, à la main. Il rapporte peu.
Commence par la page de cours (5 minutes) : elle montre aussi comment se servir des suivantes.
Le fork vient avant toute autre commande lab : le dépôt du cours devient upstream, le tien devient origin.`;
export const objectives = [
  'vérifier son poste avec usine doctor',
  'travailler dans son propre dépôt GitHub, un fork du cours',
  "lancer l'application à la main, et voir ce que ça demande"
];
// Rejeu : la solution de ce lab est un poste prêt, pas un changement de code.
export const replay = { start: [], solution: ['npm --prefix app ci --no-audit --no-fund'] };
