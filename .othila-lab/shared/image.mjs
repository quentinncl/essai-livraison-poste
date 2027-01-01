// Ce qu'une image contient vraiment. Un fichier copié puis effacé reste dans la couche où il est entré : on ouvre donc
// toutes les couches, et pas seulement le système de fichiers final.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync, zstdDecompressSync } from 'node:zlib';
import { assert } from '@othila-academy/lab';
import { run, tail } from './run.mjs';

export async function inspectImage(ref) {
  const { code, stdout } = await run('docker', ['image', 'inspect', ref]);
  return code === 0 ? JSON.parse(stdout)[0] : null;
}

const unpack = (buffer) => {
  if (buffer[0] === 0x1f && buffer[1] === 0x8b) return gunzipSync(buffer);
  if (buffer.readUInt32LE?.(0) === 0xfd2fb528) return zstdDecompressSync(buffer);
  return buffer;
};

// Où ce texte se trouve-t-il ? null, 'couche' (un fichier), ou 'réglages' (ENV, ARG : ils se lisent sans rien ouvrir).
export async function chercher(ref, texte) {
  const dir = mkdtempSync(path.join(tmpdir(), 'image-'));
  try {
    const archive = path.join(dir, 'image.tar');
    const saved = await run('docker', ['save', '-o', archive, ref], { timeout: 90000 });
    assert(saved.code === 0, `Impossible d'ouvrir l'image ${ref} : ${tail(saved.stderr, 1)}`);
    const contenu = path.join(dir, 'contenu');
    await run('mkdir', [contenu]);
    const extracted = await run('tar', ['-xf', archive, '-C', contenu], { timeout: 60000 });
    assert(extracted.code === 0, `Impossible de lire l'image ${ref} : ${tail(extracted.stderr, 1)}`);
    let trouve = null;
    for (const entry of readdirSync(contenu, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const raw = readFileSync(path.join(entry.parentPath, entry.name));
      if (raw.length < 4 || !unpack(raw).includes(texte)) continue;
      if (raw[0] === 0x7b) trouve ??= 'réglages'; // un document JSON : la configuration de l'image
      else return 'couche';
    }
    return trouve;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Les fichiers du projet qui ne servent pas à l'application en marche : outils de développement et tests.
export async function surplus(ref) {
  const find = "find / \\( -path /proc -o -path /sys -o -path /usr/local/lib \\) -prune -o \\( -path '*/node_modules/eslint' -o -name 'app.test.js' \\) -print 2>/dev/null";
  const r = await run('docker', ['run', '--rm', '--network', 'none', '--entrypoint', 'sh', ref, '-c', find], { timeout: 30000 });
  return r.stdout.split('\n').filter(Boolean);
}
