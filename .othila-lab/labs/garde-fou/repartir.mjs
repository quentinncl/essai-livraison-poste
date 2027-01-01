import { assert } from '@othila-academy/lab';
import { commitDuCollegue, PRINCIPALE, SUJETS } from '../../shared/depot.mjs';
import { distant, ghApi, ghApiOuRien, requireFork } from '../../shared/distant.mjs';
import { enService } from '../../shared/environnements.mjs';
import { executions, exigerVert, resultatsDuPoste, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';

export const title = 'Corriger, sans urgence';
export const explain = "Qu'est-ce qui protège la production maintenant, et qu'est-ce qui pourrait encore passer au travers ?";
export const instructions = `Les habitants sont servis, et rien de cassé ne peut plus passer : tu as le temps de chercher.

Relis la raison que donne http://127.0.0.1:18081/ready, et retrouve dans l'historique le changement qui l'explique (git log,
git show). L'idée de Camille était bonne, mais la base de Valmorin ne sait pas encore faire ça. Retire ce changement, sur une
branche, et mène ta correction jusqu'en production.

À expliquer (npx lab submit) : qu'est-ce qui protège la production maintenant, et qu'est-ce qui pourrait encore passer au travers ?`;

export const checks = avecIndice('garde-fou', 'repartir', [
  distant({
    id: 'corrigee-en-production',
    label: `la dernière version de ${PRINCIPALE} est prête, et elle tourne en production`,
    run: async () => {
      const sha = await teteDePrincipale();
      assert(await commitDuCollegue('FETCH_HEAD', SUJETS.chiffre), 'Attendu : le travail de Camille dans l’historique de my-project. Constaté : absent. Reprends à l’étape revenir.');
      const [execution] = await executions({ head_sha: sha, event: 'push' });
      if (execution?.status === 'waiting') throw new Error("Attendu : la correction en production. Constaté : elle attend ton accord, dans l'onglet Actions. L'as-tu regardée en test ?");
      exigerVert(execution, `le dernier commit de ${PRINCIPALE}`);
      const { commit } = await enService('production');
      assert(commit === sha, `Attendu : le commit ${sha.slice(0, 7)} en production. Constaté : ${commit?.slice(0, 7)}. usine suivre tourne-t-elle toujours ?`);
    }
  }),
  distant({
    id: 'garde-fou-en-place',
    label: "GitHub n'a demandé ton accord qu'après le résultat du test",
    run: async () => {
      const sha = await teteDePrincipale();
      const { prete } = await resultatsDuPoste(sha);
      assert(prete?.etat === 'success', `Attendu : le commit ${sha.slice(0, 7)} prêt en test. Constaté : ${prete ? 'pas prêt' : 'aucun résultat écrit par ton poste'}.`);
      const demandes = await ghApi(`/repos/${await requireFork()}/deployments?environment=production&sha=${sha}`);
      const premiere = Math.min(...demandes.map((d) => new Date(d.created_at).getTime()));
      assert(premiere >= prete.le.getTime(), "Attendu : d'abord le résultat du test, puis la demande d'accord. Constaté : l'accord a été demandé avant. Ton garde-fou est-il toujours entre publier et production ?");
    }
  }),
  distant({
    id: 'incident-note',
    label: `l'incident est noté dans ${PRINCIPALE} : INCIDENTS.md`,
    run: async () => {
      const fichier = await ghApiOuRien(`/repos/${await requireFork()}/contents/INCIDENTS.md?ref=${PRINCIPALE}`);
      assert(fichier?.size > 0, `Attendu : INCIDENTS.md dans ${PRINCIPALE}. Constaté : ${fichier ? 'vide' : 'absent'}. Dans un mois, qui saura ce qui s'est passé ?`);
    }
  })
]);

export const hints = [
  'Quel mot de la raison donnée par /ready retrouves-tu dans un des derniers commits ?',
  'git log --oneline -5, puis git show <commit> : le changement de Camille tient en une ligne de app/src/db.js.',
  'git switch my-project ; git pull ; git switch -c sans-chiffrement ; git revert <commit de Camille> (ou efface la ligne ssl) ; push, pull request, fusion ; regarde la version en test, puis donne ton accord.'
];

export const points = 75;
