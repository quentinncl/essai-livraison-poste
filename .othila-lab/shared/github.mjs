// Le pipeline vu d'un check : ce que GitHub a réellement exécuté, et ce que dit son journal.
import { assert } from '@othila-academy/lab';
import { GH_ABSENT, ghApi, HORS_LIGNE, requireFork } from './distant.mjs';
import { git, PRINCIPALE } from './depot.mjs';
import { run } from './run.mjs';

export const WORKFLOW = 'ci.yml';

// Les dernières exécutions de ci.yml, de la plus récente à la plus ancienne. filtre : paramètres de l'API (head_sha, branch…).
export async function executions(filtre = {}) {
  const repo = await requireFork();
  const params = new URLSearchParams({ per_page: '30', ...filtre });
  try {
    return (await ghApi(`/repos/${repo}/actions/workflows/${WORKFLOW}/runs?${params}`)).workflow_runs;
  } catch (error) {
    if (error.status !== 404) throw error;
    throw new Error(`Attendu : un pipeline ${WORKFLOW} connu de GitHub. Constaté : aucun. L'as-tu poussé, dans .github/workflows/ ?`);
  }
}

// L'exécution est finie et réussie ; sinon, un message qui dit où elle en est.
export function exigerVert(execution, quoi) {
  assert(execution, `Attendu : une exécution pour ${quoi}. Constaté : aucune. As-tu poussé ? Que montre l'onglet Actions ?`);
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

// Le journal complet d'une exécution : celui de tous ses jobs, l'un après l'autre.
export async function journal(execution) {
  const repo = await requireFork();
  const { jobs } = await ghApi(`/repos/${repo}/actions/runs/${execution.id}/jobs`);
  const textes = [];
  for (const job of jobs) {
    const r = await run('gh', ['api', `/repos/${repo}/actions/jobs/${job.id}/logs`], { timeout: 20000 });
    if (/auth login|not logged/i.test(r.stderr)) throw new Error(GH_ABSENT);
    if (r.code !== 0 && /timeout|could not resolve/i.test(r.stderr)) throw new Error(HORS_LIGNE);
    textes.push(r.stdout);
  }
  return textes.join('\n');
}

// Ce que le journal dit des tests de l'application : { passes, echecs }, ou null s'il n'en parle pas.
export function testsDansLeJournal(texte) {
  const passes = /\bpass (\d+)\b/.exec(texte);
  const echecs = /\bfail (\d+)\b/.exec(texte);
  return passes ? { passes: Number(passes[1]), echecs: Number(echecs?.[1] ?? 0) } : null;
}
