export const title = 'Livrer une version';
export const steps = ['publier', 'numeroter', 'retrouver'];
export const duration = '1 h 15';
export const summary = `Ton pipeline vérifie chaque changement, puis il s'arrête là. L'image, chacun la construit encore chez soi : la tienne et
celle de Camille portent le même nom, et personne ne peut dire si elles contiennent la même chose.

Tu vas faire construire l'image une seule fois, par le pipeline, et la ranger dans un registre : une bibliothèque d'images où
chacun vient prendre la même. Celui de GitHub s'appelle ghcr.io. Puis tu donneras à chaque version un numéro, et une page qui
dit ce qu'elle apporte. Commence par la page de cours (10 minutes).`;
export const objectives = [
  "faire construire et publier l'image par le pipeline, une seule fois",
  'choisir le numéro d’une version d’après ce qu’elle change, et dire ce qu’elle embarque',
  'retrouver une version passée, et prouver laquelle tourne'
];
