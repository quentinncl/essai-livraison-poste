import { existsSync, readFileSync } from 'node:fs';
import { assert } from '@othila-academy/lab';
import { poste } from '../../shared/distant.mjs';
import { dockerExec } from '../../shared/docker.mjs';
import { guichet, perdus, prets } from '../../shared/essaim.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT } from '../../shared/run.mjs';

const BILAN = `${ROOT}.othila-lab/local/habitants.json`;

export const title = 'En perdre un';
export const explain = "Qui a remplacé l'exemplaire manquant, et qu'ont vu les habitants pendant ce temps ?";
export const instructions = `1. Dans un terminal à part, fais réserver des habitants, et laisse-les faire :
     usine habitants
2. Dans un autre, choisis un des trois exemplaires, et supprime-le brutalement, comme le ferait une machine qui tombe :
     docker ps --filter name=valmorin_guichet
     docker rm -f <son nom>
3. N'y touche plus. Regarde, plusieurs fois de suite, pendant une minute :
     docker service ps valmorin_guichet
4. Reviens aux habitants, arrête-les avec Ctrl-C, et lis leur bilan.

Quand tu as fini le lab, usine essaim fin range tout.

À expliquer (npx lab submit) : qui a remplacé l'exemplaire manquant, et qu'ont vu les habitants pendant ce temps ?`;

export const prediction = {
  promptId: 'cicd-orchestration-perdre-combien',
  question: 'Tu supprimes un des trois exemplaires, et tu ne fais rien. Combien tournent une minute après ?',
  choices: ['deux', 'trois', 'aucun'],
  expected: 'trois'
};

export const checks = avecIndice('orchestration', 'perdre', [
  poste({
    id: 'remplace-tout-seul',
    label: 'un exemplaire a disparu, et trois tournent de nouveau, sans que tu en aies relancé un',
    run: async () => {
      const { demandes, exemplaires } = await guichet();
      assert(demandes === 3, `Attendu : toujours trois exemplaires demandés. Constaté : ${demandes}. Ici, on en perd un sans changer la demande.`);
      assert((await perdus()) > 0, 'Attendu : un exemplaire perdu. Constaté : aucun ne manque, et aucun n’a été remplacé. As-tu supprimé un conteneur ?');
      assert(exemplaires.length <= 3, `Attendu : trois conteneurs. Constaté : ${exemplaires.length}. L'un d'eux a-t-il été relancé à la main, alors que quelqu'un s'en chargeait déjà ?`);
      const { nombre } = await prets(exemplaires);
      assert(nombre === 3, `Attendu : trois exemplaires prêts. Constaté : ${nombre} pour l'instant. Laisse-lui quelques secondes, puis relance le check.`);
    }
  }),
  poste({
    id: 'rien-de-perdu',
    label: 'toutes les réservations promises aux habitants sont dans la base',
    run: async () => {
      assert(existsSync(BILAN), 'Attendu : le bilan des habitants. Constaté : aucun. Lance usine habitants, puis arrête-la avec Ctrl-C.');
      const { serie, promises, reprises } = JSON.parse(readFileSync(BILAN, 'utf8'));
      assert(reprises > 0 || promises >= 40, `Attendu : des habitants qui réservent pendant la perte. Constaté : ${promises} réservations, toutes passées du premier coup. Étaient-ils là quand l'exemplaire est tombé ?`);
      const r = await dockerExec('valmorin-production-db', ['psql', '-U', 'reservations', '-tAc', `select count(distinct titre) from reservation where titre like 'Essai ${String(serie).replace(/\D/g, '')} %'`]);
      assert(r.code === 0, 'Attendu : la base de production en marche. Constaté : elle ne répond pas. usine suivre tourne-t-elle ?');
      const gardees = Number(r.stdout.trim());
      assert(gardees >= promises, `Attendu : ${promises} réservations dans la base. Constaté : ${gardees}.`);
    }
  })
]);

export const hints = [
  'Compte les lignes de docker service ps avant et après. Laquelle est nouvelle, et depuis quand tourne-t-elle ?',
  'Tu as demandé trois exemplaires. Cette demande est toujours là, même quand un conteneur ne l’est plus.',
  'docker rm -f <un nom affiché par docker ps> pendant que usine habitants tourne ; attends dix secondes ; docker service ps valmorin_guichet montre l’ancien (Failed) et son remplaçant ; Ctrl-C dans le terminal des habitants.'
];

export const points = 100;
