import { assert } from '@othila-academy/lab';
import { commitDuCollegue, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { enService } from '../../shared/environnements.mjs';
import { executions, jobsDe, misesEnProduction, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = 'Remettre la production debout';
export const explain = 'Pourquoi ne pas avoir corrigé le code en premier ?';
export const instructions = `Vendredi, 17 h. Camille a terminé, et aimerait que ça parte avant le week-end :
  usine collegue chiffre
Les tests sont verts. Donne ton accord dès que GitHub te le demande, sans regarder la version en test : c'est exactement ce qui
arrive un vendredi à 17 h.

Va voir la production : http://127.0.0.1:18082/ready. Note l'heure. Les habitants attendent : remets la production en service,
aussi vite que tu peux.

Crée ensuite INCIDENTS.md, à la racine du projet, avec trois lignes : l'heure de la panne, l'heure du retour, et qui s'en est
aperçu. Ne le commite pas encore.

À expliquer (npx lab submit) : pourquoi ne pas avoir corrigé le code en premier ?`;

export const prediction = {
  promptId: 'cicd-garde-fou-revenir-duree',
  question: "La production est en panne. Au plus vite, en combien de temps la version d'avant peut-elle revenir ?",
  choices: ["moins d'une minute", 'environ cinq minutes', 'un quart d’heure'],
  expected: "moins d'une minute"
};

const heure = (date) => date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// La panne : la première arrivée de la version de Camille en production, et la dernière version arrivée avant elle.
async function panne() {
  await teteDePrincipale();
  const camille = await commitDuCollegue('FETCH_HEAD', SUJETS.chiffre);
  assert(camille, 'Attendu : le travail de Camille dans my-project, sur GitHub. Constaté : absent. Lance usine collegue chiffre.');
  const mises = await misesEnProduction();
  const debut = mises.findLast((m) => m.sha === camille);
  assert(debut, "Attendu : la version de Camille arrivée en production. Constaté : elle n'y est jamais allée. As-tu donné ton accord, dans l'onglet Actions ?");
  const avant = mises.find((m) => m.le < debut.le);
  assert(avant, "Attendu : une version en production avant celle de Camille. Constaté : aucune. C'est l'étape accord du lab deploiement.");
  return { camille, debut: debut.le, avant: avant.sha };
}

export const checks = avecIndice('garde-fou', 'revenir', [
  distant({
    id: 'panne-vecue',
    label: 'la version de Camille est arrivée en production, et elle l’a cassée',
    run: async () => { await panne(); }
  }),
  distant({
    id: 'version-d-avant',
    label: "la production répond de nouveau, avec l'image qui tournait avant la panne",
    run: async () => {
      const { camille, debut, avant } = await panne();
      const production = await enService('production');
      assert(production.commit !== camille, 'Attendu : la version d’avant en production. Constaté : celle de Camille y est encore.');
      const plusRecente = (await misesEnProduction()).find((m) => m.sha === production.commit)?.le;
      assert(production.commit === avant, `Attendu : la version qui tournait avant la panne (commit ${avant.slice(0, 7)}). Constaté : le commit ${production.commit?.slice(0, 7)}${plusRecente > debut ? `, publié après la panne. Pendant qu'il se construisait, les habitants attendaient` : ''}. Une image qui marchait existe déjà : où est-elle ?`);
      const { condensat } = await exigerImage(avant);
      assert(production.condensat === condensat, `Attendu : l'image publiée pour le commit ${avant.slice(0, 7)}. Constaté : une autre image.`);
    }
  }),
  distant({
    id: 'rien-reconstruit',
    label: "le retour n'a rien reconstruit : aucun job de construction n'a tourné pour cette version depuis la panne",
    run: async () => {
      const { debut, avant } = await panne();
      const [execution] = await executions({ head_sha: avant, event: 'push' });
      assert(execution, `Attendu : l'exécution du commit ${avant.slice(0, 7)}. Constaté : GitHub ne la trouve plus.`);
      const apres = (await jobsDe(execution)).filter((j) => j.started_at && new Date(j.started_at) > debut);
      assert(apres.length <= 1, `Attendu : un seul job relancé, celui qui met en production. Constaté : ${apres.length} jobs (${apres.map((j) => j.name).join(', ')}), le premier à ${heure(new Date(apres[0]?.started_at ?? debut))}. L'image a été refaite, alors qu'elle existait. Peut-on relancer un seul job ?`);
    }
  })
]);

export const hints = [
  "La version d'avant marchait. Son image a-t-elle disparu ? Quel job l'avait mise en production ?",
  "Dans l'onglet Actions, l'exécution de la version d'avant est toujours là, avec ses trois jobs. L'un d'eux ne fait que déplacer l'étiquette production.",
  "Onglet Actions, workflow ci, l'exécution verte juste avant celle de Camille ; survole le job production, clique sur l'icône « Re-run this job », puis donne ton accord. Dans le terminal : gh run list, gh run view <exécution>, gh run rerun --job <numéro du job>."
];

export const points = 125;
