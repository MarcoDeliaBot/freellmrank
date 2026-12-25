// node --test script/radar-api-pagina.test.mjs
// In un file suo: il flusso radar-api.yml esegue radar-api.test.mjs senza installare le librerie della pagina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { unisci, conNostre, FILE_NOSTRE } from './radar-api.mjs';
import { preparaRadar, scheda as schedaPagina } from './sito/api-gratuite.mjs';

const nostre = JSON.parse(fs.readFileSync(FILE_NOSTRE, 'utf8'));
const altra = { id: 'a', nome: 'A', accessoFonte: 'account', gratis: 'permanente', openai: true, baseUrl: 'https://a.example/v1', limiti: {}, modelli: [{ id: 'm1', nome: 'M1', tipo: 'chat' }] };

test('la scheda di Experiential mostra la carta e i dati, anche se il radar riscrive il suo file', () => {
  const s = unisci(null, conNostre([altra], nostre.api), {}, '2026-12-25', { primaVolta: true });
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'radar-')), 'api.json');
  fs.writeFileSync(f, JSON.stringify(s));
  const r = preparaRadar(f, [], '2026-12-25');
  fs.rmSync(path.dirname(f), { recursive: true });
  const html = schedaPagina(r.visibili.find((a) => a.id === 'experiential'), '2026-12-25');
  assert.match(html, />Card required</);
  assert.match(html, />Uses your data</);
  assert.match(html, /\$1 hold/);
  assert.match(html, /experientiallabs\.ai\/privacy/);
  assert.match(html, /not tested with an account/);
  assert.doesNotMatch(schedaPagina(r.visibili.find((a) => a.id === 'a'), '2026-12-25'), /radar-avvisi|Uses your data/);
});
