// Tema crema: dal 27/12/2026 (v4) in tutti i video, Short e lunghi; spegnibile con tema «classico».
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, CREMA, usaTema, temaDi, scena } from './base.mjs';

test('crema ovunque, salvo tema classico', () => {
  assert.equal(temaDi({ formato: 'verticale' }), 'crema');
  assert.equal(temaDi({ formato: 'verticale', tema: 'classico' }), 'classico');
  assert.equal(temaDi({ formato: 'orizzontale' }), 'crema');
  assert.equal(temaDi({ formato: 'orizzontale', tema: 'classico' }), 'classico');
  assert.equal(temaDi({}), 'crema');
});

test('usaTema cambia i colori e torna indietro', () => {
  const prima = { ...C };
  usaTema('crema');
  assert.equal(C.fondo, CREMA.fondo);
  assert.equal(C.accento, '#6C43F5');
  const html = scena({ id: 'x', px: 'x-', durata: 2, css: '.x-a { background: #ffffff; }', formato: 'verticale' });
  assert.match(html, /Inter_900\.woff2/);
  assert.match(html, /box-shadow/);
  usaTema('classico');
  assert.deepEqual({ ...C }, prima);
  assert.doesNotMatch(scena({ id: 'y', px: 'y-', durata: 2, formato: 'verticale' }), /Inter_900/);
});
