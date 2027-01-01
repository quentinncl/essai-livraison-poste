// Le registre d'images du fork (ghcr.io), vu d'un check : lu directement, sans compte et sans rien télécharger.
import { assert } from '@othila-academy/lab';
import { HORS_LIGNE, requireFork } from './distant.mjs';

const INDEX = 'application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json';
const MANIFESTE = 'application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json';

export const nomImage = async () => `ghcr.io/${await requireFork()}`;

async function lire(chemin, accept) {
  const depot = await requireFork();
  const options = { signal: AbortSignal.timeout(12000) };
  try {
    const { token } = await (await fetch(`https://ghcr.io/token?scope=repository:${depot}:pull`, options)).json();
    return await fetch(`https://ghcr.io/v2/${depot}/${chemin}`, { ...options, headers: { authorization: `Bearer ${token}`, accept } });
  } catch {
    throw new Error(HORS_LIGNE);
  }
}

// Ce que désigne une étiquette : { condensat, reglages }, les réglages écrits dans l'image (ENV). null si elle n'existe pas,
// ou si le paquet est privé : sans compte, le registre ne fait pas la différence.
export async function imagePubliee(etiquette) {
  const reponse = await lire(`manifests/${etiquette}`, `${INDEX}, ${MANIFESTE}`);
  if (!reponse.ok) return null;
  const condensat = reponse.headers.get('docker-content-digest');
  let manifeste = await reponse.json();
  // Une image construite par GitHub arrive avec une attestation : l'index cite l'image et son attestation.
  if (manifeste.manifests) {
    const image = manifeste.manifests.find((m) => m.platform?.os === 'linux') ?? manifeste.manifests[0];
    manifeste = await (await lire(`manifests/${image.digest}`, MANIFESTE)).json();
  }
  const config = await (await lire(`blobs/${manifeste.config.digest}`, '*/*')).json();
  const reglages = Object.fromEntries((config.config?.Env ?? []).map((ligne) => [ligne.slice(0, ligne.indexOf('=')), ligne.slice(ligne.indexOf('=') + 1)]));
  return { condensat, reglages };
}

export async function exigerImage(etiquette, suite) {
  const image = await imagePubliee(etiquette);
  const court = /^[0-9a-f]{40}$/.test(etiquette) ? `${etiquette.slice(0, 7)}…` : etiquette;
  assert(image, `Attendu : ${await nomImage()}:${court} dans le registre. Constaté : introuvable sans compte. ${suite ?? "Le job de publication est-il vert ? Si oui, le paquet est-il public (ton profil GitHub, onglet Packages) ?"}`);
  return image;
}
