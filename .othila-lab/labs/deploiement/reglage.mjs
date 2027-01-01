import { assert } from '@othila-academy/lab';
import { commitDuCollegue, PRINCIPALE, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { enService, fichierDe, memeSurGitHub, reglagesDe } from '../../shared/environnements.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = 'Une image, deux réglages';
export const explain = 'Pourquoi la même image marche-t-elle en test et pas en production ?';
export const instructions = `Les médiathèques ne gardent pas toutes un livre réservé aussi longtemps. Camille a rendu cette durée réglable :
  usine collegue duree
  git pull                    (sur my-project : Camille a aussi touché à un fichier de réglages)
Attends que la version arrive en test, regarde-la, puis donne ton accord. Observe la production.

Lis ce que dit usine suivre, et trouve ce qui manque. Remets la production en service sans reconstruire d'image et sans
toucher à ci.yml ni au Dockerfile : usine suivre relance un environnement dès que son fichier de réglages change. En
production, un livre est gardé 7 jours. Commite ce que tu as changé, et pousse.

À expliquer (npx lab submit) : pourquoi la même image marche-t-elle en test et pas en production ?`;

export const prediction = {
  promptId: 'cicd-deploiement-reglage-verte',
  question: 'La version de Camille est verte et marche en test. Tu donnes ton accord. Marchera-t-elle en production ?',
  choices: ['oui, c’est la même image', 'non', 'on ne peut pas encore le savoir'],
  expected: 'on ne peut pas encore le savoir'
};

const CLE = 'RESERVATION_HOLD_DAYS';
const jours = (reglages) => reglages.find((r) => r.startsWith(`${CLE}=`))?.split('=')[1];

export const checks = avecIndice('deploiement', 'reglage', [
  distant({
    id: 'production-repartie',
    label: 'la version de Camille tourne en production, et un livre y est gardé 7 jours',
    run: async () => {
      const camille = await commitDuCollegue('HEAD', SUJETS.duree);
      assert(camille, 'Attendu : le travail de Camille dans ta branche. Constaté : absent. Lance usine collegue duree, puis git pull.');
      const production = await enService('production');
      const { reglages } = await exigerImage('production');
      assert(reglages.APP_REQUIRED_ENV?.includes(CLE), "Attendu : la version de Camille en production. Constaté : une version d'avant. A-t-elle reçu ton accord ?");
      assert(jours(production.reglages) === '7', `Attendu : 7 jours en production. Constaté : ${jours(production.reglages) ?? 'aucun réglage'}.`);
    }
  }),
  distant({
    id: 'image-inchangee',
    label: "test et production partagent toujours la même image, et la durée n'est pas écrite dedans",
    run: async () => {
      const [test, production] = [await enService('test'), await enService('production')];
      assert(test.condensat === production.condensat, `Attendu : une seule image pour les deux environnements. Constaté : deux. Qu'as-tu reconstruit, et pourquoi ?`);
      const { reglages } = await exigerImage('production');
      assert(!(CLE in reglages), `Attendu : la durée donnée au lancement. Constaté : ${CLE}=${reglages[CLE]} est écrit dans l'image, donc pareil partout.`);
      assert(jours(test.reglages) !== jours(production.reglages), `Attendu : deux durées différentes, test et production. Constaté : ${jours(test.reglages)} jours partout.`);
    }
  }),
  distant({
    id: 'reglage-commite',
    label: `le réglage de production est dans ${PRINCIPALE}, sur GitHub`,
    run: async () => {
      assert(reglagesDe('production')[CLE], `Attendu : la durée dans ${fichierDe('production')}. Constaté : absente.`);
      assert(await memeSurGitHub(fichierDe('production'), PRINCIPALE), `Attendu : ${fichierDe('production')} poussé. Constaté : ton poste et GitHub diffèrent. Si ton poste tombe ce soir, qui saura régler la production ?`);
    }
  })
]);

export const hints = [
  'Quel message donne l’application en production ? Compare les deux fichiers du dossier environnements.',
  "L'image est la même ; ce que chaque environnement lui donne au lancement, non. Camille a réglé le test, et n'a rien dit de la production.",
  'Ajoute RESERVATION_HOLD_DAYS=7 à environnements/production.env ; usine suivre relance la production toute seule. Puis git add environnements ; git commit ; git push.'
];

export const points = 100;
