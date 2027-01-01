import { assert } from '@othila-academy/lab';
import { distant, ghApi, ghApiOuRien, requireFork } from '../../shared/distant.mjs';
import { enService } from '../../shared/environnements.mjs';
import { derniereSurPrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { exigerImage } from '../../shared/registre.mjs';

export const title = "Passer en production, sur accord";
export const explain = "Ce que tu viens de faire, est-ce de la livraison continue ou du déploiement continu ? Que faudrait-il changer pour passer à l'autre ?";
export const instructions = `La production sert les habitants : personne n'y arrive sans qu'un humain ait dit oui.

1. Sur GitHub, dans ton dépôt : Settings > Environments > New environment, nommé production. Coche « Required reviewers »,
   ajoute-toi, et enregistre.

2. Dans ci.yml, un troisième job, production. Il attend publier (needs) et porte environment: production : c'est cette ligne
   qui fait attendre l'accord. Il a le droit packages: write. Ses étapes : la connexion au registre (la même que dans publier),
   puis une seule commande, qui pose l'étiquette production sur l'image déjà publiée, sans la reconstruire :
     image="ghcr.io/\${GITHUB_REPOSITORY,,}"
     docker buildx imagetools create --prefer-index=false -t "$image:production" "$image:$GITHUB_SHA"

3. Fusionne. Regarde d'abord la version en test, puis donne ton accord dans l'onglet Actions (« Review deployments »). La
   production arrive sur http://127.0.0.1:18082.

À expliquer (npx lab submit) : ce que tu viens de faire, est-ce de la livraison continue ou du déploiement continu ? Que faudrait-il changer pour passer à l'autre ?`;

export const prediction = {
  promptId: 'cicd-deploiement-accord-attente',
  question: 'Tu as fusionné, et tu ne donnes pas ton accord. Que se passe-t-il ?',
  choices: ['la version part quand même en production', 'elle est en test, et la production ne bouge pas', "rien n'est déployé nulle part"],
  expected: 'elle est en test, et la production ne bouge pas'
};

export const checks = avecIndice('deploiement', 'accord', [
  distant({
    id: 'accord-exige',
    label: "l'environnement production de ton dépôt exige l'accord de quelqu'un",
    run: async () => {
      const env = await ghApiOuRien(`/repos/${await requireFork()}/environments/production`);
      assert(env, 'Attendu : un environnement nommé production dans les réglages de ton dépôt. Constaté : aucun.');
      assert((env.protection_rules ?? []).some((r) => r.type === 'required_reviewers'), "Attendu : « Required reviewers » coché, avec ton compte. Constaté : personne à qui demander. As-tu enregistré (« Save protection rules ») ?");
    }
  }),
  distant({
    id: 'accord-donne',
    label: 'la dernière version de my-project a reçu ton accord',
    run: async () => {
      const execution = await derniereSurPrincipale();
      assert(execution, 'Attendu : une exécution sur my-project. Constaté : aucune.');
      const accords = await ghApi(`/repos/${await requireFork()}/actions/runs/${execution.id}/approvals`);
      assert(accords.some((a) => a.state === 'approved' && a.environments.some((e) => e.name === 'production')), `Attendu : ton accord pour la production. Constaté : ${execution.status === 'waiting' ? "la version l'attend, dans l'onglet Actions." : execution.status === 'completed' ? "aucun accord n'a été demandé. Le job production porte-t-il environment: production ?" : 'le pipeline tourne encore.'}`);
    }
  }),
  distant({
    id: 'meme-image',
    label: "test et production tournent sur ton poste, avec exactement la même image",
    run: async () => {
      const [test, production] = [await enService('test'), await enService('production')];
      const { condensat } = await exigerImage('production', 'Le job production a-t-il posé cette étiquette ?');
      assert(production.condensat === condensat, `Attendu : la production sert l'image que désigne l'étiquette production. Constaté : une autre (commit ${production.commit?.slice(0, 7)}). usine suivre tourne-t-elle toujours ?`);
      assert(test.condensat === production.condensat, `Attendu : la même image dans les deux environnements. Constaté : ${test.commit === production.commit ? "deux images différentes du même commit. L'une a-t-elle été reconstruite ?" : `test sert ${test.commit?.slice(0, 7)}, la production ${production.commit?.slice(0, 7)}. Une version attend-elle ton accord ?`}`);
    }
  })
]);

export const hints = [
  'Dans ton pipeline, quelle ligne dit qu’un job attend un autre job ? Et laquelle le fait attendre une personne ?',
  "environment: production relie le job à l'environnement créé dans les réglages, et donc à sa règle. Si l'accord n'est jamais demandé, c'est que le nom diffère, ou que la règle n'est pas enregistrée.",
  'production: needs: publier ; runs-on: ubuntu-24.04 ; environment: production ; permissions: packages: write ; steps: l’étape « Connexion au registre » de plomberie.yml, puis run: | avec les deux lignes de la consigne.'
];

export const points = 125;
