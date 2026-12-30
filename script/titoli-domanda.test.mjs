// Prova della domanda per i commenti (13/11/2026, missione di Marco «diventare virali e seguiti»).
// Uso: node --test script/titoli-domanda.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { metaYoutube, domandaValida, domandaDiRiserva, RICHIESTA_YT } from './brag/titoli-yt.mjs';

const base = { n: { titolo: 'Meta launches Muse Ember', descr: 'Meta launched Muse Ember.' }, regge: () => true, nomi: ['Meta', 'Muse Ember'], url: 'https://freellmarena.com/blog/x', righeFonti: 'Meta: https://ai.meta.com' };

test('domanda buona: in descrizione, subito dopo la prima frase', () => {
  const r = metaYoutube({ ...base, yt: { domanda: 'Would you switch to Muse Ember for agent tasks?' } });
  assert.equal(r.domanda, 'Would you switch to Muse Ember for agent tasks?');
  const righe = r.descrizione.split('\n').filter(Boolean);
  assert.equal(righe[1], '💬 Would you switch to Muse Ember for agent tasks? Tell us in the comments.');
});

test('domande scartate: con numeri, senza «?», troppo lunghe, con nomi fuori dalla notizia', () => {
  assert.equal(domandaValida('Is it 10 times faster?'), '');
  assert.equal(domandaValida('Tell us what you think.'), '');
  assert.equal(domandaValida(`Would you ${'really '.repeat(20)}try it?`), '');
  assert.equal(domandaValida('Would you pick GPT-Z?', (t) => !t.includes('GPT-Z')), '');
});

test('senza domanda valida: domanda di riserva col primo nome della notizia', () => {
  const r = metaYoutube({ ...base, yt: { domanda: 'Is it 10 times faster?' } });
  assert.equal(r.domanda, 'Would you use Muse Ember? Why or why not?');
  assert.ok(r.tolti.some((x) => x.startsWith('domanda: Is it 10')), 'la domanda scartata va nel registro');
  assert.ok(metaYoutube({ ...base, yt: {} }).tolti.some((x) => x.includes('non l')), 'anche se manca');
  assert.equal(domandaDiRiserva([], false), 'Would you use this? Why or why not?');
  assert.equal(domandaDiRiserva(['X'], true), 'Which tool should we try next?');
});

test('al modello si chiedono titolo con un fatto concreto e la domanda', () => {
  assert.match(RICHIESTA_YT, /"domanda"/);
  assert.match(RICHIESTA_YT, /most surprising concrete fact/);
});

test('il commento di n8n usa la domanda del video', () => {
  const w = JSON.parse(fs.readFileSync(new URL('../n8n/commento-youtube.json', import.meta.url), 'utf8'));
  const c = w.nodes.find((x) => x.name === 'Prepara il testo').parameters.jsCode;
  const testoCommento = new Function(c.slice(0, c.indexOf('// 26/10/2026')) + '; return testoCommento;')();
  const fatto = testoCommento('Muse Ember', 'Meta launched Muse Ember.\n\n💬 Would you switch to Muse Ember? Tell us in the comments.\n\nFull story: https://freellmarena.com/blog/x');
  assert.match(fatto, /\nWould you switch to Muse Ember\?$/);
  assert.doesNotMatch(fatto, /Quick summary/);
  // controllo positivo: senza la riga vale la domanda di default
  assert.match(testoCommento('Old', 'Meta launched it.\n\nFull story: https://freellmarena.com/blog/x'), /\nWhat should we test next on free AI models\?$/);
});

test('riserva: il nome intero del prodotto, non l\'ultima parola maiuscola (video del 4-5/12/2026)', () => {
  const casi = {
    'Qwen releases Qwen4-35B-A3B multimodal model on Hugging Face': 'Qwen4-35B-A3B',
    'Google launches Gemini 4 Live Translate with 1.83 second latency': 'Gemini 4 Live Translate',
    'Anthropic publishes pretraining loss curve alongside Claude Code update': 'Claude Code',
    'MiniMax M4 launches as a 2.74 T-parameter open-weight model': 'MiniMax M4',
    'Black Forest Labs launches flung-8b on Hugging Face': 'flung-8b',
  };
  for (const [titolo, prodotto] of Object.entries(casi)) {
    assert.equal(domandaDiRiserva([], false, titolo), `Would you use ${prodotto}? Why or why not?`, titolo);
  }
  const r = metaYoutube({ ...base, n: { titolo: 'Qwen releases Qwen4-35B-A3B multimodal model on Hugging Face', descr: 'x' }, nomi: ['Qwen', 'Hugging', 'Face'], yt: {} });
  assert.equal(r.domanda, 'Would you use Qwen4-35B-A3B? Why or why not?');
});

test('il primo commento comincia con «Subscribe:» e il link del canale (Marco, 30/12/2026)', () => {
  const w = JSON.parse(fs.readFileSync(new URL('../n8n/commento-youtube.json', import.meta.url), 'utf8'));
  const c = w.nodes.find((x) => x.name === 'Prepara il testo').parameters.jsCode;
  const testoCommento = new Function(c.slice(0, c.indexOf('// 26/10/2026')) + '; return testoCommento;')();
  const iscriviti = 'https://www.youtube.com/channel/UCaDO6FcvstiPM83lh5eH7_w?sub_confirmation=1';
  assert.equal(testoCommento('Alfa', iscriviti + '\n💬 Would you use Alfa? Tell us in the comments.\nAlfa is free.\nFull story: https://freellmarena.com/blog/alfa'),
    `Subscribe: ${iscriviti} Full story: https://freellmarena.com/blog/alfa\nWould you use Alfa?`);
  assert.equal(testoCommento('Beta', ''), `Subscribe: ${iscriviti} Full rankings: https://freellmarena.com\nWhat should we test next on free AI models?`);
});
