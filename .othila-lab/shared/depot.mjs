// Le dépôt de l'étudiant vu d'un check : son historique local, et sa pull request sur GitHub.
import { assert } from '@othila-academy/lab';
import { ghApi, ghApiOuRien, requireFork } from './distant.mjs';
import { run } from './run.mjs';

export const PRINCIPALE = 'my-project'; // la branche principale du projet, créée par lab init
export const BRANCHE = 'tilleuls';
export const COLLEGUE = 'camille.roy@valmorin.example'; // signe les commits de « usine collegue »

export async function git(...args) {
  const r = await run('git', args, { timeout: 15000 });
  return { ok: r.code === 0, out: r.stdout.trim(), err: r.stderr.trim() };
}

// Le commit du collègue, s'il est dans l'historique de cette référence.
export async function commitDuCollegue(ref = 'HEAD') {
  const { out } = await git('log', '--format=%H %ae', ref);
  return out.split('\n').find((l) => l.endsWith(` ${COLLEGUE}`))?.split(' ')[0] ?? null;
}

// La pull request de la branche vers la branche principale, sur le fork : ouverte, ou déjà fusionnée. null s'il n'y en a pas.
export async function pullRequest() {
  const repo = await requireFork();
  const liste = await ghApi(`/repos/${repo}/pulls?state=all&base=${PRINCIPALE}&head=${repo.split('/')[0]}:${BRANCHE}`);
  return liste.find((p) => p.state === 'open') ?? liste.find((p) => p.merged_at) ?? null;
}

// Les commits que la branche apporte, d'après GitHub, sans les commits de fusion. Après la fusion de la pull request, la
// comparaison ne dirait plus rien : ce sont alors les commits de la pull request.
export async function commitsDeLaBranche() {
  const repo = await requireFork();
  const pr = await pullRequest();
  if (pr?.merged_at) return sansFusion(await ghApi(`/repos/${repo}/pulls/${pr.number}/commits`));
  const branche = await ghApiOuRien(`/repos/${repo}/branches/${BRANCHE}`);
  assert(branche, `Attendu : la branche ${BRANCHE} sur GitHub. Constaté : absente de ${repo}. Où en est git status ?`);
  return sansFusion((await ghApi(`/repos/${repo}/compare/${PRINCIPALE}...${BRANCHE}`)).commits);
}
const sansFusion = (commits) => commits.filter((c) => c.parents.length < 2 && c.commit.author.email !== COLLEGUE);
