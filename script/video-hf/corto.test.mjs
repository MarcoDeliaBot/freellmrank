// Prove di corto.mjs (Short di circa 20 secondi, 4/12/2026). Uso: node --test script/video-hf/corto.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { accorcia, parole, MAX_PAROLE_SHORT } from './corto.mjs';
import chiusura from './stampi/chiusura.mjs';

const sc = (stampo, n) => ({ stampo, voce: Array.from({ length: n }, (_, i) => `w${i}`).join(' ') });
const fine = { stampo: 'chiusura', dati: { invito: 'canale' } };
const totale = (scene) => scene.reduce((n, s) => n + parole(s.stampo === 'chiusura' ? chiusura.voceFissa(s.dati, 'verticale') : s.voce), 0);

test('lo Short del modello nuovo: gancio, grafico, chiusura (come nuovo-molmo3-8b)', () => {
  // parole vere di nuovo-molmo3-8b: 9, 7, 18, 9 + chiusura (7 dal 23/12/2026, prima 15: ora ci sta anche il contesto)
  const piano = [sc('numero', 9), sc('nome', 7), sc('barre', 18), sc('numero', 9), fine];
  const r = accorcia(piano);
  assert.deepEqual(r.map((s) => s.stampo), ['numero', 'barre', 'numero', 'chiusura']);
  assert.ok(totale(r) <= MAX_PAROLE_SHORT);
});

test('la prima scena e la chiusura restano sempre, la scena più forte anche oltre il budget', () => {
  const r = accorcia([sc('titolo', 30), sc('punti', 5), sc('barre', 20), fine]);
  assert.deepEqual(r.map((s) => s.stampo), ['titolo', 'barre', 'chiusura']);
  assert.equal(r[0].voce, sc('titolo', 30).voce);
});

test('se ci sta, tiene più scene nell ordine del piano', () => {
  const r = accorcia([sc('titolo', 8), sc('immagine', 4), sc('numero', 8), fine]);
  assert.deepEqual(r.map((s) => s.stampo), ['titolo', 'immagine', 'numero', 'chiusura']);
});

test('uno Short già corto non cambia', () => {
  const piano = [sc('titolo', 8), fine];
  assert.deepEqual(accorcia(piano), piano);
});

// 5/12/2026: lo Short di WeGen2 aveva 91 parole (50 s): prima scena e scena forte intere, più le pagine della fonte
test('se si sfora, le voci si tagliano a frasi intere: prima la scena forte, poi la prima', () => {
  const prima = { stampo: 'titolo', voce: "Tencent's WeGen2 uses 61 billion parameters, activating only 7 billion per token. The model, announced on 1 December, targets unified multimodal creation. But how good is it?" };
  const forte = { stampo: 'barre', voce: 'On the image benchmark it scores 88. That is ahead of the previous version. The gap is largest on text in images. Results come from the official paper.' };
  const r = accorcia([prima, { stampo: 'immagine', voce: 'Here is the official page.' }, forte, fine]);
  assert.ok(totale(r) <= MAX_PAROLE_SHORT, `parole: ${totale(r)}`);
  for (const s of r.filter((x) => x.voce)) assert.match(s.voce, /[.!?]$/);
  assert.ok(r[0].voce.startsWith("Tencent's WeGen2 uses 61 billion parameters"));
  assert.ok(r.find((s) => s.stampo === 'barre').voce.startsWith('On the image benchmark it scores 88.'));
  // le guide con testi fissi restano intere
  const intere = accorcia([prima, forte, fine], undefined, { intatte: true });
  assert.equal(intere[0].voce, prima.voce);
  assert.equal(intere[1].voce, forte.voce);
});
