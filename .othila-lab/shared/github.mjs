// Le pipeline vu d'un check : ce que GitHub a réellement exécuté, et ce que dit son journal.
import { assert } from '@othila-academy/lab';
import { GH_ABSENT, ghApi, HORS_LIGNE, requireFork } from './distant.mjs';
import { git, PRINCIPALE } from './depot.mjs';
import { run } from './run.mjs';

export const WORKFLOW = 'ci.yml';

// Les dernières exécutions d'un workflow (ci.yml par défaut), de la plus récente à la plus ancienne. filtre : paramètres de l'API (head_sha, branch…).
export async function executions(filtre = {}, workflow = WORKFLOW) {
  const repo = await requireFork();
  const params = new URLSearchParams({ per_page: '30', ...filtre });
  try {
    return (await ghApi(`/repos/${repo}/actions/workflows/${workflow}/runs?${params}`)).workflow_runs;
  } catch (error) {
    if (error.status !== 404) throw error;
    throw new Error(`Attendu : un pipeline ${workflow} connu de GitHub. Constaté : aucun. L'as-tu poussé, dans .github/workflows/ ?`);
  }
}

// L'exécution est finie et réussie ; sinon, un message qui dit où elle en est.
export function exigerVert(execution, quoi) {
  assert(execution, `Attendu : une exécution pour ${quoi}. Constaté : aucune. As-tu poussé ? Que montre l'onglet Actions ?`);
  assert(execution.status !== 'waiting', `Attendu : une exécution terminée pour ${quoi}. Constaté : elle attend ton accord, dans l'onglet Actions.`);
  assert(execution.status === 'completed', `Attendu : une exécution terminée pour ${quoi}. Constaté : encore en cours. gh run watch, puis relance le check.`);
  const relances = execution.run_attempt > 1 ? ` Tu l'as relancée ${execution.run_attempt - 1} fois, avec le même résultat.` : '';
  assert(execution.conclusion === 'success', `Attendu : une exécution réussie pour ${quoi}. Constaté : ${execution.conclusion === 'failure' ? 'un échec' : execution.conclusion}.${relances} Quelle est la première ligne rouge du journal ? gh run view ${execution.id} --log-failed`);
  return execution;
}

// La dernière exécution sur la branche principale.
export async function derniereSurPrincipale() {
  return (await executions({ branch: PRINCIPALE, event: 'push' }))[0];
}

// La dernière exécution sur le commit courant de l'étudiant.
export async function derniereSurMonCommit() {
  const sha = (await git('rev-parse', 'HEAD')).out;
  return { sha, execution: (await executions({ head_sha: sha }))[0] };
}

export async function jobsDe(execution) {
  return (await ghApi(`/repos/${await requireFork()}/actions/runs/${execution.id}/jobs?per_page=50`)).jobs;
}

// Le journal de chaque job d'une exécution : [{ job, texte }].
export async function journaux(execution) {
  const repo = await requireFork();
  return Promise.all((await jobsDe(execution)).map(async (job) => {
    const r = await run('gh', ['api', `/repos/${repo}/actions/jobs/${job.id}/logs`], { timeout: 20000 });
    if (/auth login|not logged/i.test(r.stderr)) throw new Error(GH_ABSENT);
    if (r.code !== 0 && /timeout|could not resolve/i.test(r.stderr)) throw new Error(HORS_LIGNE);
    return { job, texte: r.stdout };
  }));
}

// Le journal complet d'une exécution : celui de tous ses jobs, l'un après l'autre.
export const journal = async (execution) => (await journaux(execution)).map(({ texte }) => texte).join('\n');

// Les versions arrivées en production, de la plus récente à la plus ancienne : { sha, le }. GitHub note chaque demande ; ne
// comptent que celles qui ont abouti.
export async function misesEnProduction() {
  const repo = await requireFork();
  const demandes = await ghApi(`/repos/${repo}/deployments?environment=production&per_page=25`);
  const abouties = await Promise.all(demandes.map(async ({ id, sha, created_at: le }) => {
    const etats = await ghApi(`/repos/${repo}/deployments/${id}/statuses`);
    return etats.some((e) => e.state === 'success') ? { sha, le: new Date(le) } : null;
  }));
  return abouties.filter(Boolean);
}

// Ce que « usine suivre » a écrit sur un commit : { debout, prete }, chacun { etat, le } ou absent.
export async function resultatsDuPoste(sha) {
  const { statuses } = await ghApi(`/repos/${await requireFork()}/commits/${sha}/status`);
  const lire = (nom) => {
    const s = statuses.find((x) => x.context === `poste/${nom}`);
    return s && { etat: s.state, le: new Date(s.created_at) };
  };
  return { debout: lire('debout'), prete: lire('prete') };
}

// Le dernier commit de la branche principale, sur GitHub, avec le travail de Camille récupéré pour git log.
export async function teteDePrincipale() {
  await git('fetch', '-q', 'origin', PRINCIPALE);
  return (await ghApi(`/repos/${await requireFork()}/branches/${PRINCIPALE}`)).commit.sha;
}

// Ce que le journal dit des tests de l'application : { passes, echecs }, ou null s'il n'en parle pas.
export function testsDansLeJournal(texte) {
  const passes = /\bpass (\d+)\b/.exec(texte);
  const echecs = /\bfail (\d+)\b/.exec(texte);
  return passes ? { passes: Number(passes[1]), echecs: Number(echecs?.[1] ?? 0) } : null;
}
