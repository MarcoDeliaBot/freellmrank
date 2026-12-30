// 30/12/2026: weekly check of the news videos. 1 reserve plan and 3 "almost good" plans out of 27.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pianoPer } from './piano.mjs';
import { ordineScrittori, chiediModello, OPENROUTER } from '../bozze.mjs';
import { titoloCorto } from '../brag/titoli-yt.mjs';

const notizia = { nome: 'x', tipo: 'notizia', titolo: 'Rustyard launches a store for Rust apps', descr: 'Rustyard is a free store for Rust apps.', pubblicato: '2026-12-24',
  paragrafi: ['Rustyard is a free store for Rust apps that AI agents can control. It installs apps with one command and keeps them up to date.', 'The project is open source and runs on your computer. Every app is checked before it goes in the store.'], perche: ['People can find Rust apps in one place.'], fonti: [{ nome: 'GitHub', url: 'https://github.com/x/y' }] };
const punti = (voce) => ({ stampo: 'punti', etichetta: 'Facts', voce, dati: { titolo: 'The facts', punti: ['Free store', 'Open source'] } });
const titolo = { stampo: 'titolo', etichetta: 'AI news', voce: 'Rustyard is a free store for Rust apps that AI agents can control.', dati: { testo: 'Free store for Rust apps', sopra: 'AI news' } };

test('one leftover scene with nothing removed never beats a usable plan with three scenes', async () => {
  const buono = { scene: [titolo, punti('Rustyard installs apps with one command and keeps them up to date. It is a free store and it is open source.'), punti('The project is open source and runs on your computer. Every app is checked before it goes in the free store.'), punti('It costs 999 dollars and it was made by Napoleon in the city of Paris.')] };
  const povero = { scene: [titolo] };
  for (const ordine of [[buono, povero], [povero, buono]]) {
    let k = 0;
    const p = await pianoPer(notizia, { chiedi: async () => structuredClone(ordine[Math.min(k++, 1)]) });
    assert.equal(p.riserva, false, p.problemi.join('\n'));
    assert.equal(p.scene.length, 4);
  }
});

test('OpenRouter: only free versions, price locked at zero, absent without the secret', async () => {
  const prima = Object.fromEntries(['SCRITTORI', 'GROQ_KEY', 'BOZZE_KEY', 'SCRIVI_URL', 'OPENROUTER_KEY'].map((k) => [k, process.env[k]])), f = globalThis.fetch;
  try {
    for (const k of Object.keys(prima)) delete process.env[k];
    assert.deepEqual(ordineScrittori('video'), ['workers', 'groq', 'qwen', 'oss20', 'locale']);
    process.env.OPENROUTER_KEY = 'finta';
    assert.deepEqual(ordineScrittori('video', 2).slice(0, 3), ['glm', 'gemma', 'nemotron']);
    assert.deepEqual(ordineScrittori('bozze'), ['workers', 'groq', 'locale']);
    assert.ok(Object.values(OPENROUTER).every((m) => m.endsWith(':free')));
    const chiesti = [];
    globalThis.fetch = async (u, o) => { const c = JSON.parse(o.body); chiesti.push(c.model); assert.match(u, /^https:\/\/openrouter\.ai\/api\/v1\//); assert.deepEqual(c.provider.max_price, { prompt: 0, completion: 0 });
      return c.model.startsWith('z-ai') ? { ok: false, status: 429, headers: new Headers(), json: async () => ({ error: { message: 'limit' } }) } : { ok: true, status: 200, headers: new Headers(), json: async () => ({ choices: [{ message: { content: '{"scene":[]}' } }] }) }; };
    assert.deepEqual(await chiediModello([], { json: true, scopo: 'video' }), { scene: [] });
    assert.deepEqual(chiesti, [OPENROUTER.glm, OPENROUTER.gemma]);
  } finally { globalThis.fetch = f; for (const [k, v] of Object.entries(prima)) if (v == null) delete process.env[k]; else process.env[k] = v; }
});

test('YouTube titles never stop in the middle of a phrase', () => {
  assert.equal(titoloCorto('LiteLoaderCC releases open‑source plugin framework for Claude Desktop'), 'LiteLoaderCC releases open-source plugin framework');
  assert.equal(titoloCorto('Microsoft Research paper: Self-Managing Agent Teams Achieve Collective Intelligence'), 'Microsoft Research paper: Self-Managing Agent Teams');
});
