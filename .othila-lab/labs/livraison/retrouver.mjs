import { assert } from '@othila-academy/lab';
import { APP, ask, requireContainer, requireReady } from '../../shared/app.mjs';
import { distant } from '../../shared/distant.mjs';
import { condensatsDe } from '../../shared/image.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = 'Retrouver une version';
export const explain = 'On te demande quelle version tourne. Comment réponds-tu, et pourquoi « latest » ne suffit pas ?';
export const instructions = `Les horaires sont faux, et des habitants trouvent porte close. En attendant les bons, remets la version d'avant en service.
Fais-le sans reconstruire d'image et sans toucher au code. Puis prouve, avec une seule requête, quelle version tourne.

À expliquer (npx lab submit) : on te demande quelle version tourne. Comment réponds-tu, et pourquoi « latest » ne suffit pas ?`;

export const prediction = {
  promptId: 'cicd-livraison-retrouver-identique',
  question: "L'image 1.0.0 que tu vas relancer est-elle exactement celle de tout à l'heure ?",
  choices: ['oui, au bit près', 'non, elle est reconstruite'],
  expected: 'oui, au bit près'
};

export const checks = avecIndice('livraison', 'retrouver', [
  distant({
    id: 'version-retrouvee',
    label: "la version 1.0.0 tourne de nouveau sur ton poste, et c'est l'image publiée",
    run: async () => {
      const conteneur = await requireContainer(APP);
      const image = conteneur.Config.Image;
      assert(!/(:latest|^[^:@]+(\/[^:@]+)*)$/.test(image), `Attendu : un conteneur lancé par un numéro de version. Constaté : ${image}. Demain, que désignera ce nom ?`);
      const { version } = (await ask('/version')).json ?? {};
      assert(version === '1.0.0', `Attendu : la version d'avant en service. Constaté : « ${version} » tourne encore.`);
      const { condensat } = await exigerImage('1.0.0');
      assert((await condensatsDe(conteneur)).includes(condensat), `Attendu : l'image 1.0.0 du registre. Constaté : ${image}, qui n'est pas la même. L'as-tu reconstruite ?`);
      await requireReady();
    }
  }),
  distant({
    id: 'version-dite',
    label: 'l’application répond elle-même « 1.0.0 », et les faux horaires ont disparu',
    run: async () => {
      const { version } = (await ask('/version')).json ?? {};
      assert(version === '1.0.0', `Attendu : /version répond 1.0.0. Constaté : « ${version} ».`);
      assert(!(await ask('/')).json?.horaires, "Attendu : la page d'accueil de la 1.0.0, sans horaires. Constaté : ils y sont. Sur quel commit as-tu posé v1.0.0 ?");
    }
  })
]);

export const hints = [
  'Où se trouve cette image en ce moment ? Qui l’a construite, et quand ?',
  'Elle est toujours dans le registre, sous son numéro. Il suffit de remplacer le conteneur.',
  'docker rm -f reservations ; la même commande docker run que tout à l’heure, avec l’étiquette 1.0.0 ; puis curl http://reservations:8080/version (usine attach d’abord), ou http://127.0.0.1:18080/version dans ton navigateur.'
];

export const points = 75;
