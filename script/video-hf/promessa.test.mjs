// Uso: node --test script/video-hf/promessa.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaPromessa, contiene, aggiunge, VOCE_FIGURA } from './promessa.mjs';
import { pianoBreve } from './breve.mjs';
import { controllaPiano } from './piano.mjs';
import { parole, MAX_PAROLE_NOTIZIA } from './corto.mjs';
import { STAMPI } from './stampi/index.mjs';
import { attacchi } from './base.mjs';
import { aggancia } from './aggancia.mjs';
import { quando } from './voce.mjs';

const v = (n, p = 'w') => `${Array.from({ length: n }, (_, i) => `${p}${i}`).join(' ')}.`;
const pagina = { stampo: 'immagine', media: true, voce: 'Here is the official page.', dati: { media: 'l.png', mediaVerticale: 's.png', rapporto: 1.6, rapportoVerticale: 0.875 } };
const promessa = { frase: 'But the price is the real story.', risposta: 'costs one cent' };
const apertura = { stampo: 'titolo', voce: 'Alpha answers 1,000 questions at once. But the price is the real story.', dati: {} };
const limite = { stampo: 'punti', voce: 'A full run costs one cent. That is the listed price.', dati: {} };
const lungo = (scene, extra = {}) => ({ notizia: 'x', promessa, scene: [...scene, { stampo: 'chiusura' }], ...extra });
const totale = (scene) => scene.reduce((n, s) => n + parole(s.stampo === 'chiusura' ? STAMPI.chiusura.voceFissa(s.dati, 'verticale') : s.voce), 0);

test('la scena che risponde resta, anche se è debole, e va per ultima prima della chiusura', () => {
  const scene = [apertura, pagina, limite, { stampo: 'barre', voce: v(25), dati: {} }, { stampo: 'punteggio', voce: v(24), dati: {} }];
  const b = pianoBreve(lungo(scene));
  assert.equal(b.scene.at(-1).stampo, 'chiusura');
  assert.ok(contiene(b.scene.at(-2).voce, promessa.risposta));
  assert.ok(totale(b.scene) <= MAX_PAROLE_NOTIZIA, `${totale(b.scene)} parole`);
  // controllo: senza «promessa» (come prima) quella scena si perdeva
  const prima = pianoBreve(lungo(scene, { promessa: undefined }));
  assert.ok(!prima.scene.some((s) => contiene(s.voce, promessa.risposta)));
});

test('la promessa si dice sopra la pagina della fonte, una volta sola', () => {
  const b = pianoBreve(lungo([apertura, pagina, limite]));
  assert.equal(b.scene[1].voce, promessa.frase);
  assert.equal(b.scene[0].voce, 'Alpha answers 1,000 questions at once.');
  assert.equal(b.scene.filter((s) => contiene(s.voce, promessa.frase)).length, 1);
});

test('il taglio non toglie la risposta', () => {
  const lunga = { stampo: 'punti', voce: `${v(30)} ${v(12, 'x')} It costs one cent today. ${v(20, 'y')}`, dati: {} };
  const b = pianoBreve(lungo([apertura, pagina, lunga]));
  assert.ok(contiene(b.scene.at(-2).voce, promessa.risposta));
  assert.ok(!b.scene.at(-2).voce.includes('y0'), 'la coda dopo la risposta si taglia');
});

test('senza promessa la pagina annuncia la scena dopo; «Here is the official page» non c\'è più', () => {
  for (const [stampo, frase] of [['barre', 'Now look at the numbers.'], ['prezzi', 'Now look at the price.'], ['punti', 'Now look at the details.']]) {
    const b = pianoBreve(lungo([apertura, pagina, { stampo, voce: v(12), dati: {} }], { promessa: undefined }));
    assert.equal(b.scene[1].voce, frase);
  }
});

test('senza pagina la promessa resta nell\'apertura; un\'apertura di una frase sola non resta muta', () => {
  assert.equal(pianoBreve(lungo([apertura, limite])).scene[0].voce, apertura.voce);
  const sola = pianoBreve(lungo([{ ...apertura, voce: promessa.frase }, pagina, limite]));
  assert.equal(sola.scene[0].voce, promessa.frase);
  assert.equal(sola.scene[1].voce, 'Now look at the details.');
});

test('le guide con testi fissi non cambiano', () => {
  const fissi = { apertura: 'Alpha is free to run.', obbligatorie: [], obbligatorieBreve: [], vietate: [] };
  const b = pianoBreve(lungo([apertura, { stampo: 'barre', voce: v(12), dati: {} }, limite], { fissi }));
  assert.ok(b.scene.some((s) => s.stampo === 'barre'));
});

test('trovaPromessa: accetta solo frasi vere delle voci, con la risposta dopo', () => {
  const scene = [apertura, { stampo: 'barre', voce: 'It answers 1,000 questions.' }, limite];
  assert.deepEqual(trovaPromessa(scene, { promessa: 'but the price is the real story', risposta: 'costs one cent' }), { promessa, problemi: [] });
  for (const g of [{}, { promessa: promessa.frase }, { promessa: 'But the speed is new.', risposta: 'costs one cent' }, { promessa: promessa.frase, risposta: 'costs two cents' }, { promessa: promessa.frase, risposta: 'answers 1,000 questions at once' }, { promessa: promessa.frase, risposta: 'one cent' }]) {
    const r = trovaPromessa(scene, g);
    assert.equal(r.promessa, null); assert.equal(r.problemi.length, 1);
  }
  assert.equal(contiene('It has 100 points in all', '10 points in'), false);
});

test('una risposta che ripete la promessa non vale', () => {
  const frase = 'But the quality loss is tiny.';
  const scene = [{ stampo: 'titolo', voce: `Alpha cuts tokens by 52.1%. ${frase}` }, { stampo: 'numeri', voce: 'It drops the score by 3.13 points.' }, { stampo: 'punti', voce: 'The quality loss is tiny, and it leads.' }];
  assert.equal(trovaPromessa(scene, { promessa: frase, risposta: 'the quality loss is tiny' }).promessa, null);
  assert.deepEqual(trovaPromessa(scene, { promessa: frase, risposta: 'drops the score by 3.13 points' }).problemi, []);
  assert.ok(aggiunge('the price is $0.30', 'But the price is the real story.'));
  assert.ok(!aggiunge('the price is really low', 'But the price is the real story.'));
});

test('la foto con la frase generica esce solo se c\'è la pagina della fonte', () => {
  const foto = { stampo: 'immagine', media: true, voce: VOCE_FIGURA, dati: { media: 'f.png', rapporto: 1.8 } };
  const voci = (scene) => pianoBreve(lungo(scene)).scene.map((s) => s.voce);
  assert.ok(!voci([apertura, pagina, foto, limite]).includes(VOCE_FIGURA));
  assert.ok(voci([apertura, foto, limite]).includes(VOCE_FIGURA));
  assert.ok(voci([apertura, pagina, { ...foto, voce: 'And this is what it looks like.' }, limite]).includes('And this is what it looks like.'));
});

test('un piano con la promessa non mantenuta si usa ma non è completo: il modello riprova', () => {
  const n = { nome: 'n', titolo: 'Alpha answers 1,000 questions', descr: 'Alpha answers 1,000 questions at once.', paragrafi: ['A full run costs one cent.'], perche: [], fonti: [], pubblicato: '2026-12-25' };
  const scene = [{ stampo: 'titolo', voce: apertura.voce, dati: { testo: 'Alpha answers 1,000 questions', sopra: 'AI news · 25 December 2026' } }];
  assert.ok(controllaPiano({ scene }, n).problemi.some((p) => p.startsWith('promessa:')));
});

test('«3.13-point score drop» compare quando la voce dice «3.13 points», non a fine frase', () => {
  const voce = 'It only loses 3.13 points in mean offline QA score.'.split(' ').map((text, i) => ({ text, start: i, end: i + 1 }));
  for (const testo of ['3.13-point score drop', '3.13\u2011point score drop']) {
    const { istanti } = aggancia(attacchi({}, [['dx1', testo]]), (x, dopo) => quando(voce, x, dopo), 0);
    assert.equal(istanti.dx1, 3);
  }
  // controllo: i nomi col trattino restano interi
  assert.equal(attacchi({}, [['a', 'Qwen3.5-9B model']])[0].parola, 'Qwen3.5-9B');
  assert.equal(attacchi({}, [['a', 'Reduces tokens by 52.1%']])[0].parola, 'Reduces');
});
