import { assert } from '@othila-academy/lab';
import { DOCKER_DOWN, dockerOk } from '../../shared/docker.mjs';
import { distant, ghApi, poste } from '../../shared/distant.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { run } from '../../shared/run.mjs';

export const title = 'Vérifier le poste';
export const explain = "usine doctor affiche des lignes ✓, ⚠ et ✗. Qu'est-ce qui distingue un avertissement d'une erreur ?";
export const instructions = `Dans le terminal du devcontainer (VS Code, « Terminal > Nouveau terminal ») :
  usine pull           télécharge les images du cours, si ce n'est pas déjà fait
  usine doctor
Chaque ligne ✗ est suivie d'un geste (→). Corrige jusqu'à lire « poste prêt ». Les lignes ⚠ sur GitHub et l'identité Git
se règlent ainsi, une fois par environnement :
  gh auth login        (GitHub.com, HTTPS, « Login with a web browser »)
  git config --global user.name "Prénom Nom" ; git config --global user.email "toi@exemple.fr"
Si ton poste reste rouge plus de 10 minutes, appelle : on passe par GitHub Codespaces ou un binôme.

À expliquer (npx lab submit) : qu'est-ce qui distingue un avertissement d'une erreur dans usine doctor ?`;

export const checks = avecIndice('demarrage', 'poste', [
  {
    id: 'docker-repond',
    label: 'Docker répond depuis le devcontainer',
    passesOnStart: true,
    run: async () => assert(await dockerOk(), DOCKER_DOWN)
  },
  poste({
    id: 'identite-git',
    label: 'Git connaît ton nom et ton e-mail : ils signeront tes commits',
    run: async () => {
      const lire = async (cle) => (await run('git', ['config', cle])).stdout.trim();
      const manque = [!(await lire('user.name')) && 'le nom', !(await lire('user.email')) && "l'e-mail"].filter(Boolean);
      assert(manque.length === 0, `Attendu : un nom et un e-mail réglés dans Git. Constaté : il manque ${manque.join(' et ')}. Sans eux, lab init échoue. Relis les deux lignes git config de la consigne.`);
    }
  }),
  distant({
    id: 'gh-connecte',
    label: 'gh est connecté à ton compte GitHub',
    run: async () => {
      const user = await ghApi('/user');
      assert(user?.login, 'Attendu : gh connecté à un compte. Constaté : aucun compte. Lance gh auth login.');
    }
  })
]);

export const hints = [
  'Que dit la dernière ligne de usine doctor ? Chaque ✗ est suivie de son remède (→).',
  'Docker Desktop doit être lancé sur ton poste ; gh auth login se fait dans le terminal du devcontainer.',
  'Docker Desktop lancé, usine doctor, puis les deux git config --global de la consigne avec ton nom et ton e-mail, et gh auth login (GitHub.com, HTTPS, navigateur).'
];

export const points = 10;
