import { readFileSync } from 'node:fs';
import { assert } from '@othila-academy/lab';
import { APP, requireContainer, requireReady } from '../../shared/app.mjs';
import { chercher, inspectImage, surplus } from '../../shared/image.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT } from '../../shared/run.mjs';

export const title = 'Ouvrir son image et la trier';
export const explain = "Qu'est-ce qui n'avait rien à faire dans ton image, et qui pourrait le récupérer si elle était publiée ?";
export const instructions = `Réponds d'abord à la prédiction. Puis ouvre ton image et compare : qu'y a-t-il dedans qui ne sert pas à l'application ?
Retire-le, reconstruis l'image, relance le conteneur.
Ton image est déjà propre ? Construis-en une seconde, reservations:tout, avec un Dockerfile qui copie tout le dossier
(COPY . .), et compare les deux.

À expliquer (npx lab submit) : qu'est-ce qui n'avait rien à faire dans ton image, et qui pourrait le récupérer si elle était publiée ?`;

export const prediction = {
  promptId: 'cicd-conteneur-trier-contenu',
  question: "Quelqu'un télécharge ton image. Que trouve-t-il dedans ?"
};

// L'image à examiner : celle que nomme le conteneur de l'application, dans sa dernière version construite.
async function imageServie() {
  const info = await requireContainer(APP);
  const nom = info.Config.Image;
  const image = await inspectImage(nom);
  assert(image, `Attendu : l'image ${nom} sur ton poste. Constaté : absente. Reconstruis-la, puis relance le conteneur.`);
  return { nom, image, conteneur: info };
}
const motDePasse = () => /^DB_PASSWORD=(.+)$/m.exec(readFileSync(`${ROOT}app/.env`, 'utf8'))?.[1].trim();

export const checks = avecIndice('conteneur', 'trier', [
  {
    id: 'sans-secret',
    label: "le mot de passe de app/.env n'est dans aucune couche de l'image, ni dans ses réglages",
    run: async () => {
      const { nom } = await imageServie();
      const secret = motDePasse();
      assert(secret, 'Attendu : DB_PASSWORD dans app/.env. Constaté : absent. git checkout app/.env le remet.');
      const ou = await chercher(nom, secret);
      assert(ou !== 'réglages', `Attendu : aucune trace du mot de passe dans ${nom}. Constaté : il est écrit dans ses réglages. Que montre docker history --no-trunc ${nom} ?`);
      assert(!ou, `Attendu : aucune trace du mot de passe dans ${nom}. Constaté : il est dans une couche de l'image. Un fichier effacé plus loin dans le Dockerfile y reste. Par quelle ligne est-il entré ?`);
    }
  },
  {
    id: 'sans-surplus',
    label: "l'image ne contient ni les outils de développement, ni les tests",
    run: async () => {
      const { nom } = await imageServie();
      const trop = await surplus(nom);
      assert(trop.length === 0, `Attendu : seulement ce qui sert à l'application. Constaté dans ${nom} : ${trop.slice(0, 2).join(' et ')}. L'application en a-t-elle besoin pour tourner ?`);
    }
  },
  {
    id: 'toujours-prete',
    label: "le conteneur reservations tourne sur cette image triée, et l'application est prête",
    run: async () => {
      const { nom, image, conteneur } = await imageServie();
      assert(conteneur.Image === image.Id, `Attendu : le conteneur tourne sur la dernière image ${nom}. Constaté : il tourne sur une image plus ancienne.`);
      await requireReady();
    }
  }
]);

export const hints = [
  "Liste le contenu de /app dans ton image. Chaque fichier sert-il à l'application en marche ?",
  "Deux façons d'empêcher un fichier d'entrer : ne copier que ce qui sert, ou écrire la liste de ce qu'on refuse. L'effacer après l'avoir copié ne suffit pas.",
  'docker run --rm reservations:1.0 ls -la /app pour voir. Un fichier app/.dockerignore avec .env, node_modules, test et reports ; ou COPY src ./src à la place de COPY . . ; et npm ci --omit=dev. Puis reconstruis, docker rm -f reservations, et relance.'
];

export const points = 150;
