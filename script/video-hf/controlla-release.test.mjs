// Prove del passaggio che ogni release video fa prima di YouTube (script/video-hf/controlla-release.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sistemaInfo, soggetti, eShort } from './controlla-release.mjs';
import { titoliSkill, titoloVuoto, cosaFa } from '../skill/titolo-skill.mjs';
import { titoloYT } from '../brag/controllo-yt.mjs';

test('trattini U+2010 e U+2011 diventano normali ovunque, anche nelle localizzazioni', () => {
  const { info, cambi } = sistemaInfo({ nome: 'notizia-flung-8b', titolo: 'flung-8b free 8‑billion‐parameter model', descrizione: 'a‑b', tag: ['flung-8b', '8‑bit'], localizzazioni: { it: { titolo: 'x‑y' } } }, { tag: 'video-notizia-flung-8b' });
  assert.equal(info.titolo, 'flung-8b free 8-billion-parameter model');
  assert.equal(info.descrizione, 'a-b');
  assert.deepEqual(info.tag, ['flung-8b', '8-bit']);
  assert.equal(info.localizzazioni.it.titolo, 'x-y');
  assert.ok(cambi.length);
});

test('il nome del soggetto va davanti se non è nei primi 40 caratteri', () => {
  const { info } = sistemaInfo({ nome: 'modello-ernie-5.5-flash', titolo: 'How to run this huge new model on a single home machine for free', tag: ['free AI', 'ERNIE-5.5-Flash', 'Baidu'] }, { tag: 'video-modello-ernie-5.5-flash' });
  assert.equal(info.titolo, 'ERNIE-5.5-Flash: How to run this huge new model on a single home machine for free');
});

test('il nome già davanti non si tocca; lo Short tiene #Shorts in fondo', () => {
  const lungo = { nome: 'modello-ernie-5.5-flash', titolo: 'ERNIE-5.5-Flash: How to Run It Free', tag: ['ERNIE-5.5-Flash'] };
  assert.deepEqual(sistemaInfo(lungo, { tag: 'video-modello-ernie-5.5-flash' }).cambi, []);
  const { info } = sistemaInfo({ nome: 'nuovo-ernie-5.5-flash', titolo: 'A giant free model you can run at home today, really #Shorts', tag: ['ERNIE-5.5-Flash'] }, { tag: 'video-nuovo-ernie-5.5-flash' });
  assert.equal(info.titolo, 'ERNIE-5.5-Flash: A giant free model you can run at home today, really #Shorts');
});

test('i tag generici e i numeri non contano come soggetto', () => {
  assert.deepEqual(soggetti({ nome: 'notizia-free-ai-2026', tag: ['free AI', '2026', 'AI'] }, 'video-notizia-free-ai-2026'), []);
});

test('titolo di skill vuoto: si rifà dalla scheda; senza scheda il video resta fermo', () => {
  const scheda = { tipo: 'skill', name: 'referrals', titolo: 'referrals: Agent Skill', descr: 'When the user wants referral and affiliate programs or word of mouth, or asks what to reward: refer-a-friend incentives.' };
  const ok = sistemaInfo({ nome: 'skill-x-referrals', titolo: 'referrals: Agent Skill', tag: ['Agent Skills', 'referrals'] }, { tag: 'video-skill-x-referrals', scheda });
  assert.equal(ok.info.titolo, 'referrals: Referral and affiliate programs or word of mouth');
  assert.deepEqual(ok.blocchi, []);
  const short = sistemaInfo({ nome: 'breve-skill-x-referrals', titolo: 'referrals: Agent Skill #Shorts', tag: ['referrals'] }, { tag: 'video-breve-skill-x-referrals', scheda });
  assert.match(short.info.titolo, /^referrals: Referral.* #Shorts$/);
  const fermo = sistemaInfo({ nome: 'skill-x-ignota', titolo: 'ignota: Agent Skill', tag: ['ignota'] }, { tag: 'video-skill-x-ignota' });
  assert.equal(fermo.blocchi.length, 1);
});

test('tag vuoti: si mettono il nome e due generici', () => {
  const { info } = sistemaInfo({ nome: 'tutorial-n8n-casa', titolo: 'n8n at Home with Docker: Step by Step', tag: [] }, { tag: 'video-tutorial-n8n-casa' });
  assert.deepEqual(info.tag, ['n8n at Home with Docker', 'free AI', 'FreeLLMArena']);
});

test('Short riconosciuti dal tag, dal formato o da #Shorts', () => {
  assert.ok(eShort('video-breve-x', {}));
  assert.ok(eShort('video-x', { formato: { w: 1080, h: 1920 } }));
  assert.ok(!eShort('video-modello-x', { formato: { w: 1920, h: 1080 }, titolo: 'X' }));
});

test('cosa fa una skill: dalla frase «When the user wants…» si prende il cosa', () => {
  assert.equal(cosaFa('When the user wants to write or judge ad creative, or asks which ad to run: headlines.'), 'Write or judge ad creative');
  assert.equal(cosaFa('When the user wants to add, fix, or validate schema markup (JSON-LD), or asks which type.'), 'Add, fix, or validate schema markup');
  assert.equal(cosaFa('Simplifies code for clarity.'), 'Simplifies code for clarity');
  assert.equal(cosaFa('You are an expert marketer.'), '');
  assert.equal(cosaFa('Router for all Remotion skills'), 'Index of all Remotion skills');
});

test('nessuna scheda vera esce con «nome: Agent Skill»', async () => {
  const fs = await import('node:fs');
  const cartella = new URL('../../contenuti/skills/', import.meta.url);
  for (const f of fs.readdirSync(cartella)) {
    const c = JSON.parse(fs.readFileSync(new URL(f, cartella), 'utf8'));
    if (c.tipo !== 'skill') continue;
    const t = titoloYT(titoliSkill(c));
    assert.ok(!titoloVuoto(t) && t.length <= 60, `${f}: ${t}`);
  }
});

test('il soggetto si cerca a parole intere nel nome della release', () => {
  const info = { nome: 'notizia-elephant-goldfish-modelli-gratis-2026-12-01', titolo: 'Elephant-Goldfish on Free AI: Do Reviewers Help?', tag: ['Elephant-Goldfish Model', 'Elephant-Goldfish'] };
  assert.deepEqual(soggetti(info, 'video-notizia-elephant-goldfish-modelli-gratis-2026-12-01'), ['Elephant-Goldfish']);
  assert.deepEqual(sistemaInfo(info, { tag: 'video-notizia-elephant-goldfish-modelli-gratis-2026-12-01' }).cambi, []);
  // senza un tag che sia davvero il nome, il titolo non si tocca
  assert.deepEqual(soggetti({ ...info, tag: ['Elephant-Goldfish Model'] }, 'video-notizia-elephant-goldfish-modelli-gratis-2026-12-01'), []);
});
