import { assert } from '@othila-academy/lab';
import { ask, requireReady } from '../../shared/app.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = "Relier l'application à sa base";
export const explain = "Ton application répondait déjà sans sa base. Qu'est-ce qui marche en plus maintenant, et comment trouve-t-elle sa base ?";
export const instructions = `Ouvre http://127.0.0.1:18080/ready : l'application dit elle-même pourquoi elle n'est pas prête.
Crée un réseau nommé valmorin, mets-y les deux conteneurs, et donne à l'application ses réglages avec app/.env, au lancement.
Quand /ready est au vert, enregistre une réservation, puis relis la liste. Le terminal du cours doit d'abord rejoindre le
réseau, lui aussi :
  usine attach
  curl -X POST http://reservations:8080/api/reservations -d '{"numero_carte":"VAL000123","titre":"Germinal","site_id":2}'
  curl http://reservations:8080/api/reservations

À expliquer (npx lab submit) : ton application répondait déjà sans sa base. Qu'est-ce qui marche en plus maintenant, et comment trouve-t-elle sa base ?`;

export const prediction = {
  promptId: 'cicd-conteneur-relier-nom',
  question: "Les deux conteneurs tournent. L'application trouve-t-elle déjà la base par son nom ?",
  choices: ['oui', 'non'],
  expected: 'non'
};

export const checks = avecIndice('conteneur', 'relier', [
  {
    id: 'prete',
    label: "l'application est prête : /ready dit que sa base répond",
    run: async () => { await requireReady(); }
  },
  {
    id: 'reservation-gardee',
    label: 'une réservation enregistrée se retrouve ensuite dans la liste',
    run: async () => {
      await requireReady();
      const titre = `Essai du check ${Date.now()}`;
      const cree = await ask('/api/reservations', { method: 'POST', body: { numero_carte: 'VAL000001', titre, site_id: 1 } });
      assert(cree.status === 201, `Attendu : une réservation enregistrée. Constaté : « ${cree.json?.error ?? cree.error ?? cree.status} ».`);
      const liste = await ask('/api/reservations');
      assert(liste.json?.some?.((r) => r.titre === titre), 'Attendu : la réservation dans la liste. Constaté : absente.');
    }
  }
]);

export const hints = [
  'Que répond /ready, mot pour mot ? Quel nom cherche-t-elle ?',
  'Sur un réseau créé exprès, les conteneurs se trouvent par leur nom. Un conteneur existant peut rejoindre un réseau ; ses réglages, eux, se donnent à la création.',
  'docker network create valmorin ; docker network connect valmorin reservations-db ; docker rm -f reservations ; docker run -d --name reservations --network valmorin --env-file app/.env -p 127.0.0.1:18080:8080 reservations:1.0.'
];

export const points = 100;
