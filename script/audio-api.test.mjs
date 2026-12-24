// /api/audio: resta solo voce → testo; la prova testo → voce (MeloTTS, spento da Cloudflare) non chiama più il modello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/audio.js';
import { MODELLO_SPENTO } from './errore-ai.mjs';

function wav(secondi) {
  const b = Buffer.alloc(44 + secondi * 32000);
  b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(b.length - 44, 40);
  return b.toString('base64');
}
async function chiama(corpo, run = async () => ({ text: ' Hello. ', transcription_info: { duration: 2, language: 'en' } })) {
  const kv = new Map(), chiamate = [];
  const env = { AI: { run: async (...a) => { chiamate.push(a); return run(...a); } }, PROVA: { get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); } } };
  const r = await onRequestPost({ request: new Request('https://freellmarena.com/api/audio', { method: 'POST', body: JSON.stringify(corpo) }), env });
  return { stato: r.status, dati: await r.json(), chiamate, kv };
}

test('testo → voce: 410 senza chiamare il modello e senza contare la prova', async () => {
  const r = await chiama({ tipo: 'tts', testo: 'Hello', lingua: 'en' });
  assert.equal(r.stato, 410);
  assert.equal(r.dati.errore, MODELLO_SPENTO);
  assert.equal(r.chiamate.length, 0);
  assert.equal(r.kv.size, 0);
});

test('voce → testo: trascrive, conta la prova e la spesa', async () => {
  const r = await chiama({ tipo: 'stt', audio: wav(2) });
  assert.equal(r.stato, 200);
  assert.deepEqual(r.dati, { testo: 'Hello.', lingua: 'en', secondi: 2, rimaste: 5 });
  assert.equal(r.chiamate[0][0], '@cf/openai/whisper-large-v3-turbo');
  assert.equal([...r.kv].find(([k]) => k.startsWith('audio-spesa:'))[1], '1.55');
});

test('voce → testo: senza durata nella risposta usa quella del WAV; troppo lungo o illeggibile = 400', async () => {
  assert.equal((await chiama({ tipo: 'stt', audio: wav(3) }, async () => ({ text: 'x' }))).dati.secondi, 3);
  assert.equal((await chiama({ tipo: 'stt', audio: wav(31) })).stato, 400);
  assert.equal((await chiama({ tipo: 'stt', audio: 'x' })).stato, 400);
  assert.equal((await chiama({})).stato, 400);
});
