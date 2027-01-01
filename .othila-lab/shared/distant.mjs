// Les checks qui parlent à GitHub (le compte, le fork, les pull requests), et ceux qui regardent le poste. Le rejeu n'a
// ni l'un ni l'autre : il les saute (USINE_REPLAY=1). Hors ligne, un seul message clair, jamais une trace obscure.
import { REPLAY, run } from './run.mjs';

export const COURSE = 'othila-academy/cicd-labs';
export const HORS_LIGNE = 'GitHub est injoignable : ce check a besoin du réseau. Vérifie ta connexion, puis relance le check.';
export const GH_ABSENT = "gh n'est pas connecté à GitHub : lance gh auth login (lab demarrage), puis relance le check.";
const OFFLINE = /could not resolve|connection refused|network is unreachable|timeout|i\/o timeout|no such host|EAI_AGAIN|ENOTFOUND|ETIMEDOUT/i;

const saute = ({ id, label, run: check }) => ({
  id,
  label,
  passesOnStart: REPLAY,
  run: async (ctx) => {
    if (REPLAY) return; // rejeu : compté comme non rejoué
    try {
      await check(ctx);
    } catch (error) {
      throw OFFLINE.test(error.message) ? new Error(HORS_LIGNE) : error;
    }
  }
});
export const distant = saute;
export const poste = saute;

// gh api <chemin>, décodé. Lève un message clair si gh n'est pas connecté ou si GitHub ne répond pas.
export async function ghApi(pathname, { timeout = 15000 } = {}) {
  const { code, stdout, stderr } = await run('gh', ['api', '-H', 'Accept: application/vnd.github+json', pathname], { timeout });
  if (code === 0) return JSON.parse(stdout || 'null');
  if (OFFLINE.test(stderr)) throw new Error(HORS_LIGNE);
  if (/auth login|not logged|authentication/i.test(stderr)) throw new Error(GH_ABSENT);
  const error = new Error(stderr.trim() || `gh api ${pathname} : code ${code}`);
  error.status = Number(/HTTP (\d{3})/.exec(stderr)?.[1] ?? 0);
  throw error;
}

// Comme ghApi, mais « introuvable » (404) rend null au lieu de lever.
export async function ghApiOuRien(pathname) {
  try {
    return await ghApi(pathname);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// propriétaire/dépôt d'une adresse GitHub ; null si ce n'en est pas une.
export const repoOf = (url) => /github\.com[:/]+([^/]+\/[^/]+?)(\.git)?\/?$/.exec(url ?? '')?.[1]?.toLowerCase() ?? null;

export async function remote(name) {
  const { code, stdout } = await run('git', ['remote', 'get-url', name]);
  return code === 0 ? stdout.trim() : null;
}

// Le fork de l'étudiant, d'après origin. Lève si origin est encore le dépôt du cours.
export async function requireFork() {
  const url = await remote('origin');
  const repo = repoOf(url);
  if (!repo || repo === COURSE) {
    throw new Error(`Attendu : origin pointe vers ton fork. Constaté : ${url ?? 'aucun origin'}. Lance gh repo fork --remote.`);
  }
  return repo;
}
