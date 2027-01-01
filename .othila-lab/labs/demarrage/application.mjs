import { assert } from '@othila-academy/lab';
import { avecIndice } from '../../shared/indice.mjs';
import { ROOT, run, tail } from '../../shared/run.mjs';

export const title = "Lancer l'application à la main";
export const explain = "Qu'a-t-il fallu sur ton poste avant que l'application démarre ?";
export const instructions = `Lance l'application comme le fait ton équipe aujourd'hui. Tout est dans app/README.md :
  cd app
  npm ci
  npm start
Dans un second terminal, demande-lui si elle est vivante, puis si elle est prête :
  curl http://127.0.0.1:8080/health
  curl http://127.0.0.1:8080/ready
Lis la raison qu'elle donne. Arrête-la ensuite avec Ctrl-C, et reviens à la racine du dépôt (cd ..).

À expliquer (npx lab submit) : qu'a-t-il fallu sur ton poste avant que l'application démarre ?`;

// On démarre l'application à part, sur un port libre : le check ne dépend pas d'un terminal resté ouvert.
const DEMARRE = `const { spawn } = await import('node:child_process');
const app = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: '0', DB_HOST: '', SHUTDOWN_DELAY_MS: '0' } });
let sortie = '';
app.stderr.on('data', (d) => { sortie += d; });
app.stdout.on('data', async (d) => {
  const port = /"port":(\\d+)/.exec(String(d))?.[1];
  if (!port) return;
  const r = await fetch('http://127.0.0.1:' + port + '/health');
  app.kill();
  process.exit(r.ok ? 0 : 1);
});
app.on('exit', () => { console.error(sortie); process.exit(1); });`;

export const checks = avecIndice('demarrage', 'application', [
  {
    id: 'application-demarre',
    label: "l'application démarre depuis app/ et répond sur /health",
    run: async () => {
      const r = await run('node', ['--input-type=module', '-e', DEMARRE], { cwd: `${ROOT}app`, timeout: 15000 });
      const manque = /Cannot find package '([^']+)'/.exec(r.stderr)?.[1];
      assert(!manque, `Attendu : une application qui démarre. Constaté : il lui manque le paquet « ${manque} ». Quelle commande installe ses dépendances ?`);
      assert(r.code === 0, `Attendu : une application qui démarre. Constaté : ${tail(r.stderr, 2) || 'aucune réponse'}.`);
    }
  }
]);

export const hints = [
  'Que dit le README de app/ à propos des dépendances ?',
  "npm ci installe ce que liste package-lock.json ; npm start lance le service. Les deux se tapent dans app/.",
  'cd app ; npm ci ; npm start ; puis, dans un autre terminal, curl http://127.0.0.1:8080/health.'
];

export const points = 10;
