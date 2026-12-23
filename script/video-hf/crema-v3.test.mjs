// Prove della crema v3 (23/12/2026): stampi nuovi nei due formati, chiusura corta, Short da 35-45 s, schermo mai vuoto.
// Uso: node --test script/video-hf/crema-v3.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAMPI, STAMPI_NOTIZIE } from './stampi/index.mjs';
import { usaTema } from './base.mjs';
import { grandi } from './stampi/barre.mjs';
import { pianoBreve } from './breve.mjs';
import { controllaPiano } from './piano.mjs';
import { parole, MAX_PAROLE_NOTIZIA } from './corto.mjs';
import { pieno, tratti } from './vuoto.mjs';
import { aggancia } from './aggancia.mjs';
import { leggiJson } from '../ripara-json.mjs';

const DATI = {
  punteggio: { titolo: 'Benchmark tasks', fatti: '40', totale: '50', conclusione: 'tasks completed', fonte: 'NVIDIA reports' },
  schema: { titolo: 'How it works', nodi: [{ nome: 'Your voice', nota: 'audio and video' }, { nome: 'Live model' }, { nome: 'Backend model', nota: 'complex reasoning' }] },
  prezzi: { titolo: 'What it costs', righe: [{ nome: 'Audio', prezzo: '$0.05', unita: '/ min' }, { nome: 'Standby', prezzo: 'Free', spento: true }], nota: 'Tools are billed separately' },
  duello: { prima: { nome: 'Old model', sopra: 'Lab A · 16 December' }, dopo: { nome: 'New model', sopra: 'Lab B · 18 December' }, distanza: '48 hours later' },
};

test('gli stampi nuovi sono offerti alle notizie, validi e disegnati nei due formati e nei due temi', () => {
  for (const [nome, dati] of Object.entries(DATI)) {
    assert.ok(STAMPI_NOTIZIE[nome], nome);
    assert.deepEqual(STAMPI[nome].valida(dati), [], nome);
    assert.ok(STAMPI[nome].parole(dati).length >= 2, nome);
    for (const [tema, formato] of [['crema', 'verticale'], ['classico', 'orizzontale']]) {
      usaTema(tema);
      const h = STAMPI[nome].html({ id: `s1-${nome}`, px: 's1-', dati, durata: 6, t: (k, r) => r, etichetta: 'x', numero: '01 / 02', formato });
      assert.doesNotMatch(h, /undefined|NaN/, `${nome} ${formato}`);
      assert.doesNotMatch(h, /repeat:|yoyo|Math\.random/, nome);
    }
  }
  usaTema('classico');
});

test('dati sbagliati rifiutati: fatti oltre il totale, prezzo senza cifre, un nodo solo, duello con se stesso', () => {
  assert.ok(STAMPI.punteggio.valida({ ...DATI.punteggio, fatti: '51' }).length);
  assert.ok(STAMPI.punteggio.valida({ ...DATI.punteggio, fatti: 40 }).length, 'i numeri devono essere testi, se no il controllo dei fatti non li vede');
  assert.ok(STAMPI.prezzi.valida({ ...DATI.prezzi, righe: [{ nome: 'Audio', prezzo: 'cheap' }] }).length);
  assert.ok(STAMPI.schema.valida({ titolo: 'x', nodi: [{ nome: 'a' }] }).length);
  assert.ok(STAMPI.duello.valida({ prima: { nome: 'A' }, dopo: { nome: 'a' } }).length);
});

test('un punteggio che non sta nella notizia si toglie dal piano', () => {
  const n = { nome: 'n', titolo: 'Model X completes 40 of 50 tasks', descr: 'Model X completes 40 of 50 tasks.', paragrafi: ['It completes 40 of 50 tasks.'], perche: [], fonti: [], pubblicato: '2026-12-23' };
  const sc = (fatti) => ({ stampo: 'punteggio', voce: 'It completes most of the tasks in the test.', dati: { titolo: 'Tasks', fatti, totale: '50', conclusione: 'tasks completed' } });
  assert.ok(!controllaPiano({ scene: [sc('40')] }, n).problemi.some((p) => /punteggio/.test(p)));
  assert.ok(controllaPiano({ scene: [sc('45')] }, n).problemi.some((p) => /punteggio.*45/.test(p)));
});

test('la chiusura dello Short è corta', () => {
  for (const invito of ['canale', 'bio']) assert.ok(parole(STAMPI.chiusura.voceFissa({ invito }, 'verticale')) <= 8);
});

test('Short di una notizia: più prove, la pagina della fonte c\'è sempre, dentro il budget', () => {
  const v = (n) => `${Array.from({ length: n }, (_, i) => `w${i}`).join(' ')}.`;
  const lungo = { notizia: 'x', scene: [
    { stampo: 'titolo', voce: v(18), dati: {} },
    { stampo: 'immagine', media: true, voce: 'Here is the official page.', dati: { media: 'l.png', mediaVerticale: 's.png', rapporto: 1.6, rapportoVerticale: 0.875 } },
    { stampo: 'punti', voce: v(25), dati: {} }, { stampo: 'barre', voce: v(20), dati: {} }, { stampo: 'punteggio', voce: v(18), dati: {} }, { stampo: 'chiusura' }] };
  const b = pianoBreve(lungo);
  assert.deepEqual(b.scene.map((s) => s.stampo), ['titolo', 'immagine', 'barre', 'punteggio', 'chiusura']);
  const tot = b.scene.reduce((n, s) => n + parole(s.stampo === 'chiusura' ? STAMPI.chiusura.voceFissa(s.dati, 'verticale') : s.voce), 0);
  assert.ok(tot <= MAX_PAROLE_NOTIZIA, `${tot} parole`);
});

test('barre grandi solo negli Short crema, con poche voci e senza riferimento', () => {
  const voci = [{ nome: 'A', valore: 95, testo: '95%' }, { nome: 'B', valore: 71, testo: '71%' }];
  usaTema('crema');
  assert.equal(grandi({ voci }, 'verticale'), true);
  assert.equal(grandi({ voci, riferimento: { nome: 'x', valore: 99 } }, 'verticale'), false);
  assert.equal(grandi({ voci }, 'orizzontale'), false);
  usaTema('classico');
  assert.equal(grandi({ voci }, 'verticale'), false);
});

test('schermo vuoto: si riconosce il fondo piatto e si contano i tratti lunghi', () => {
  const f = Buffer.alloc(54 * 96, 240);
  assert.equal(pieno(f), false);
  for (let i = 0; i < 60; i++) f[54 * 30 + i] = 20;
  assert.equal(pieno(f), true);
  // 5 fotogrammi al secondo: 8 vuoti = 1,6 s, 3 vuoti = 0,6 s (un cambio di scena)
  const s = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1].map(Boolean);
  assert.deepEqual(tratti(s), [{ da: 0.4, a: 2 }]);
});

test('il titolo non aspetta la voce e non ferma i punti sotto (9 s vuoti nella corsa 51326443999)', () => {
  const detta = { matters: 9.4, 'Self-organizing': 0.3, coordination: 5 };
  const trova = (p, dopo) => (detta[p] != null && detta[p] >= dopo ? detta[p] : null);
  const { istanti, ordine } = aggancia([{ chiave: 'titolo', parola: 'matters' }, { chiave: 'p1', parola: 'Self-organizing' }, { chiave: 'p2', parola: 'coordination' }], trova);
  assert.deepEqual(ordine, ['titolo', 'p1', 'p2']);
  assert.equal(istanti.titolo, 0.15);
  assert.ok(istanti.p1 < 0.6 && istanti.p2 < 5);
  // parola mai detta: subito lo stesso, e resta nell'elenco delle mancate
  const r = aggancia([{ chiave: 'titolo', parola: 'why' }], () => null);
  assert.equal(r.istanti.titolo, 0.15);
  assert.deepEqual(r.mancate, ['why']);
});

test('JSON rotto dei modelli: parentesi di troppo, dimenticate e virgole; le stringhe non si toccano', () => {
  const giusto = { scene: [{ stampo: 'titolo', dati: { testo: 'a } b ] c' } }, { stampo: 'punti', dati: { punti: ['x', 'y'] } }] };
  assert.deepEqual(leggiJson(JSON.stringify(giusto)), giusto);
  assert.deepEqual(leggiJson('{"scene":[{"stampo":"titolo","dati":{"testo":"a } b ] c"}}},{"stampo":"punti","dati":{"punti":["x","y"]}}]}'), giusto, 'chiusura di troppo');
  assert.deepEqual(leggiJson('{"scene":[{"stampo":"titolo","dati":{"testo":"a } b ] c"}},{"stampo":"punti","dati":{"punti":["x","y"}}]}'), giusto, 'chiusura dimenticata');
  assert.deepEqual(leggiJson('{"scene":[{"stampo":"titolo","dati":{"testo":"a } b ] c"}} {"stampo":"punti","dati":{"punti":["x","y",]}}]}'), giusto, 'virgole');
  assert.throws(() => leggiJson('{"scene":[{"stampo":"tit'), SyntaxError);
});
