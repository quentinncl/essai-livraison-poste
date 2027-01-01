import { assert } from '@othila-academy/lab';
import { PRINCIPALE } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { enService, fichierDe, memeSurGitHub, reglagesDe } from '../../shared/environnements.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = 'Arriver seul en test';
export const explain = 'Ton pipeline est vert. Où tourne ton application, et comment y est-elle arrivée ?';
export const instructions = `1. Dans un terminal à part, lance la commande qui met en service sur ton poste, et laisse-la ouverte :
     usine suivre
   Elle crée deux fichiers, environnements/test.env et environnements/production.env : les réglages de chaque environnement.
   Ils font partie de ton projet.

2. Sur une branche deploiement, fais poser par ton pipeline une étiquette de plus sur l'image qu'il publie : test. Dans l'étape
   docker/build-push-action, tags: accepte plusieurs lignes. Ajoute aussi les deux fichiers à ton commit.

3. Ouvre la pull request, fusionne, et ne touche plus à rien. Regarde le terminal de usine suivre, puis ouvre
   http://127.0.0.1:18081/version et compare avec le dernier commit de ${PRINCIPALE}.

À expliquer (npx lab submit) : ton pipeline est vert. Où tourne ton application, et comment y est-elle arrivée ?`;

export const prediction = {
  promptId: 'cicd-deploiement-test-machine',
  question: "Le pipeline lance « docker run » sur sa propre machine. Il finit, tout est vert. Où est l'application une minute après ?",
  choices: ['en service sur cette machine', 'nulle part', 'sur mon poste'],
  expected: 'nulle part'
};

export const checks = avecIndice('deploiement', 'test-auto', [
  distant({
    id: 'etiquette-test',
    label: `dans ton registre, l'étiquette test désigne l'image du dernier commit de ${PRINCIPALE}`,
    run: async () => {
      const sha = (await ghApi(`/repos/${await requireFork()}/branches/${PRINCIPALE}`)).commit.sha;
      const { reglages } = await exigerImage('test', 'Ton pipeline pose-t-il cette étiquette ? Est-il fini ?');
      assert(reglages.APP_COMMIT === sha, `Attendu : test désigne le commit ${sha.slice(0, 7)}. Constaté : ${reglages.APP_COMMIT?.slice(0, 7) ?? 'un commit inconnu'}. Le pipeline de la dernière fusion est-il fini, et vert ?`);
    }
  }),
  distant({
    id: 'en-service-en-test',
    label: "cette version tourne dans l'environnement de test de ton poste, et elle est prête",
    run: async () => {
      const { commit } = await enService('test');
      const { reglages } = await exigerImage('test');
      assert(commit === reglages.APP_COMMIT, `Attendu : le commit ${reglages.APP_COMMIT?.slice(0, 7)} en test. Constaté : ${commit?.slice(0, 7)}. usine suivre tourne-t-elle toujours ?`);
    }
  }),
  distant({
    id: 'reglages-suivis',
    label: 'les réglages des deux environnements sont dans ton dépôt',
    run: async () => {
      for (const env of ['test', 'production']) {
        reglagesDe(env);
        assert(await memeSurGitHub(fichierDe(env), PRINCIPALE), `Attendu : ${fichierDe(env)} dans ${PRINCIPALE}, tel qu'il est sur ton poste. Constaté : absent ou différent. Que dit git status ?`);
      }
    }
  })
]);

export const hints = [
  'Une machine du pipeline disparaît dès qu’il a fini. Qu’est-ce qui reste, et où ton poste peut-il aller le chercher ?',
  "Une étiquette est un nom qu'on peut déplacer : test doit toujours désigner la dernière image publiée. Écris tags: | puis une ligne par valeur.",
  'tags: | sur deux lignes : ${{ steps.nom.outputs.tags }} et ${{ steps.nom.outputs.image }}:test. Puis git add environnements .github ; commit, push, pull request, fusion ; git switch my-project ; git pull.'
];

export const points = 125;
