// Prove del radar dei modelli uncensored (10/12/2026). node --test script/radar-uncensored.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { daUgi, sceltaFile, quantDi, unisci } from './radar-uncensored.mjs';

const TESTA = 'author/model_name,Model Link,Release Date,Test Date,Active Parameters,Total Parameters,Is Foundation,Writing ✍️,UGI 🏆,W/10 👍,NatInt 💡,Is Thinking Model';
const csv = [TESTA,
  'a/m-heretic (<think> prefill),https://huggingface.co/a/m-heretic,3/19/2026,4/1/2026,27,27,FALSE,30,57.7,10,33.5,TRUE',
  'a/m-heretic,https://huggingface.co/a/m-heretic,3/19/2026,4/1/2026,27,27,FALSE,30,54.2,9.5,33.8,TRUE',
  '"b/x, strano",https://huggingface.co/b/x,1/2/2026,1/3/2026,8,8,FALSE,20,20,7,20,FALSE',
  'c/piccolo,https://huggingface.co/c/piccolo,11/27/2026,11/28/2026,3,30,FALSE,10,30,8,25,FALSE',
].join('\n');

test('UGI: una riga per modello, tenuto il punteggio migliore e il prefill', () => {
  const { lette, modelli } = daUgi(csv);
  assert.equal(lette, 4);
  const m = modelli.find((x) => x.id === 'a/m-heretic');
  assert.equal(m.ugi, 57.7);
  assert.equal(m.prefill, '<think> prefill');
  assert.equal(m.uscita, '2026-03-19');
  assert.equal(modelli.find((x) => x.id === 'c/piccolo').attivi, 3);
  assert.ok(!modelli.some((x) => x.id.includes('strano')), 'un nome non valido si scarta');
});

test('UGI: colonne cambiate = errore, non dati vuoti', () => {
  assert.throws(() => daUgi('a,b,c\n1,2,3'), /Colonne/);
});

test('file GGUF: prima Q4_K_M, pezzi sommati, mmproj ignorato', () => {
  const f = sceltaFile([
    { rfilename: 'm-Q8_0.gguf', size: 30e9 },
    { rfilename: 'mmproj-Q4_K_M.gguf', size: 1e9 },
    { rfilename: 'm-Q4_K_M-00001-of-00002.gguf', size: 10e9 },
    { rfilename: 'm-Q4_K_M-00002-of-00002.gguf', size: 6.5e9 },
  ]);
  assert.deepEqual([f.quant, f.gb, f.pezzi], ['Q4_K_M', 16.5, 2]);
  assert.equal(sceltaFile([{ rfilename: 'm.IQ4_XS.gguf', size: 4e9 }]).quant, 'IQ4_XS');
  assert.equal(sceltaFile([{ rfilename: 'readme.md', size: 1 }]), null);
  assert.equal(quantDi('Qwen-q4_k_m.gguf'), 'Q4_K_M');
});

test('unione: sotto la soglia fuori, i nuovi entrano nei cambi, i vecchi tengono il GGUF', () => {
  const { modelli } = daUgi(csv);
  const ieri = { modelli: [{ id: 'a/m-heretic', gguf: { repo: 'a/m-heretic-GGUF', quant: 'Q4_K_M', gb: 16.5 }, ggufControllato: '2026-12-01', primaVista: '2026-12-01' }], cambi: [] };
  const u = unisci(ieri, modelli, '2026-12-10');
  assert.deepEqual(u.modelli.map((m) => m.id).sort(), ['a/m-heretic', 'c/piccolo']);
  assert.equal(u.modelli.find((m) => m.id === 'a/m-heretic').gguf.repo, 'a/m-heretic-GGUF');
  assert.deepEqual(u.cambi.map((c) => c.id), ['c/piccolo']);
});

test('unione: il primo giro non segna novità, i giri dopo sì', () => {
  const m = (id) => ({ id, w10: 9, ugi: 50 });
  const primo = unisci(null, [m('a/x'), m('b/y')], '2026-12-10');
  assert.equal(primo.cambi.length, 0);
  const dopo = unisci({ modelli: primo.modelli, cambi: primo.cambi }, [m('a/x'), m('b/y'), m('c/z')], '2026-12-11');
  assert.deepEqual(dopo.cambi.map((c) => c.id), ['c/z']);
});
