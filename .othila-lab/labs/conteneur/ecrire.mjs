import { assert } from '@othila-academy/lab';
import { APP, ask, requireContainer } from '../../shared/app.mjs';
import { attendre } from '../../shared/attendre.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Écrire le Dockerfile';
export const explain = 'Choisis deux lignes de ton Dockerfile : que se passerait-il si tu les enlevais ?';
export const instructions = `Écris app/Dockerfile en partant de rien. Il doit partir de Node.js 24 (l'image du cours est node:24.22.3-trixie-slim),
installer les dépendances, prendre le code et lancer l'application. Cinq instructions suffisent : FROM, WORKDIR, COPY, RUN, CMD.
app/README.md donne les commandes et le port.
Construis ensuite l'image reservations:1.0, puis lance le conteneur reservations, en arrière-plan, ouvert sur ton poste à
l'adresse 127.0.0.1, port 18080. Ouvre http://127.0.0.1:18080 dans ton navigateur.

À expliquer (npx lab submit) : choisis deux lignes de ton Dockerfile. Que se passerait-il si tu les enlevais ?`;

export const prediction = {
  promptId: 'cicd-conteneur-ecrire-sans-base',
  question: "Ton conteneur tourne, sans base. Que répond l'application ?",
  choices: ['rien, elle ne démarre pas', 'elle répond, mais refuse les réservations', 'tout marche'],
  expected: 'elle répond, mais refuse les réservations'
};

export const checks = avecIndice('conteneur', 'ecrire', [
  {
    id: 'appli-repond',
    label: "dans le conteneur reservations, l'application répond sur /health",
    run: async () => {
      await requireContainer(APP);
      await attendre(async () => (await ask('/health')).status === 200, {
        delai: 6, pas: 1, attendu: "une réponse de l'application", constat: async () => `aucune (${(await ask('/health')).error ?? 'mauvaise réponse'}). Que disent ses logs ?`
      });
    }
  },
  {
    id: 'appli-poste',
    label: "l'application est ouverte sur ton poste : 127.0.0.1, port 18080, et nulle part ailleurs",
    run: async () => {
      const info = await requireContainer(APP);
      const ouverts = Object.entries(info.NetworkSettings.Ports ?? {}).flatMap(([interne, liste]) => (liste ?? []).map((p) => ({ interne, hote: p.HostIp, port: p.HostPort })));
      assert(ouverts.length > 0, 'Attendu : le port 18080 ouvert sur 127.0.0.1. Constaté : aucun port ouvert. Que montre la colonne PORTS de docker ps ?');
      const bon = ouverts.find((p) => p.port === '18080');
      assert(bon, `Attendu : le port 18080 du poste. Constaté : ${ouverts.map((p) => p.port).join(', ')}. Dans -p, lequel des deux nombres est celui du poste ?`);
      assert(bon.interne === '8080/tcp', `Attendu : un passage vers le port où l'application écoute. Constaté : il mène au port ${bon.interne.split('/')[0]} du conteneur. Que dit app/README.md ?`);
      assert(ouverts.every((p) => p.hote === '127.0.0.1'), `Attendu : ouvert sur 127.0.0.1 seulement. Constaté : ouvert sur ${ouverts.map((p) => p.hote || 'toutes les adresses').join(', ')}, donc à tout le réseau de la salle.`);
    }
  }
]);

export const hints = [
  'Sur un poste neuf, quelles commandes taperais-tu, dans quel ordre, pour lancer cette application ?',
  "Chaque commande devient une ligne : RUN pour ce qui se fait à la construction, CMD pour ce qui se lance au démarrage. L'ordre compte : les dépendances s'installent après l'arrivée de package.json et package-lock.json.",
  'FROM node:24.22.3-trixie-slim ; WORKDIR /app ; COPY package.json package-lock.json ./ ; RUN npm ci --omit=dev ; COPY src ./src ; CMD ["node", "src/server.js"]. Puis docker build -t reservations:1.0 app, et docker run -d --name reservations -p 127.0.0.1:18080:8080 reservations:1.0.'
];

export const points = 150;
