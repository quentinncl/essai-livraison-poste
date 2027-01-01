import { assert } from '@othila-academy/lab';
import { ask, sitesDuCode } from '../../shared/app.mjs';
import { BRANCHE, commitDuCollegue, PRINCIPALE } from '../../shared/depot.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Régler un conflit';
export const explain = "Qu'est-ce que Git ne pouvait pas décider à ta place ?";
export const instructions = `Ta pull request ne peut plus être fusionnée : la même médiathèque déménage à « Saint-Aubin-sur-Morin », et Camille a déjà
poussé ce changement. Récupère ce travail dans ta branche ${BRANCHE}, garde les deux changements, puis pousse.
Reconstruis ton image, relance le conteneur et vérifie la liste : http://127.0.0.1:18080/api/sites

À expliquer (npx lab submit) : qu'est-ce que Git ne pouvait pas décider à ta place ?`;

export const prediction = {
  promptId: 'cicd-revue-conflit-meme-ligne',
  question: 'Vous avez changé la même ligne, Camille et toi. Que fait Git ?',
  choices: ['il garde la tienne', 'il garde la plus récente', "il s'arrête et te demande"],
  expected: "il s'arrête et te demande"
};

const NOM = 'Les Grands Tilleuls';
const VILLE = 'Saint-Aubin-sur-Morin';

export const checks = avecIndice('revue', 'conflit', [
  {
    id: 'deux-changements',
    label: "dans l'application en marche, la médiathèque porte le nouveau nom et la nouvelle ville",
    run: async () => {
      const r = await ask('/api/sites');
      const site = r.json?.find?.((s) => s.id === 2);
      assert(site, `Attendu : la liste des médiathèques. Constaté : ${r.error ?? `HTTP ${r.status}`}. Que disent les logs du conteneur ?`);
      if (site.nom === NOM && site.ville === VILLE) return;
      const code = (await sitesDuCode()).find((s) => s.id === 2);
      assert(code?.nom !== NOM || code?.ville !== VILLE, `Attendu : les deux changements dans l'application. Constaté : « ${site.nom}, ${site.ville} », alors que ton code est bon. De quand date l'image de ce conteneur ?`);
      const constat = code?.nom === NOM ? 'le nouveau nom est là, pas la ville' : code?.ville === VILLE ? 'la nouvelle ville est là, pas le nom' : `« ${code?.nom}, ${code?.ville} »`;
      throw new Error(`Attendu : les deux changements dans app/src/app.js. Constaté : ${constat}. Que voulait faire chacun de vous deux sur cette ligne ?`);
    }
  },
  {
    id: 'travail-du-collegue',
    label: "le commit de Camille est dans l'historique de ta branche",
    run: async () => {
      assert(await commitDuCollegue(), `Attendu : le commit de Camille dans ta branche. Constaté : absent. L'as-tu récupéré depuis ${PRINCIPALE} avant de corriger ?`);
    }
  }
]);

export const hints = [
  'Ouvre le fichier en conflit : quelles lignes viennent de toi, lesquelles viennent de Camille ?',
  'Entre les marques, il y a les deux versions de la même ligne. Écris celle que vous vouliez à deux, enlève les marques, puis commite.',
  `git pull origin ${PRINCIPALE} --no-rebase ; dans app/src/app.js, une seule ligne : { id: 2, nom: '${NOM}', ville: '${VILLE}' }, ; git add app/src/app.js ; git commit ; git push. Puis reconstruis l'image et relance le conteneur.`
];

export const points = 125;
