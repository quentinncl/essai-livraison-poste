// Le parcours d'un habitant, dans chacune des six médiathèques : il regarde la liste, choisit un livre, le réserve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, SITES } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { createLogger } from '../src/log.js';

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// L'application, avec une base simulée qui accepte tout.
async function ouvrir() {
  const db = {
    check: async () => ({ ok: true }),
    query: async (texte, [carte, titre, site]) => ({ rows: [{ id: 1, numero_carte: carte, titre, site_id: site }] }),
    close: async () => {},
  };
  const app = createApp({ config: loadConfig({ SHUTDOWN_DELAY_MS: '0' }), log: createLogger({ write: () => {} }), db });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  return { app, adresse: `http://127.0.0.1:${app.server.address().port}` };
}

for (const site of SITES) {
  test(`un habitant réserve un livre : ${site.nom}`, async () => {
    const { app, adresse } = await ouvrir();
    const sites = await (await fetch(`${adresse}/api/sites`)).json();
    assert.ok(sites.some((s) => s.nom === site.nom));
    await pause(6000); // le temps que l'habitant choisisse son livre
    const body = JSON.stringify({ numero_carte: 'VAL000123', titre: 'Le Petit Prince', site_id: site.id });
    const reponse = await fetch(`${adresse}/api/reservations`, { method: 'POST', body });
    assert.equal(reponse.status, 201);
    assert.equal((await reponse.json()).site_id, site.id);
    await app.shutdown('test');
  });
}
