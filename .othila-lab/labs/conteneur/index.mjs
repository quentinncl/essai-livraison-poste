export const title = "Mettre l'application en conteneur";
export const steps = ['lancer', 'ecrire', 'relier', 'trier', 'changer'];
export const duration = '2 h';
export const summary = `Ce matin, l'application ne démarre que sur un poste préparé pour elle : la bonne version de Node.js, les
dépendances installées, et personne ne sait dire où est sa base. Tu vas en faire une image, qui contient tout ce qu'il faut
pour la lancer, et rien d'autre.

Trois mots : une image est un paquet prêt à lancer ; un conteneur est une image en marche ; un Dockerfile est la recette de
l'image. Avant la première étape, fais la page docs/cours/conteneur.md (15 minutes, sur des essais jetables).

Deux noms sont imposés, les checks les cherchent : reservations-db pour la base, reservations pour l'application. Ne commite
rien ce matin : ranger ce travail, c'est le sujet de cet après-midi.`;
export const objectives = [
  'lancer, arrêter, retrouver et relancer un conteneur',
  "écrire un Dockerfile en partant de rien, et construire l'image de l'application",
  "relier l'application à sa base par un réseau et des réglages",
  "savoir ce que contient son image, et n'y laisser que ce qui sert"
];
// Rejeu : « usine rebuild » a tout construit ; la base est en plus arrêtée puis redémarrée, comme le demande lancer.
export const replay = {
  start: [],
  solution: [
    'docker stop reservations-db',
    'docker start reservations-db',
    "docker exec reservations-db sh -c 'until pg_isready -q -h 127.0.0.1; do sleep 1; done'"
  ]
};
