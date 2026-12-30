// Prova del blocco delle notizie per adulti (31/12/2026). Uso: node --test script/notizie-adulti.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RADICE } from './sito/comune.mjs';
import { perAdulti } from './notizie-adulti.mjs';

const DIR = path.join(RADICE, 'contenuti', 'notizie');
const CATTIVE = /^2026-12-(19-stefaniaeth2|24-github-repo-cvhris144|27-github-repo-compiles|21-ai-futa|21-anime-ai-image)/;
const voce = (n) => ({ titolo: n.titoloFonte, link: n.fonti[0].url, sommario: '' });

test('le cinque pubblicità di dicembre si fermano già dal titolo, anche senza il nome del sito', () => {
  const cinque = fs.readdirSync(DIR).filter((f) => CATTIVE.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')));
  assert.equal(cinque.length, 5);
  for (const n of cinque) assert.ok(perAdulti({ ...voce(n), titolo: n.titoloFonte.replace(/https?:\S+/, '') }), n.nome);
});
test('un titolo pulito con la pagina per adulti si ferma sul testo', () => {
  const v = { titolo: 'someone/ai-media-studio: Free AI media studio', link: 'https://github.com/someone/ai-media-studio' };
  assert.equal(perAdulti(v), null);
  assert.ok(perAdulti({ ...v, testo: 'NSFW images and AI girlfriend chat, 18+ only' }));
  assert.ok(perAdulti({ ...v, testo: 'Start here: https://aicompaniondesk.com' }));
  assert.equal(perAdulti({ ...v, testo: 'This model must not be used for NSFW content.' }), null);
});
test('restano i modelli di testo uncensored, i filtri e i giornali', () => {
  for (const v of [
    { titolo: 'alfa/Qwen4-35B-uncensored-GGUF', link: 'https://huggingface.co/alfa/Qwen4-35B-uncensored-GGUF' },
    { titolo: 'beta/nsfw-image-detector: detect unsafe images', link: 'https://github.com/beta/nsfw-image-detector' },
    { titolo: 'Regulators open a case over AI nudify apps', link: 'https://www.theverge.com/gamma' },
    { titolo: 'delta/comfy-nodes: image and video nodes', link: 'https://github.com/delta/comfy-nodes' },
  ]) assert.equal(perAdulti(v), null, v.titolo);
});
