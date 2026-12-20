// Prova di chiaroPerTraduzione (20/12/2026): le dimensioni per esteso nella descrizione di YouTube, i nomi dei modelli intatti.
// Uso: node script/brag/chiaro-traduzione.test.mjs
import assert from 'node:assert/strict';
import { chiaroPerTraduzione as c } from './controllo-yt.mjs';

assert.equal(c('Nemotron-Labs Cascade-3 is a 30 B Mixture-of-Experts model with 3 B active parameters, optimized.'),
  'Nemotron-Labs Cascade-3 is a 30 billion Mixture-of-Experts model with 3 billion active parameters, optimized.');
assert.equal(c('Size: 31.6B parameters (3B active) · context 1 million · memory at 4-bit about 22 GB.'),
  'Size: 31.6 billion parameters (3 billion active) · context window of 1 million tokens · memory at 4-bit about 22 GB.');
assert.equal(c('Nano (95 B/7 B active) and Flash (422 B/24 B active)'), 'Nano (95 billion/7 billion active) and Flash (422 billion/24 billion active)');
assert.equal(c('1.7× token efficiency on 400 B-token pre-training'), '1.7× token efficiency on 400 billion-token pre-training');
assert.equal(c('context 256K · memory'), 'context window of 256K tokens · memory');
// i nomi restano come sono
for (const t of ['Would you run Nemotron-Labs-Cascade-3-30B-A3B on your own PC?', 'Qwen3-8B and Llama 3.1 8B', 'Hy-Memory-30B-A3B', 'about 22 GB at 4-bit']) assert.equal(c(t), t);
assert.equal(c(c('Size: 30B parameters (3B active)')), c('Size: 30B parameters (3B active)'));
console.log('chiaro-traduzione: ok');
