import { assert } from '@othila-academy/lab';
import { commitDuCollegue, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { derniereSurPrincipale, executions, exigerVert, journal, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Repérer trois failles';
export const explain = 'Que ferait un attaquant de chacune des trois failles ?';
export const instructions = `Camille a ajouté un second workflow, qui annonce chaque nouveauté aux médiathèques. Il est utile, et il est vert :
  usine collegue annonce
  git pull
Relis-le, puis relis le dossier environnements/. Trois failles s'y cachent : un droit trop large, une dépendance qui peut changer
sans te prévenir, et un secret que tout le monde peut lire. Pour chacune, demande-toi ce qu'en ferait quelqu'un de malveillant.

Ferme les deux premières, sur une branche, et fusionne : l'annonce doit continuer à marcher. La troisième demande plus de soin,
c'est l'étape suivante.

À expliquer (npx lab submit) : que ferait un attaquant de chacune des trois failles ?`;

export const prediction = {
  promptId: 'cicd-securite-reperer-main',
  question: 'Ce workflow marche aujourd’hui. Si personne ne touche à ton dépôt, peut-il faire autre chose demain ?',
  choices: ['oui', 'non'],
  expected: 'oui'
};

// La dernière annonce faite depuis my-project, et son journal : c'est GitHub qui y écrit les droits donnés et les actions prises.
async function annonce() {
  await teteDePrincipale();
  assert(await commitDuCollegue('FETCH_HEAD', SUJETS.annonce), 'Attendu : le workflow de Camille dans my-project. Constaté : absent. Lance usine collegue annonce.');
  const execution = exigerVert((await executions({ branch: 'my-project', event: 'push' }, 'annonce.yml'))[0], "l'annonce");
  return journal(execution);
}
const actionsPrises = (texte) => [...new Set([...texte.matchAll(/Download action repository '([^']+)'/g)].map((m) => m[1]))];
const fixee = (action) => /@(v?\d+(\.\d+)*|[0-9a-f]{40})$/.test(action);

export const checks = avecIndice('securite', 'reperer', [
  distant({
    id: 'droits-reduits',
    label: "l'annonce tourne encore, et GitHub ne lui donne plus aucun droit d'écriture",
    run: async () => {
      const texte = await annonce();
      assert(/Du nouveau à Valmorin/.test(texte), "Attendu : l'annonce est toujours faite. Constaté : elle n'apparaît plus dans le journal.");
      const droits = /GITHUB_TOKEN Permissions([\s\S]*?)##\[endgroup\]/.exec(texte)?.[1] ?? '';
      const ecriture = [...droits.matchAll(/(\w+): write/g)].map((m) => m[1]);
      assert(ecriture.length === 0, `Attendu : aucun droit d'écriture. Constaté : ${ecriture.length} (${ecriture.slice(0, 4).join(', ')}${ecriture.length > 4 ? '…' : ''}). De quoi ce workflow a-t-il besoin pour lire le titre d'un commit ?`);
    }
  }),
  distant({
    id: 'actions-fixees',
    label: 'aucun de tes deux workflows ne prend une action « dans son dernier état » : chacune a un numéro de version',
    run: async () => {
      const ci = await journal(await derniereSurPrincipale());
      const mobiles = [...actionsPrises(await annonce()), ...actionsPrises(ci)].filter((a) => !fixee(a));
      assert(mobiles.length === 0, `Attendu : des actions fixées à une version. Constaté : ${mobiles.join(', ')}. Qui décide de ce que ce nom désignera demain ?`);
    }
  })
]);

export const hints = [
  'Que veut dire « write-all » ? Et « @main », la prochaine fois que quelqu’un changera cette branche ?',
  "Lire le code suffit à annoncer un commit. Et l'action checkout est déjà dans ton autre workflow, avec un numéro.",
  'Dans annonce.yml : permissions: puis contents: read à la ligne, avec un retrait ; et uses: actions/checkout@v7. Branche, pull request, fusion.'
];

export const points = 100;
