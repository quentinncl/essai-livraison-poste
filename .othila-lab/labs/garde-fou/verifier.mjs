import { assert } from '@othila-academy/lab';
import { commitDuCollegue, git, PRINCIPALE, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { enService } from '../../shared/environnements.mjs';
import { executions, misesEnProduction, resultatsDuPoste, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = "L'arrêter avant la production";
export const explain = "Les tests étaient verts et l'application était debout. Qu'est-ce qui n'allait pas, et qui l'a vu ?";
export const instructions = `La production tourne, mais my-project contient toujours la version de Camille : au prochain accord, tout recommence.

1. Interroge la version en test, toujours en panne : est-elle debout ? est-elle prête ?
     http://127.0.0.1:18081/health        http://127.0.0.1:18081/ready
   usine suivre a posé les deux mêmes questions, et écrit les réponses sur le commit, dans GitHub :
     gh api "repos/{owner}/{repo}/commits/${PRINCIPALE}/status" --jq '.statuses[] | .context + " : " + .state'

2. Sur une branche garde-fou, ajoute à ci.yml le job fourni dans .othila-lab/labs/garde-fou/attendre-test.yml. Choisis le
   résultat qu'il doit attendre, et branche-le au bon endroit : rien ne part en production avant lui. Ajoute INCIDENTS.md.

3. Ne touche pas au code de Camille : il sert d'essai. Pull request, fusion, et regarde la version s'arrêter toute seule.

À expliquer (npx lab submit) : les tests étaient verts et l'application était debout. Qu'est-ce qui n'allait pas, et qui l'a vu ?`;

export const prediction = {
  promptId: 'cicd-garde-fou-verifier-health',
  question: 'Avec la version de Camille, personne ne peut réserver. Que répond-elle sur /health ?',
  choices: ['que tout va bien', 'une erreur', 'rien du tout'],
  expected: 'que tout va bien'
};

// La dernière version de my-project, à condition qu'elle soit toujours en panne : c'est elle que le garde-fou doit arrêter.
async function versionEnPanne() {
  const sha = await teteDePrincipale();
  const camille = await commitDuCollegue('FETCH_HEAD', SUJETS.chiffre);
  assert(camille, 'Attendu : le travail de Camille dans my-project. Constaté : absent. Reprends à l’étape revenir.');
  assert(sha !== camille, "Attendu : ton garde-fou fusionné après la version de Camille. Constaté : rien de nouveau dans my-project. Ta pull request est-elle fusionnée ?");
  const { prete } = await resultatsDuPoste(sha);
  return { sha, camille, prete };
}

export const checks = avecIndice('garde-fou', 'verifier', [
  distant({
    id: 'version-arretee',
    label: "une version qui n'est pas prête en test s'arrête toute seule : GitHub ne te demande même pas ton accord",
    run: async () => {
      const { sha, prete } = await versionEnPanne();
      const court = sha.slice(0, 7);
      const [execution] = await executions({ head_sha: sha, event: 'push' });
      assert(execution, `Attendu : une exécution pour ${court}. Constaté : aucune. Que montre l'onglet Actions ?`);
      assert(execution.status !== 'waiting', `Attendu : le commit ${court} arrêté. Constaté : GitHub attend ton accord, comme si tout allait bien. Qu'attend le job production avant de partir, et que prouve le résultat que tu as choisi ?`);
      assert(execution.status === 'completed', `Attendu : une exécution terminée. Constaté : encore en cours. gh run watch, puis relance le check.`);
      assert(!(await misesEnProduction()).some((m) => m.sha === sha), `Attendu : le commit ${court} arrêté avant la production. Constaté : il y est arrivé, alors que personne ne peut réserver avec lui. Lequel des deux résultats ton job attend-il, et que prouve ce résultat ?`);
      assert(prete, `Attendu : le résultat du test sur le commit ${court}. Constaté : ton poste n'a rien écrit. usine suivre tourne-t-elle, et l'as-tu relancée ce matin ?`);
      assert(prete.etat === 'failure', `Attendu : la version de Camille, encore en panne. Constaté : le commit ${court} est prêt, il n'y a donc rien à arrêter. As-tu déjà corrigé le code ?`);
      assert(execution.conclusion === 'failure', `Attendu : une exécution en échec. Constaté : ${execution.conclusion}.`);
    }
  }),
  distant({
    id: 'production-intacte',
    label: 'la production n’a pas bougé, et elle est prête',
    run: async () => {
      const { sha, camille } = await versionEnPanne();
      const { commit } = await enService('production');
      assert(commit !== sha && commit !== camille, 'Attendu : la version d’avant en production. Constaté : une version en panne.');
      assert((await git('merge-base', '--is-ancestor', commit, camille)).ok, `Attendu : la version d'avant la panne. Constaté : le commit ${commit?.slice(0, 7)}, plus récent.`);
    }
  })
]);

export const hints = [
  'Un restaurant allumé est-il un restaurant qui peut te servir ? Laquelle des deux réponses de ton poste parle de la base ?',
  "Le job fourni attend publier, et il échoue quand le résultat est mauvais. Pour qu'il protège la production, c'est lui que production doit attendre.",
  'RESULTAT: poste/prete ; et dans le job production, needs: attendre-test à la place de needs: publier. Si le job dit « Aucun résultat », relance usine suivre, puis relance l’exécution.'
];

export const points = 125;
