import { existsSync, readFileSync } from 'node:fs';
import { assert } from '@othila-academy/lab';
import { APP, ask, requireContainer } from '../../shared/app.mjs';
import { distant } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage, imagePubliee } from '../../shared/registre.mjs';
import { ROOT } from '../../shared/run.mjs';

export const title = 'Numéroter deux versions';
export const explain = "Pourquoi ce numéro et pas un autre, et qu'embarque cette version ?";
export const instructions = `Un commit se retrouve, mais il ne dit rien à un habitant ni au directeur des médiathèques. Une version, si.

1. La première. Écris CHANGELOG.md à la racine, avec une section « ## 1.0.0 » et ce qu'un habitant peut faire avec
   l'application. Fais aussi réagir ci.yml aux étiquettes Git : sous push:, à côté de branches:, ajoute tags: ['v*'].
   Fusionne, mets my-project à jour, puis pose l'étiquette et pousse-la :
     git tag v1.0.0
     git push origin v1.0.0

2. La deuxième. Les habitants veulent les horaires sur la page d'accueil. Dans app/src/app.js, sous la ligne description:,
   ajoute horaires: 'du mardi au samedi, de 10 h à 18 h'. Choisis le numéro de cette version, écris sa section dans
   CHANGELOG.md, au-dessus de l'autre, fusionne, puis étiquette et pousse.

Mets ensuite cette deuxième version en service sur ton poste, par son numéro.

À expliquer (npx lab submit) : pourquoi ce numéro et pas un autre, et qu'embarque cette version ?`;

export const prediction = {
  promptId: 'cicd-livraison-numeroter-suivante',
  question: 'Après 1.0.0, tu ajoutes les horaires à la page d’accueil. Rien d’autre ne change. Quelle est la version suivante ?',
  choices: ['1.0.1', '1.1.0', '2.0.0'],
  expected: '1.1.0'
};

// Les sections « ## x.y.z » du changelog : { version: nombre de lignes de contenu }, dans l'ordre du fichier.
function sections(texte) {
  const trouvees = new Map();
  let courante = null;
  for (const ligne of texte.split('\n')) {
    const titre = /^##\s+\[?v?(\d+\.\d+\.\d+)\b/.exec(ligne);
    if (titre) trouvees.set(courante = titre[1], 0);
    else if (courante && ligne.trim() !== '' && !ligne.startsWith('#')) trouvees.set(courante, trouvees.get(courante) + 1);
  }
  return trouvees;
}

async function exigerVersion(version) {
  const { reglages } = await exigerImage(version, `As-tu poussé l'étiquette v${version}, et ci.yml réagit-il aux étiquettes ?`);
  assert(reglages.APP_VERSION === version, `Attendu : une image qui dit « ${version} ». Constaté : elle dit « ${reglages.APP_VERSION} ». Que reçoit APP_VERSION dans build-args ?`);
}

export const checks = avecIndice('livraison', 'numeroter', [
  {
    id: 'changelog',
    label: 'CHANGELOG.md dit ce qu’apporte chaque version, la plus récente en haut',
    run: async () => {
      const fichier = `${ROOT}CHANGELOG.md`;
      assert(existsSync(fichier), 'Attendu : CHANGELOG.md à la racine du dépôt. Constaté : absent.');
      const trouvees = sections(readFileSync(fichier, 'utf8'));
      assert(trouvees.size >= 2, `Attendu : une section « ## x.y.z » par version, donc deux. Constaté : ${[...trouvees.keys()].join(', ') || 'aucune'}.`);
      assert(trouvees.has('1.0.0') && [...trouvees.keys()][0] !== '1.0.0', `Attendu : la version récente au-dessus de 1.0.0. Constaté : ${[...trouvees.keys()].join(', ')}.`);
      const vide = [...trouvees].find(([, lignes]) => lignes === 0);
      assert(!vide, `Attendu : ce qu'apporte chaque version. Constaté : rien sous ${vide?.[0]}. Que lirait un habitant ?`);
    }
  },
  distant({
    id: 'premiere-version',
    label: "l'image 1.0.0 est publiée, et elle dit son numéro",
    run: async () => { await exigerVersion('1.0.0'); }
  }),
  distant({
    id: 'deuxieme-version',
    label: 'la version qui apporte les horaires est publiée, avec le bon numéro',
    run: async () => {
      // Le bon numéro ne se dit pas : c'est la question de l'étape.
      if (!await imagePubliee('1.1.0')) {
        const autre = await imagePubliee('1.0.1') ? '1.0.1' : await imagePubliee('2.0.0') ? '2.0.0' : null;
        assert(autre, "Attendu : une version publiée après la 1.0.0. Constaté : aucune. As-tu poussé son étiquette Git, et le pipeline est-il fini ?");
        assert(!autre, `Attendu : un autre numéro. Constaté : ${autre}. Ce changement ${autre === '1.0.1' ? "répare-t-il quelque chose, ou apporte-t-il quelque chose de neuf ?" : "casse-t-il quelque chose chez ceux qui utilisent déjà l'application ?"}`);
      }
      await exigerVersion('1.1.0');
    }
  }),
  distant({
    id: 'deuxieme-en-service',
    label: "elle tourne sur ton poste, et la page d'accueil donne les horaires",
    run: async () => {
      await requireContainer(APP);
      const { version } = (await ask('/version')).json ?? {};
      assert(version === '1.1.0', `Attendu : la version qui apporte les horaires. Constaté : /version répond « ${version} ». Quelle étiquette as-tu donnée à docker run ?`);
      assert((await ask('/')).json?.horaires, "Attendu : les horaires sur la page d'accueil. Constaté : absents. L'étiquette Git est-elle posée sur le bon commit ?");
    }
  })
]);

export const hints = [
  'Trois nombres : lequel change quand on casse quelque chose chez les autres, quand on ajoute, quand on répare ?',
  'MAJEUR.MINEUR.CORRECTIF. Ajouter sans rien casser fait monter celui du milieu, et remet le dernier à zéro. Une étiquette Git se pose sur un commit : vérifie que my-project est à jour avant.',
  'CHANGELOG.md : « ## 1.1.0 » puis « - La page d’accueil donne les horaires. », et dessous « ## 1.0.0 ». Après la fusion : git switch my-project ; git pull ; git tag v1.1.0 ; git push origin v1.1.0. Puis docker rm -f reservations, et docker run avec ghcr.io/<toi>/<dépôt>:1.1.0.'
];

export const points = 125;
