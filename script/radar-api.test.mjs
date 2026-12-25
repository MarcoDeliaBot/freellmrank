// node --test script/radar-api.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { unisci, prova, daFonte, conNostre, FILE_NOSTRE } from './radar-api.mjs';

const scheda = (id) => ({ id, nome: id.toUpperCase(), openai: true, baseUrl: `https://${id}.example/v1`, modelli: [{ id: 'm1', tipo: 'chat' }] });

test('nasconde dopo 3 giorni di fila senza risposta e fa tornare quando risponde', () => {
  let s = unisci(null, [scheda('a')], {}, '2026-12-01', { primaVolta: true });
  for (const g of ['02', '03']) s = unisci(s, [scheda('a')], { a: { esito: 'ko' } }, `2026-12-${g}`);
  assert.equal(s.api[0].nascosto, null, 'due giorni non bastano');
  s = unisci(s, [scheda('a')], { a: { esito: 'ko' } }, '2026-12-04');
  assert.deepEqual(s.api[0].nascosto, { dal: '2026-12-04', motivo: 'ko' });
  s = unisci(s, [scheda('a')], { a: { esito: 'su', codice: 401 } }, '2026-12-05');
  assert.equal(s.api[0].nascosto, null);
  assert.deepEqual(s.cambi.map((c) => c.cosa), ['tornata', 'nascosta']);
});

test('una giornata storta non conta', () => {
  let s = unisci(null, [scheda('a')], {}, '2026-12-01', { primaVolta: true });
  for (const g of ['02', '03', '04']) s = unisci(s, [scheda('a')], { a: { esito: 'ko' } }, `2026-12-${g}`, { giornataStorta: true });
  assert.equal(s.api[0].giorniKo, 0);
  assert.equal(s.api[0].nascosto, null);
});

test('tolta dalla fonte: resta nascosta, torna se riappare', () => {
  let s = unisci(null, [scheda('a'), scheda('b')], {}, '2026-12-01', { primaVolta: true });
  s = unisci(s, [scheda('a')], {}, '2026-12-02');
  const b = s.api.find((x) => x.id === 'b');
  assert.equal(b.nascosto.motivo, 'fonte');
  s = unisci(s, [scheda('a'), scheda('b')], {}, '2026-12-03');
  assert.equal(s.api.find((x) => x.id === 'b').nascosto, null);
});

test('senza chiave: segnata quando risponde, tolta solo con 401/403', () => {
  let s = unisci(null, [scheda('a')], {}, '2026-12-01', { primaVolta: true });
  s = unisci(s, [scheda('a')], { a: { esito: 'ok', modello: 'm1' } }, '2026-12-02');
  assert.equal(s.api[0].senzaChiave.data, '2026-12-02');
  s = unisci(s, [scheda('a')], { a: { esito: 'su', codice: 429 } }, '2026-12-03');
  assert.ok(s.api[0].senzaChiave, 'un 429 è traffico');
  s = unisci(s, [scheda('a')], { a: { esito: 'su', codice: 401 } }, '2026-12-04');
  assert.equal(s.api[0].senzaChiave, null);
});

const risposta = (codice, corpo) => ({ status: codice, text: async () => JSON.stringify(corpo) });
test('prova: risposta senza chiave = ok; 401 = su; rete giù = ko', async () => {
  const ok = await prova(scheda('a'), async (url) => (url.endsWith('/models') ? risposta(401, {}) : risposta(200, { choices: [{ message: { content: 'ok' } }] })));
  assert.equal(ok.esito, 'ok');
  const su = await prova(scheda('a'), async () => risposta(401, { error: 'key' }));
  assert.equal(su.esito, 'su');
  const ko = await prova(scheda('a'), async () => { throw Object.assign(Error('fetch failed'), { cause: { code: 'ENOTFOUND' } }); });
  assert.equal(ko.esito, 'ko');
  assert.equal((await prova({ ...scheda('a'), baseUrl: 'https://x/{account_id}/v1' })).esito, 'np');
});

test('limite dichiarato dalla API (x-ratelimit-limit-year): letto, tenuto dopo un 429, tolto se sparisce', async () => {
  const conLimite = (codice, corpo, anno) => ({ status: codice, text: async () => JSON.stringify(corpo), headers: new Headers(anno ? { 'x-ratelimit-limit-year': String(anno) } : {}) });
  const ok = await prova(scheda('a'), async (url) => (url.endsWith('/models') ? conLimite(200, { data: [{ id: 'm1' }] }) : conLimite(200, { choices: [{ message: { content: 'ok' } }] }, 1)));
  assert.equal(ok.limiteAnno, 1);
  const senza = await prova(scheda('a'), async (url) => (url.endsWith('/models') ? conLimite(200, { data: [{ id: 'm1' }] }) : conLimite(200, { choices: [{ message: { content: 'ok' } }] })));
  assert.equal(senza.limiteAnno, null);
  let s = unisci(null, [scheda('a')], {}, '2026-12-01', { primaVolta: true });
  assert.equal(s.api[0].limiteMisurato, null);
  s = unisci(s, [scheda('a')], { a: ok }, '2026-12-02');
  assert.deepEqual(s.api[0].limiteMisurato, { data: '2026-12-02', anno: 1 });
  s = unisci(s, [scheda('a')], { a: { esito: 'su', codice: 429 } }, '2026-12-03');
  assert.deepEqual(s.api[0].limiteMisurato, { data: '2026-12-02', anno: 1 }, 'un 429 non cancella la misura');
  s = unisci(s, [scheda('a')], { a: senza }, '2026-12-04');
  assert.equal(s.api[0].limiteMisurato, null, 'se la API non lo dichiara più, non lo scriviamo');
});

test('daFonte: «no» di Free-LLM vuol dire senza carta, non senza account', () => {
  const a = daFonte({ slug: 'g', name: 'G', type: 'API', category: 'permanent', signup_requirement: 'no', models: [] });
  assert.equal(a.accessoFonte, 'account');
});

// ---- 25/12/2026: le voci scritte a mano (dati/api-nostre.json) ----
const nostre = JSON.parse(fs.readFileSync(FILE_NOSTRE, 'utf8'));

test('le nostre API sopravvivono al giro quotidiano, senza doppioni con Free-LLM', () => {
  const nostra = { ...scheda('n'), lettaDaNoi: { url: 'https://n.example', data: '2026-12-01' } };
  let s = unisci(null, [scheda('a')], {}, '2026-12-01', { primaVolta: true });
  s = unisci(s, conNostre([scheda('a')], [nostra]), {}, '2026-12-02');
  s = unisci(s, conNostre([scheda('a')], [nostra]), { n: { esito: 'su', codice: 401 } }, '2026-12-03');
  const n = s.api.find((x) => x.id === 'n');
  assert.equal(n.nascosto, null);
  assert.equal(n.primaVista, '2026-12-02');
  assert.equal(s.cambi.filter((c) => c.id === 'n' && c.cosa === 'nuova').length, 1, 'nuova una volta sola');
  // Free-LLM la aggiunge con un altro id ma lo stesso indirizzo: resta solo la nostra
  const doppia = { ...scheda('n-labs'), baseUrl: 'https://n.example/openai/v1' };
  assert.deepEqual(conNostre([scheda('a'), doppia], [nostra]).map((x) => x.id), ['a', 'n']);
});

test('ogni voce e ogni avviso scritto a mano ha pagina ufficiale e data', () => {
  const conFonte = (x) => /^https:\/\//.test(x.url) && /^\d{4}-\d\d-\d\d$/.test(x.data);
  for (const a of nostre.api) assert.ok(conFonte(a.lettaDaNoi), a.id);
  for (const [id, v] of Object.entries(nostre.avvisi)) for (const x of v) assert.ok(conFonte(x) && x.testo && x.titolo, id);
});
