import { existsSync } from 'node:fs';
import { assert } from '@othila-academy/lab';
import { git, PRINCIPALE } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { inspect } from '../../shared/docker.mjs';
import { enService, fichierDe, reglagesDe } from '../../shared/environnements.mjs';
import { teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run, tail } from '../../shared/run.mjs';

const SECRET = 'environnements/production.secret.env';
const BASE = 'valmorin-production-db';
const ANCIEN = ['lab', 'production', 'password'].join('-');

export const title = 'Remplacer un secret qui a fui';
export const explain = 'Tu as effacé le secret du fichier. Pourquoi est-ce que ça ne suffit pas ?';
export const instructions = `Le mot de passe de la base de production est dans ${fichierDe('production')}, sur un dépôt public. Cherche-le aussi dans le passé :
  git log --oneline -S ${ANCIEN}
Il a fui : un autre doit prendre sa place. Choisis un mot de passe de LAB, et fais dans cet ordre, en regardant usine suivre :

1. La base l'adopte :
     docker exec ${BASE} psql -U reservations -c "ALTER ROLE reservations PASSWORD '<nouveau>'"
2. Git ne doit jamais voir le nouveau : ajoute la ligne environnements/*.secret.env à .gitignore. Puis crée
   ${SECRET}, avec une seule ligne, DB_PASSWORD=<nouveau>. usine suivre lit ce fichier en plus de l'autre.
3. Retire la ligne DB_PASSWORD de ${fichierDe('production')}. Commite, pull request, fusion.

À expliquer (npx lab submit) : tu as effacé le secret du fichier. Pourquoi est-ce que ça ne suffit pas ?`;

export const prediction = {
  promptId: 'cicd-securite-secret-historique',
  question: "Tu effaces le mot de passe du fichier, et tu pousses. Quelqu'un qui clone ton dépôt demain peut-il encore le lire ?",
  choices: ['oui', 'non'],
  expected: 'oui'
};

// La base accepte-t-elle ce mot de passe ? On frappe à sa porte depuis un autre conteneur, comme le ferait l'application.
async function accepte(motDePasse) {
  const info = await inspect(BASE);
  assert(info?.State.Running, `Attendu : ${BASE} en marche. Constaté : ${info ? 'arrêtée' : 'absente'}. Relance usine suivre.`);
  const r = await run('docker', ['run', '--rm', '--network', 'valmorin', '-e', `PGPASSWORD=${motDePasse}`, 'postgres:18-alpine', 'psql', '-h', BASE, '-U', 'reservations', '-tAc', 'select 1'], { timeout: 25000 });
  if (r.code === 0) return true;
  assert(/password authentication failed/.test(r.stderr), `La base ne répond pas comme prévu : ${tail(r.stderr, 1)}`);
  return false;
}
const actuel = (production) => production.reglages.findLast((l) => l.startsWith('DB_PASSWORD='))?.slice('DB_PASSWORD='.length);

export const checks = avecIndice('securite', 'secret', [
  distant({
    id: 'ancien-refuse',
    label: "la base de production refuse l'ancien mot de passe",
    run: async () => {
      assert(!(await accepte(ANCIEN)), `Attendu : ${ANCIEN} refusé. Constaté : il ouvre encore la base, et il est dans ton historique. Qui décide du mot de passe d'une base ?`);
    }
  }),
  distant({
    id: 'nouveau-en-service',
    label: 'la production marche avec le nouveau mot de passe',
    run: async () => {
      const nouveau = actuel(await enService('production'));
      assert(nouveau && nouveau !== ANCIEN, `Attendu : la production lancée avec un autre mot de passe. Constaté : ${nouveau ? "toujours l'ancien" : 'aucun'}. Quels fichiers lit usine suivre ?`);
      assert(await accepte(nouveau), 'Attendu : la base accepte le mot de passe de la production. Constaté : refusé.');
    }
  }),
  {
    id: 'hors-de-git',
    label: `les mots de passe de production ne sont plus dans les fichiers que Git suit, et ${SECRET} est ignoré`,
    run: async () => {
      assert(!('DB_PASSWORD' in reglagesDe('production')), `Attendu : ${fichierDe('production')} sans mot de passe. Constaté : DB_PASSWORD y est encore.`);
      assert((await git('check-ignore', '-q', SECRET)).ok, `Attendu : ${SECRET} ignoré par Git. Constaté : Git le suivrait. Que dit git status ?`);
      assert(!(await git('ls-files', SECRET)).out, `Attendu : ${SECRET} hors du dépôt. Constaté : il est déjà suivi. git rm --cached ${SECRET}`);
    }
  },
  distant({
    id: 'jamais-pousse',
    label: 'le nouveau mot de passe n’a jamais été commité, et le changement est dans my-project',
    run: async () => {
      const sha = await teteDePrincipale();
      const publie = (await git('show', `${sha}:${fichierDe('production')}`)).out;
      assert(!/^DB_PASSWORD=/m.test(publie), `Attendu : ${fichierDe('production')} sans mot de passe dans ${PRINCIPALE}, sur GitHub. Constaté : il y est encore. Ta pull request est-elle fusionnée ?`);
      assert(existsSync(`${ROOT}${SECRET}`), `Attendu : ${SECRET} sur ton poste. Constaté : absent.`);
      const nouveau = reglagesDe('production.secret').DB_PASSWORD;
      assert(nouveau, `Attendu : DB_PASSWORD dans ${SECRET}. Constaté : absent.`);
      const { out } = await git('log', '--all', '--oneline', '-S', nouveau, '--', '.', ':(exclude).othila-lab');
      assert(!out, `Attendu : le nouveau mot de passe absent de l'historique. Constaté : commit ${out.split(' ')[0]}. Celui-là aussi est perdu : il en faut un autre.`);
    }
  })
]);

export const hints = [
  "L'ancien mot de passe ouvre-t-il encore la base ? Tant que oui, où qu'il soit écrit, qu'est-ce qu'il vaut ?",
  'Changer un fichier ne change pas la base. Trois endroits à traiter : la base, le poste (un fichier ignoré), le dépôt (plus rien).',
  "docker exec valmorin-production-db psql -U reservations -c \"ALTER ROLE reservations PASSWORD '<nouveau>'\" ; echo 'environnements/*.secret.env' >> .gitignore ; echo 'DB_PASSWORD=<nouveau>' > environnements/production.secret.env ; efface la ligne DB_PASSWORD de production.env ; branche, commit, pull request, fusion."
];

export const points = 125;
