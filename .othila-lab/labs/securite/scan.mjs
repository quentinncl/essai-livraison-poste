import { assert } from '@othila-academy/lab';
import { reserverAvecLeCode } from '../../shared/app.mjs';
import { commitDuCollegue, git, SUJETS } from '../../shared/depot.mjs';
import { distant } from '../../shared/distant.mjs';
import { derniereSurPrincipale, executions, exigerVert, journal, teteDePrincipale } from '../../shared/github.mjs';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run } from '../../shared/run.mjs';

export const title = 'Laisser un scan dire non';
export const explain = "Qu'est-ce qui est touché, est-ce que ça concerne Valmorin, et comment l'as-tu corrigé ?";
export const instructions = `L'application utilise du code que personne ici n'a écrit. npm connaît les failles publiées de chaque bibliothèque, et npm audit
les compare aux tiennes.

1. Dans app/, compare les deux, et demande-toi ce qui part vraiment en production :
     npm audit                    npm audit --omit=dev
2. Ajoute le scan au job verifier, après npm ci. Il doit arrêter le pipeline à partir d'une faille grave :
     npm audit --omit=dev --audit-level=high
   Fusionne : il est vert.
3. Camille améliore la réponse aux habitants : usine collegue dates. Le pipeline passe au rouge. Lis le rapport, et la page de
   chaque faille : que faut-il faire pour en être victime ? Regarde ensuite comment app/src/app.js se sert de la bibliothèque.
4. Corrige, en gardant l'idée de Camille (la date de retrait en toutes lettres) et le scan tel qu'il est.

À expliquer (npx lab submit) : qu'est-ce qui est touché, est-ce que ça concerne Valmorin, et comment l'as-tu corrigé ?`;

export const prediction = {
  promptId: 'cicd-securite-scan-tests',
  question: 'Camille ajoute une bibliothèque qui a une faille connue. Les tests de l’application vont-ils échouer ?',
  choices: ['oui', 'non'],
  expected: 'non'
};

// La commande de scan, telle que GitHub l'a lancée.
const commande = (texte) => /##\[group\]Run (npm audit[^\n]*)/.exec(texte)?.[1].trim() ?? null;
const NIVEAUX = ['info', 'low', 'moderate', 'high', 'critical'];
// Ce que la commande laisse passer : le niveau à partir duquel elle dit non, et si elle peut encore dire non.
const severite = (c) => NIVEAUX.indexOf(/--audit-level[= ](\w+)/.exec(c)?.[1] ?? 'low');

// Une exécution que le scan a arrêtée à cause de la bibliothèque de Camille.
async function bloquee() {
  await teteDePrincipale();
  const camille = await commitDuCollegue('FETCH_HEAD', SUJETS.dates);
  assert(camille, 'Attendu : le travail de Camille sur les dates dans my-project. Constaté : absent. Lance usine collegue dates.');
  const { out } = await git('show', '-s', '--format=%cI', camille);
  for (const execution of (await executions({ status: 'failure' })).filter((e) => new Date(e.created_at) >= new Date(out)).reverse()) {
    const texte = await journal(execution);
    if (commande(texte) && /Severity: high/.test(texte)) return { execution, commande: commande(texte) };
  }
  throw new Error("Attendu : une exécution arrêtée par le scan depuis le travail de Camille. Constaté : aucune. Ton pipeline lance-t-il npm audit, et que fait-il quand il trouve une faille grave ?");
}

export const checks = avecIndice('securite', 'scan', [
  distant({
    id: 'scan-a-bloque',
    label: 'ton scan a arrêté la version de Camille avant la publication',
    run: async () => { await bloquee(); }
  }),
  distant({
    id: 'faille-corrigee',
    label: "plus aucune faille grave dans ce qui part en production, et le pipeline est revenu au vert",
    run: async () => {
      await bloquee();
      const r = await run('npm', ['audit', '--omit=dev', '--audit-level=high', '--json'], { cwd: `${ROOT}app`, timeout: 30000 });
      const rapport = JSON.parse(r.stdout || '{}');
      assert(rapport.vulnerabilities, 'Le registre npm est injoignable : vérifie ta connexion, puis relance le check.');
      const graves = Object.values(rapport.vulnerabilities).filter((v) => NIVEAUX.indexOf(v.severity) >= 3).map((v) => v.name);
      assert(graves.length === 0, `Attendu : aucune faille grave. Constaté : ${graves.join(', ')}, d'après app/package-lock.json.`);
      exigerVert(await derniereSurPrincipale(), 'my-project');
    }
  }),
  distant({
    id: 'scan-aussi-strict',
    label: 'le scan est aussi strict que lorsqu’il a dit non',
    run: async () => {
      const avant = (await bloquee()).commande;
      const apres = commande(await journal(await derniereSurPrincipale()));
      assert(apres, 'Attendu : npm audit dans la dernière exécution. Constaté : il ne tourne plus. Une alarme débranchée ne sonne pas.');
      assert(!/\|\||;|&&/.test(apres) && severite(apres) <= severite(avant), `Attendu : un scan au moins aussi strict que « ${avant} ». Constaté : « ${apres} ». Qu'est-ce qui a changé : la faille, ou l'alarme ?`);
      const suivi = (await git('show', 'FETCH_HEAD:.github/workflows/ci.yml')).out;
      assert(!/continue-on-error:\s*true/.test(suivi), 'Attendu : un scan qui peut arrêter le pipeline. Constaté : continue-on-error, il ne dit plus jamais non.');
    }
  }),
  {
    id: 'idee-de-camille',
    label: "une réservation répond toujours avec la date de retrait en toutes lettres (« mardi 12 janvier »)",
    run: async () => {
      const { json } = await reserverAvecLeCode('VAL000123');
      assert(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) \d+(er)? [a-zéû]+/i.test(json?.retrait ?? ''), `Attendu : un champ retrait, en français. Constaté : ${json?.retrait ?? 'absent'}. As-tu récupéré le travail de Camille (git pull), et le gardes-tu ?`);
    }
  }
]);

export const hints = [
  'Le rapport nomme un paquet, des versions touchées, et un lien par faille. Ta version est-elle dans la liste ? Existe-t-il une version qui n’y est plus ?',
  'La faille n’est pas dans le code de Camille, mais dans la version de la bibliothèque. Changer de version suffit, si le reste marche encore.',
  'git switch my-project ; git pull ; git switch -c sans-faille ; cd app ; npm install moment@2.31.0 ; npm audit --omit=dev ; npm test ; puis commite package.json et package-lock.json, pull request, fusion. On peut aussi se passer de la bibliothèque : Intl.DateTimeFormat est dans Node.js.'
];

export const points = 125;
