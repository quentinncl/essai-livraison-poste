import { assert } from '@othila-academy/lab';
import { DB, requireContainer } from '../../shared/app.mjs';
import { attendre } from '../../shared/attendre.mjs';
import { dockerExec, inspect, requireDocker } from '../../shared/docker.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Lancer la base de Valmorin';
export const explain = "Tu as arrêté le conteneur et il n'apparaît plus dans la liste. Où est-il passé, et comment le retrouves-tu ?";
export const instructions = `L'application a besoin d'une base PostgreSQL. Personne n'en installera une : il existe une image.
  1. Lance un conteneur nommé reservations-db depuis l'image postgres:18-alpine, en arrière-plan, sans rien lui donner
     d'autre. Cherche-le dans la liste, puis lis ses logs : ils disent ce qui lui manque.
  2. Relance-le avec les réglages du fichier app/.env.
  3. Quand la base tourne, arrête-la, retrouve-la, puis redémarre-la sans la recréer.

À expliquer (npx lab submit) : tu as arrêté le conteneur et il n'apparaît plus dans la liste. Où est-il passé, et comment le retrouves-tu ?`;

export const prediction = {
  promptId: 'cicd-conteneur-lancer-arret',
  question: 'Tu arrêtes un conteneur. Que devient-il ?',
  choices: ['il est supprimé', 'il existe encore, arrêté', 'il redémarre tout seul'],
  expected: 'il existe encore, arrêté'
};

const JAMAIS = '0001-01-01T00:00:00Z';

export const checks = avecIndice('conteneur', 'lancer', [
  {
    id: 'base-repond',
    label: 'la base de reservations-db répond à une requête',
    run: async () => {
      await requireContainer(DB);
      await attendre(async () => (await dockerExec(DB, ['psql', '-U', 'reservations', '-d', 'reservations', '-Atc', 'select 1'])).stdout.trim() === '1', {
        delai: 10, pas: 1, attendu: 'une base « reservations » qui répond à l’utilisateur « reservations »',
        constat: async () => `« ${(await dockerExec(DB, ['psql', '-U', 'reservations', '-d', 'reservations', '-Atc', 'select 1'])).stderr.trim().split('\n').pop().slice(0, 160)} ». Lui as-tu donné les réglages de app/.env ?`
      });
    }
  },
  {
    id: 'base-redemarree',
    label: 'ce conteneur a été arrêté puis redémarré, sans être recréé',
    run: async () => {
      await requireDocker();
      const info = await inspect(DB);
      assert(info, `Attendu : un conteneur nommé ${DB}. Constaté : aucun. Que montre docker ps -a ?`);
      assert(info.State.FinishedAt !== JAMAIS, 'Attendu : le même conteneur, arrêté puis redémarré. Constaté : il n’a jamais été arrêté depuis sa création.');
      assert(info.State.Running, 'Attendu : le même conteneur, arrêté puis redémarré. Constaté : il est encore arrêté.');
    }
  }
]);

export const hints = [
  'La liste des conteneurs montre-t-elle aussi ceux qui sont arrêtés ?',
  "docker ps -a les montre tous, docker logs dit pourquoi il s'est arrêté. Un réglage se donne au moment de créer le conteneur : il faut donc supprimer le premier, qui occupe encore le nom.",
  'docker rm reservations-db ; docker run -d --name reservations-db --env-file app/.env postgres:18-alpine ; puis docker stop reservations-db, docker ps -a, docker start reservations-db.'
];

export const points = 50;
