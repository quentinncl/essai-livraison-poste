import { assert } from '@othila-academy/lab';
import { ask, PHRASE, phraseDuCode, requireReady } from '../../shared/app.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Changer le code';
export const explain = "Tu as modifié un fichier et rien n'a changé à l'écran. Pourquoi, et que faut-il refaire ?";
export const instructions = `La page d'accueil se présente comme « ${PHRASE} ».
Change cette phrase dans app/src/app.js, enregistre, puis recharge http://127.0.0.1:18080. Fais en sorte que ta phrase s'affiche.

À expliquer (npx lab submit) : tu as modifié un fichier et rien n'a changé à l'écran. Pourquoi, et que faut-il refaire ?`;

export const prediction = {
  promptId: 'cicd-conteneur-changer-page',
  question: 'Tu enregistres le fichier et tu recharges la page. Que vois-tu ?',
  choices: ['la nouvelle phrase', "l'ancienne phrase", 'une erreur'],
  expected: "l'ancienne phrase"
};

export const checks = avecIndice('conteneur', 'changer', [
  {
    id: 'code-a-jour',
    label: "la page d'accueil du conteneur affiche ta nouvelle phrase, celle de app/src/app.js",
    run: async () => {
      const code = await phraseDuCode();
      assert(code !== PHRASE, "Attendu : une nouvelle phrase dans app/src/app.js. Constaté : celle d'origine. As-tu enregistré le fichier ?");
      const servie = (await ask('/')).json?.description;
      assert(servie === code, `Attendu : « ${code} ». Constaté : « ${servie ?? 'rien'} ». De quand date l'image de ce conteneur ?`);
    }
  },
  {
    id: 'encore-prete',
    label: "l'application est toujours reliée à sa base",
    run: async () => { await requireReady(); }
  }
]);

export const hints = [
  "Où se trouve le code que lit le conteneur : dans ton dossier, ou dans l'image ?",
  "Trois gestes : reconstruire l'image, retirer l'ancien conteneur, en lancer un neuf.",
  'docker build -t reservations:1.1 app ; docker rm -f reservations ; puis la même commande de lancement qu’à l’étape relier, avec reservations:1.1.'
];

export const points = 75;
