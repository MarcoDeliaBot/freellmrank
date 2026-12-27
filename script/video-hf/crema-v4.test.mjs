// Prove della crema v4 (27/12/2026, Marco: «usa questo stile ovunque»): grandezza, movimento morbido, flash, suoni, sottotitoli.
// Uso: node --test script/video-hf/crema-v4.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { usaTema, scena } from './base.mjs';
import { GRANDI, adatta, tocco } from './grandi-v4.mjs';
import { composizione as flash, eventi } from './flash.mjs';
import { gruppi } from './sottotitoli.mjs';
import { STAMPI } from './stampi/index.mjs';

const DATI = {
  titolo: { testo: 'PawMuse 2.2.4 launches with 40 animated pets', evidenza: '40 animated', sopra: 'AI news · 27 December 2026' },
  punti: { titolo: "What's included", punti: ['Free tier: pet customization & piano playback with many more words in one single line', '318 px floating dock', 'Encrypted wax-seal messages', '3D house'] },
  lista: { titoloLista: 'To build', blocchi: [{ nome: 'FlashMLA', tipo: 'kernel' }], righe: ['Linux', 'GCC 13', 'CMake'], alternative: [{ testo: 'CUDA 13' }, { testo: 'CANN 9.2' }] },
  numeri: { titolo: 'Download sizes', voci: [{ valore: '1,200', unita: 'MB', etichetta: 'macOS "arm64" DMG', grafico: 'barra' }, { valore: '22.0', unita: 'MB', etichetta: 'Windows', grafico: 'barra' }] },
  numero: { valore: '1,200,000', unita: 'T', etichetta: 'tokens / day', dettaglio: 'on one cluster', fonte: 'DeepSeek reports', timbro: 'Open source' },
  confronto: { sinistra: { titolo: 'Open', voci: ['One very long item here, 28c', 'b', 'c', 'd'] }, destra: { titolo: 'Closed', voci: ['a', 'b', 'c', 'd'], chiuso: true }, conclusione: 'The open part is enough to start building today', evidenza: 'open part' },
  chiusura: { invito: 'canale' },
};
const html = (nome) => GRANDI[nome]({ id: `s2-${nome}`, px: 's2-', dati: DATI[nome], durata: 6, t: (k, r) => r, etichetta: 'x', numero: '02 / 03', formato: 'verticale' });

test('i disegni grandi usano gli stessi dati degli stampi e non lasciano buchi', () => {
  usaTema('crema');
  for (const nome of Object.keys(GRANDI)) {
    assert.ok(STAMPI[nome], nome);
    assert.deepEqual(STAMPI[nome].valida(DATI[nome]), [], nome);
    const h = html(nome);
    assert.doesNotMatch(h, /undefined|NaN|TOPpx|Math\.random/, nome);
    // font-family con le virgolette doppie dentro style="" spezzava lo stile: titolo minuscolo nella prima prova del 27/12
    assert.doesNotMatch(h, /style="[^"]*font-family:"/, nome);
  }
  usaTema('classico');
});

test('niente esce dalla zona del contenuto: tutti i blocchi finiscono sopra i sottotitoli', () => {
  usaTema('crema');
  for (const nome of ['punti', 'lista', 'numeri', 'confronto']) for (const m of html(nome).matchAll(/top:(\d+)px;height:(\d+)px/g)) assert.ok(+m[1] >= 170 && +m[1] + +m[2] <= 1275, `${nome}: ${m[0]}`);
  usaTema('classico');
  const { px, rr } = adatta('one two three four five six', { max: 200, min: 40, larghezza: 500, quante: 2 });
  assert.ok(rr.length <= 2 && px >= 40);
});

test('movimento morbido solo nella crema: molle, messa a fuoco, niente dissolvenza secca', () => {
  usaTema('crema');
  const a = scena({ id: 's2-x', px: 's2-', durata: 5, formato: 'verticale' }), prima = scena({ id: 's1-x', px: 's1-', durata: 5, formato: 'verticale' });
  assert.match(a, /const SP = molla/); assert.match(a, /attraversa\(.*false, false\)/); assert.match(prima, /attraversa\(.*true, false\)/);
  usaTema('classico');
  assert.doesNotMatch(scena({ id: 's2-x', px: 's2-', durata: 5 }), /molla/);
});

test('un flash e un suono a ogni cambio di scena, un suono per ogni pezzo, il clic sul pulsante', () => {
  const scene = [{ stampo: 'titolo', inizio: 0, durata: 5, istanti: { pezzo1: 0.1, evidenza: 1.5 } }, { stampo: 'punti', inizio: 5, durata: 6, istanti: { titolo: 0.15, p1: 1, p2: 3, p3: 5.9 } }, { stampo: 'chiusura', inizio: 11, durata: 4 }];
  const e = eventi(scene);
  assert.deepEqual(e.filter((x) => x.k === 'flash').map((x) => x.t), [5, 11]);
  assert.equal(e.filter((x) => x.k === 'card').length, 2, 'il pezzo che arriva col taglio non suona');
  assert.ok(e.some((x) => x.k === 'click' && Math.abs(x.t - 11 - tocco(4)) < 0.01));
  assert.match(flash([5, 11], 15), /\[5,11\]/);
});

test('sottotitoli di 1-3 parole, il numero resta con la sua unità', () => {
  const w = (s) => s.split(' ').map((text, i) => ({ text, start: i * 0.3, end: i * 0.3 + 0.28 }));
  assert.deepEqual(gruppi(w('macOS is 24.3 MB and Windows is bigger'), 3).map((g) => g.words.map((x) => x.text).join(' ')), ['macOS is 24.3 MB', 'and Windows is', 'bigger']);
  assert.equal(gruppi(w('one two three four'))[0].words.length, 4, 'gli altri video restano a 4');
});

test('spezza keeps names whole and ends lines after a slash or a space', async () => {
  const { spezza } = await import('./grandi-v4.mjs');
  const a = spezza('github.com/remotion-dev/skills', { larghezza: 852, altezza: 812, max: 104, min: 44 });
  assert.deepEqual(a.testo.split('\n'), ['github.com/', 'remotion-dev/', 'skills']);
  const b = spezza('npx skills add coreyhaines31/marketingskills', { larghezza: 852, altezza: 500, max: 84, min: 26 });
  assert.match(b.testo.replace(/\n/g, ' '), /coreyhaines31\/ ?marketingskills$/);
});

test('lesson drawings in crema: the vertical diagram ends above Bit, the Subscribe box stays beside it', async () => {
  const { usaTema } = await import('./base.mjs');
  const { filtroShort } = await import('./iscrizione.mjs');
  const { default: diagramma } = await import('./stampi/diagramma.mjs');
  usaTema('crema');
  try {
    for (const testo of ['', 'One short sentence']) {
      const html = diagramma.html({ id: 'a', px: 'a', dati: { titolo: 'Three steps', testo, nodi: ['one', 'two', 'three'], ordine: true }, durata: 7, t: 0, etichetta: '', numero: '', formato: 'verticale' });
      const fondi = [...(typeof html === 'string' ? html : JSON.stringify(html)).matchAll(/top:(\d+)px;width:\d+px;height:(\d+)px/g)].map((m) => +m[1] + +m[2]);
      assert.equal(fondi.length, 3);
      assert.ok(Math.max(...fondi) <= 1430);
    }
  } finally { usaTema('classico'); }
  const [, x, w] = filtroShort(20).match(/drawbox=x=iw\*([\d.]+):.*?w=iw\*([\d.]+)/);
  assert.ok((+x + +w) * 1080 <= 690);
});
