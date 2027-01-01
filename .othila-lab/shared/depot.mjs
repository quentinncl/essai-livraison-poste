// Le dépôt de l'étudiant vu d'un check : son historique local, et sa pull request sur GitHub.
import { assert } from '@othila-academy/lab';
import { ghApi, ghApiOuRien, requireFork } from './distant.mjs';
import { ROOT, run } from './run.mjs';

export const PRINCIPALE = 'my-project'; // la branche principale du projet, créée par lab init
export const BRANCHE = 'tilleuls';
export const COLLEGUE = 'camille.roy@valmorin.example'; // signe les commits de « usine collegue »
// Ce que Camille pousse, un passage par lab : le titre de ses commits, le même que dans usine.d/collegue.sh.
export const SUJETS = {
  tilleuls: 'Déplace Les Tilleuls à Saint-Aubin-sur-Morin',
  cartes: 'Accepte les numéros de carte en minuscules',
  duree: 'Rend réglable la durée de mise de côté',
  chiffre: 'Chiffre les échanges avec la base',
  annonce: 'Annonce chaque nouveauté aux médiathèques',
  dates: 'Donne la date de retrait en toutes lettres',
  parcours: "Teste le parcours d'un habitant dans chaque médiathèque"
};

export async function git(...args) {
  const r = await run('git', args, { timeout: 15000 });
  return { ok: r.code === 0, out: r.stdout.trim(), err: r.stderr.trim() };
}

// Le commit du collègue, s'il est dans l'historique de cette référence.
export async function commitDuCollegue(ref = 'HEAD', sujet = SUJETS.tilleuls) {
  const { out } = await git('log', '--format=%H %ae %s', ref);
  return out.split('\n').find((l) => l.endsWith(` ${COLLEGUE} ${sujet}`))?.split(' ')[0] ?? null;
}

// Tous les tests de l'application passent, et ce sont ceux de la référence : aucun n'a été modifié ni retiré.
export async function exigerTestsVerts(reference) {
  assert((await git('diff', '--quiet', reference, '--', 'app/test')).ok, `Attendu : les tests d'origine. Constaté : app/test a changé. git checkout ${reference.slice(0, 7)} -- app/test les remet.`);
  const r = await run('node', ['--test', '--test-reporter=tap', 'test/**/*.test.js'], { cwd: `${ROOT}app`, timeout: 60000 });
  const sortie = `${r.stdout}\n${r.stderr}`;
  const manque = /Cannot find package '([^']+)'/.exec(sortie)?.[1];
  assert(!manque, `Attendu : tous les tests passent. Constaté : il manque le paquet « ${manque} ». Lance npm ci dans app/.`);
  const rates = Number(/^# fail (\d+)/m.exec(sortie)?.[1] ?? (r.code === 0 ? 0 : 1));
  const attendu = /^\s*expected: '?([^'\n]+)'?/m.exec(sortie)?.[1];
  const obtenu = /^\s*actual: '?([^'\n]+)'?/m.exec(sortie)?.[1];
  assert(rates === 0 && r.code === 0, `Attendu : tous les tests passent. Constaté : ${rates} échec(s)${attendu ? `, attendu ${attendu}, obtenu ${obtenu}` : ''}. Quelle partie du code donne cette valeur ?`);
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
