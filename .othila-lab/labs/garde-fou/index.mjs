export const title = 'Mettre un garde-fou';
export const steps = ['revenir', 'verifier', 'repartir'];
export const duration = '1 h 15';
export const summary = `Chaque version arrive seule en test, et la production attend ton accord. Mais un accord, c'est quelqu'un qui clique. Rien ne
l'oblige à regarder, et rien ne l'empêche de se tromper.

Ce matin, une version va casser la production. Tu vas d'abord rendre le service aux habitants, et chercher la cause après.
Ensuite seulement, tu ajouteras à ton pipeline ce qui aurait arrêté cette version avant eux.

Lance usine suivre dans un terminal à elle, et garde-la ouverte : elle a changé depuis hier. Commence par la page de cours
(12 minutes).`;
export const objectives = [
  "remettre en production la version d'avant, sans rien reconstruire",
  "arrêter avant la production une version qui n'est pas prête",
  'distinguer « debout » et « prête »',
  'mener une correction jusqu’en production, sans urgence'
];
