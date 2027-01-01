import { assert } from '@othila-academy/lab';
import { APP, ask, requireContainer, requireReady } from '../../shared/app.mjs';
import { PRINCIPALE } from '../../shared/depot.mjs';
import { distant, ghApi, requireFork } from '../../shared/distant.mjs';
import { condensatsDe, reglagesConstruits } from '../../shared/image.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = "Publier l'image depuis le pipeline";
export const explain = 'Pourquoi publier depuis le pipeline, et pas depuis ton poste ?';
export const instructions = `Sur une branche livraison, deux changements, puis une pull request et sa fusion.

1. Dans app/Dockerfile. L'application dit sa version sur /version, à condition de la recevoir. Déclare deux arguments de
   construction (ARG), APP_VERSION et APP_COMMIT, et transmets-les à l'application (ENV).

2. Dans .github/workflows/ci.yml, un second job, publier :
     - il attend que le premier ait réussi (needs), et ne tourne que sur un push (if: github.event_name == 'push') ;
     - il a le droit d'écrire dans ton registre : permissions, contents: read et packages: write ;
     - il récupère le code, puis reprend les deux étapes fournies dans .othila-lab/labs/livraison/plomberie.yml ;
     - il construit et publie, avec docker/build-push-action@v7 : context: app, push: true, tags: et build-args: remplis avec
       les valeurs de la plomberie (APP_VERSION) et \${{ github.sha }} (APP_COMMIT).

Une fois fusionné et vert, lance sur ton poste l'image publiée, à la place de la tienne. Son étiquette est le commit de
${PRINCIPALE} (git rev-parse HEAD) :
  docker run -d --name ${APP} --network valmorin --env-file app/.env -p 127.0.0.1:18080:8080 ghcr.io/<toi>/<dépôt>:<commit>
Ouvre http://127.0.0.1:18080/version.

À expliquer (npx lab submit) : pourquoi publier depuis le pipeline, et pas depuis ton poste ?`;

export const prediction = {
  promptId: 'cicd-livraison-publier-pr',
  question: 'Ta pull request est ouverte, pas encore fusionnée. Le pipeline publie-t-il déjà une image ?',
  choices: ['oui', 'non'],
  expected: 'non'
};

export const checks = avecIndice('livraison', 'publier', [
  {
    id: 'version-dans-l-image',
    label: "ton Dockerfile transmet à l'application la version et le commit qu'on lui donne",
    run: async () => {
      const reglages = await reglagesConstruits('9.9.9');
      for (const [nom, valeur] of [['APP_VERSION', '9.9.9'], ['APP_COMMIT', 'essai']]) {
        assert(reglages.includes(`${nom}=${valeur}`), `Attendu : une image construite avec ${nom}=${valeur} le garde comme réglage. Constaté : ${reglages.find((r) => r.startsWith(`${nom}=`)) ?? 'rien'}. ARG existe-t-il encore quand l'application démarre ?`);
      }
    }
  },
  distant({
    id: 'image-publiee',
    label: `l'image du dernier commit de ${PRINCIPALE} est dans ton registre, et elle connaît son commit`,
    run: async () => {
      const sha = (await ghApi(`/repos/${await requireFork()}/branches/${PRINCIPALE}`)).commit.sha;
      const { reglages } = await exigerImage(sha);
      assert(reglages.APP_COMMIT === sha, `Attendu : une image qui connaît son commit (${sha.slice(0, 7)}). Constaté : APP_COMMIT=${reglages.APP_COMMIT ?? 'absent'}. Que reçoit build-args ?`);
    }
  }),
  distant({
    id: 'image-publiee-en-service',
    label: "sur ton poste, c'est l'image publiée qui tourne, et non celle que tu as construite",
    run: async () => {
      const conteneur = await requireContainer(APP);
      const { commit } = (await ask('/version')).json ?? {};
      assert(/^[0-9a-f]{40}$/.test(commit ?? ''), `Attendu : /version donne le commit de l'image. Constaté : « ${commit} ». Est-ce bien l'image de ghcr.io que tu as lancée ?`);
      const { condensat } = await exigerImage(commit);
      assert((await condensatsDe(conteneur)).includes(condensat), `Attendu : l'image publiée par ton pipeline. Constaté : ${conteneur.Config.Image}, qui n'est pas celle du registre. D'où vient-elle ?`);
      await requireReady();
    }
  })
]);

export const hints = [
  'Quel job existe déjà, et que doit-il avoir prouvé avant que le second commence ? De quel droit le second a-t-il besoin en plus ?',
  'Un job de plus sous jobs:, au même niveau que verifier. Un ARG ne vit que pendant la construction ; ENV garde la valeur dans l’image : ENV APP_VERSION=${APP_VERSION}.',
  'Dockerfile, avant CMD : ARG APP_VERSION=0.0.0-dev ; ARG APP_COMMIT=unknown ; ENV APP_VERSION=${APP_VERSION} APP_COMMIT=${APP_COMMIT}. Dernière étape du job : uses: docker/build-push-action@v7, with: context: app, push: true, tags: ${{ steps.nom.outputs.tags }}, build-args: sur deux lignes, APP_VERSION=${{ steps.nom.outputs.version }} et APP_COMMIT=${{ github.sha }}. Sur ton poste : docker rm -f reservations avant de relancer.'
];

export const points = 125;
