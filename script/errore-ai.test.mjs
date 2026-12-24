import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost as prova } from '../functions/api/try.js';
import { onRequestPost as audio } from '../functions/api/audio.js';
import { tipoErroreAI, QUOTA_FINITA, MODELLO_SPENTO } from './errore-ai.mjs';
import { CF_MODELLI, CF_SPENTI, ARENA_MODELLI } from './cf-modelli.mjs';
import { TESTI } from '../sorgente/testi.mjs';

const QUOTA = "4006: you have used up your daily free allocation of 10,000 neurons, please upgrade to Cloudflare's Workers Paid plan if you would like to continue usage.";
const SPENTO = '5028: @cf/qwen/qwen3-30b-a3b-fp8 was deprecated on 2026-11-20.';
const kv = () => { const m = new Map(); return { m, get: async (k) => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
const chiedi = (fn, env, corpo) => fn({ env, request: new Request('https://freellmarena.com/api/x', { method: 'POST', headers: { 'CF-Connecting-IP': '192.0.2.1' }, body: JSON.stringify(corpo) }) });
const domanda = { modello: CF_MODELLI[0].id, domanda: 'alfa beta gamma' };
const contate = (PROVA) => [...PROVA.m].filter(([k]) => k.startsWith('ip:')).map(([, v]) => v);

test('riconosce quota finita, modello spento e altri errori', () => {
  assert.equal(tipoErroreAI(new Error(QUOTA)), 'quota');
  assert.equal(tipoErroreAI(new Error('InferenceUpstreamError: ' + QUOTA)), 'quota');
  assert.equal(tipoErroreAI(new Error(SPENTO)), 'spento');
  assert.equal(tipoErroreAI(new Error('3040: Capacity temporarily exceeded')), 'altro');
  assert.equal(tipoErroreAI(undefined), 'altro');
});
test('Try it now a quota finita: messaggio giusto, domanda non contata, niente nuova chiamata', async () => {
  let chiamate = 0;
  const PROVA = kv(), env = { PROVA, AI: { run: async () => { chiamate++; throw new Error(QUOTA); } } };
  for (let i = 0; i < 2; i++) {
    const r = await chiedi(prova, env, domanda), d = await r.json();
    assert.equal(r.status, 429); assert.equal(d.errore, QUOTA_FINITA); assert.equal(d.rimaste, undefined);
  }
  assert.equal(chiamate, 1);
  assert.deepEqual(contate(PROVA), ['0']);
});
test('Try it now: modello spento 410, errore generico 502, risposta buona contata', async () => {
  let r = await chiedi(prova, { PROVA: kv(), AI: { run: async () => { throw new Error(SPENTO); } } }, domanda);
  assert.equal(r.status, 410); assert.equal((await r.json()).errore, MODELLO_SPENTO);
  r = await chiedi(prova, { PROVA: kv(), AI: { run: async () => { throw new Error('3007: timeout'); } } }, domanda);
  assert.equal(r.status, 502);
  const PROVA = kv();
  r = await chiedi(prova, { PROVA, AI: { run: async () => ({ response: 'ok', usage: { neurons: 5 } }) } }, domanda);
  assert.equal(r.status, 200); assert.deepEqual(contate(PROVA), ['1']);
});
test('audio: stessa regola', async () => {
  const r = await chiedi(audio, { PROVA: kv(), AI: { run: async () => { throw new Error(QUOTA); } } }, { tipo: 'tts', testo: 'alfa', lingua: 'en' });
  assert.equal(r.status, 429); assert.equal((await r.json()).errore, QUOTA_FINITA);
});
test('nessun modello spento fra quelli da provare o nei duelli; messaggi tradotti in ogni lingua', () => {
  const vivi = CF_MODELLI.map((m) => m.id);
  for (const s of CF_SPENTI) assert.ok(!vivi.includes(s.id) && !ARENA_MODELLI.includes(s.id), s.id);
  for (const id of ARENA_MODELLI) assert.ok(vivi.includes(id), id);
  assert.equal(TESTI.en.sQuotaFinita, QUOTA_FINITA);
  assert.equal(TESTI.en.sModelloSpento, MODELLO_SPENTO);
  for (const l of Object.keys(TESTI)) assert.ok(TESTI[l].sQuotaFinita && TESTI[l].sModelloSpento, l);
});
