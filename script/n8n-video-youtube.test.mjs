// Prove del flusso n8n «video su YouTube» (n8n/video-youtube.json): ordine della coda e link di iscrizione (24/11/2026).
// Il codice dei nodi gira qui con finti $() e memoria, come in n8n. Uso: node --test script/n8n-video-youtube.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const flusso = JSON.parse(fs.readFileSync(new URL('../n8n/video-youtube.json', import.meta.url), 'utf8'));
const codice = (nome) => flusso.nodes.find((n) => n.name === nome).parameters.jsCode;
const esegui = (nome, { nodi = {}, json = {}, memoria = {} }) => {
  const $ = (n) => ({ first: () => ({ json: nodi[n] }), all: () => nodi[n].map((j) => ({ json: j })) });
  return new Function('$', '$json', '$getWorkflowStaticData', codice(nome))($, json, () => memoria);
};
const ora = Date.now();
const fa = (giorni) => new Date(ora - giorni * 864e5).toISOString();
const rel = (tag, giorni) => ({ tag_name: tag, created_at: fa(giorni), assets: [{ name: 'v.mp4', browser_download_url: 'm' }, { name: 'v.json', browser_download_url: 'j' }] });
// sceglie un video alla volta, segnandolo come fatto, finché la coda è vuota
function ordine(release) {
  const memoria = {}, fuori = [];
  for (let i = 0; i < release.length; i++) {
    const r = esegui('Scegli il video da caricare', { nodi: { 'Leggi i video pronti su GitHub': release, 'Leggi i video già sul canale': {} }, memoria });
    if (!r.length) break;
    fuori.push(r[0].json.tag);
    memoria.fatti.push(r[0].json.tag);
    memoria.oggi = 0;
  }
  return fuori;
}

test('prima i modelli aperti recenti col loro Short, poi le prove, poi il resto', () => {
  const release = [
    rel('video-notizia-anthropic-ipo', 5),
    rel('video-breve-anthropic-ipo', 5),
    rel('video-notizia-deeptutor-local-tutor-modelli-gratis-2026-11-24', 4),
    rel('video-breve-deeptutor-local-tutor-modelli-gratis-2026-11-24', 4),
    rel('video-skill-teardown', 6),
    rel('video-modello-wemm-ecom-35b-a3b', 1),
    rel('video-nuovo-wemm-ecom-35b-a3b', 1),
    rel('video-modello-ernie-5.5-flash', 2),
    rel('video-nuovo-ernie-5.5-flash', 2),
    // un modello fatto più di 30 giorni fa non passa davanti (orologio spostato avanti di 10 giorni: «vecchio» ha 31 giorni)
    rel('video-modello-vecchio', 21),
  ];
  const vero = Date.now;
  Date.now = () => ora + 10 * 864e5;
  let fuori;
  try { fuori = ordine(release); } finally { Date.now = vero; }
  assert.deepEqual(fuori, [
    'video-modello-ernie-5.5-flash', 'video-nuovo-ernie-5.5-flash',
    'video-modello-wemm-ecom-35b-a3b', 'video-nuovo-wemm-ecom-35b-a3b',
    'video-skill-teardown',
    'video-notizia-deeptutor-local-tutor-modelli-gratis-2026-11-24', 'video-breve-deeptutor-local-tutor-modelli-gratis-2026-11-24',
    'video-modello-vecchio',
    'video-notizia-anthropic-ipo', 'video-breve-anthropic-ipo',
  ]);
});

test('il tetto del giorno resta 15', () => {
  assert.match(codice('Scegli il video da caricare'), /const TETTO = 15;/);
  const memoria = { giorno: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), oggi: 15 };
  assert.deepEqual(esegui('Scegli il video da caricare', { nodi: { 'Leggi i video pronti su GitHub': [rel('video-modello-x', 1)], 'Leggi i video già sul canale': {} }, memoria }), []);
});

const LINK = 'https://www.youtube.com/channel/UCaDO6FcvstiPM83lh5eH7_w?sub_confirmation=1';
const prepara = (info, memoria = {}) => esegui('Prepara la descrizione', { nodi: { 'Solo sul canale FreeLLMArena': { tag: 'video-x' }, 'Leggi i video già sul canale': {} }, json: info, memoria })[0].json;

test('link di iscrizione in prima riga, una volta sola', () => {
  const d = prepara({ titolo: 'T', descrizione: 'Prima riga\nSeconda' }).descrizione;
  assert.equal(d.split('\n')[0], LINK);
  assert.equal(d, `${LINK}\nPrima riga\nSeconda\n\n#FreeAI #LLM #AI`);
  // già presente (anche non in cima): resta uno solo, in cima
  const due = prepara({ titolo: 'T', descrizione: `Prima riga\n${LINK}` }).descrizione;
  assert.equal(due, `${LINK}\nPrima riga\n\n#FreeAI #LLM #AI`);
  // lo Short tiene anche il rimando al video lungo
  const s = prepara({ titolo: 'S', descrizione: 'Testo\nFull story: https://freellmarena.com/x', lungo: 'video-modello-x' }, { ids: { 'video-modello-x': 'ABC' } }).descrizione;
  assert.equal(s.split('\n')[0], LINK);
  assert.match(s, /^Full video: https:\/\/youtu\.be\/ABC$/m);
});

// 4/12/2026: proposte del 30/11 approvate da Marco
test('Short: niente #Shorts nel titolo, ma resta riconosciuto come Short', () => {
  const v = prepara({ titolo: 'Qwen4 runs on one GPU #Shorts', descrizione: 'X' });
  assert.equal(v.titolo, 'Qwen4 runs on one GPU');
  assert.equal(v.short, true);
  assert.equal(prepara({ titolo: 'Lungo', descrizione: 'X' }).short, false);
  // la miniatura non va agli Short
  assert.deepEqual(esegui('Serve la miniatura?', { nodi: { 'Prepara la descrizione': { ...v, jpg: 'j' }, 'Segna come caricato': { id: 'A' } } }), []);
});

test('3 hashtag in fondo alla descrizione, senza doppioni', () => {
  const d = prepara({ titolo: 'T', descrizione: 'Testo', tag: ['Qwen4 35B', 'x'] }).descrizione;
  assert.match(d, /\n\n#Qwen435B #FreeAI #LLM$/);
  const gia = prepara({ titolo: 'T', descrizione: 'Testo #LLM #AI', tag: [] }).descrizione;
  assert.equal(gia.match(/#[A-Za-z]\w*/g).length, 3);
  assert.match(gia, /\n\n#FreeAI$/);
});

test('tag in 3 gruppi, entro 15 e 500 caratteri', () => {
  const p = prepara({ titolo: 'T', descrizione: 'D', tag: ['qwen4', 'Qwen4', 'free AI'] }).parole.split(',');
  assert.deepEqual(p, ['qwen4', 'free AI', 'free LLM', 'open source AI', 'AI', 'LLM', 'artificial intelligence']);
  const lunghi = Array.from({ length: 20 }, (_, i) => `a very long video tag number ${i} here`);
  const q = prepara({ titolo: 'T', descrizione: 'D', tag: lunghi }).parole.split(',');
  assert.ok(q.length <= 15);
  assert.ok(q.reduce((s, t) => s + t.length + 2, 0) + q.length - 1 <= 500);
  for (const t of ['free LLM', 'artificial intelligence']) assert.ok(q.includes(t));
});
