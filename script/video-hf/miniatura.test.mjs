// Prove della copertina dei video lunghi (5/12/2026). Uso: node --test script/video-hf/miniatura.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scegli, righe, copertina, RISERVA, RISERVA_SKILL, dalTesto, codaDescr, ruota } from './miniatura.mjs';
import { metaYoutube } from '../brag/titoli-yt.mjs';
import { titoliSkill } from '../skill/video.mjs';
import { titoloYT } from '../brag/controllo-yt.mjs';

test('al massimo 3 parole e nessuna del titolo (anche spezzando i trattini)', () => {
  assert.equal(scegli(['Molmo3 4B', '~6 GB memory'], "Molmo3-4B: What's New, Hardware Needed, How to Run It Free"), '~6 GB memory');
  assert.equal(scegli(['10 out of 10', 'Free to try'], 'Hypit Method on Free AI: Can It Clone a Viral Short?'), 'Worth testing?');
  assert.equal(scegli([], 'Some title'), RISERVA[0]);
  assert.deepEqual(righe('~6 GB memory'), ['~6 GB', 'memory']);
  assert.deepEqual(righe('7B active'), ['7B active']);
});

test('notizie: la proposta del modello se regge, poi i numeri dei punti, trattini normali nel titolo', () => {
  const r = metaYoutube({ n: { titolo: 'Tencent releases WeGen2', descr: 'x' }, yt: { titolo: 'WeGen2 61‑billion‑parameter pixel model released', miniatura: '7B active' },
    regge: () => true, punti: ['Activates only 7B per token', 'Scores 88% on GenEval'], nomi: ['WeGen2'], url: 'u', righeFonti: 's' });
  assert.equal(r.titolo, 'WeGen2 61-billion-parameter pixel model released');
  assert.deepEqual(r.miniatura, ['7B active', '7B', '88%']);
  // una proposta che non regge al controllo dei fatti si scarta
  const no = metaYoutube({ n: { titolo: 'T', descr: 'x' }, yt: { miniatura: '99% faster' }, regge: (t) => !t.includes('99'), punti: [], nomi: [], url: 'u', righeFonti: 's' });
  assert.deepEqual(no.miniatura, []);
});

test('skill: il titolo dice cosa fa, non solo «Agent Skill»', () => {
  const t = (c) => titoloYT(titoliSkill({ tipo: 'skill', titolo: `${c.name}: Agent Skill`, ...c }));
  assert.equal(t({ name: 'agent-browser', descr: 'Browser automation CLI for AI agents.' }), 'agent-browser: Browser automation CLI for AI agents');
  // dalle frasi scritte per il modello («When the user wants…») si prende il cosa
  assert.equal(t({ name: 'referrals', descr: 'When the user wants to create a referral program.' }), 'referrals: Create a referral program | Agent Skill');
  assert.equal(t({ name: 'x', descr: 'You are an expert marketer.' }), 'x: Agent Skill');
  // troppo lunga: si taglia solo a una pausa naturale
  assert.equal(t({ name: 'remotion-render', descr: 'Export a Remotion video, still image, or editable OpenTimelineIO timeline' }), 'remotion-render: Export a Remotion video, still image');
  // senza pausa naturale: tagliata a parola intera, mai «Agent Skill» da solo
  assert.equal(t({ name: 'remotion-captions', descr: 'Transcribing, displaying and animating captions' }), 'remotion-captions: Transcribing, displaying and animating');
});

const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
test('la copertina si disegna sui video orizzontali e non sugli Short', { skip: !ffmpeg && 'ffmpeg assente' }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'prova-miniatura-'));
  const largo = path.join(d, 'l.jpg'), alto = path.join(d, 'a.jpg');
  spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=0xEEEEEE:s=1280x720', '-frames:v', '1', largo]);
  spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=0xEEEEEE:s=720x1280', '-frames:v', '1', alto]);
  const prima = fs.statSync(largo).size, primaAlto = fs.readFileSync(alto);
  assert.equal(copertina(largo, { titolo: 'Molmo3-4B: Hardware Needed', miniatura: ['~6 GB memory'] }), '~6 GB memory');
  // 6/12/2026: «12.8% wrong» fermava ffmpeg (il % in drawtext è un codice)
  assert.equal(copertina(largo, { titolo: 'VibeVoice', miniatura: ['12.8% wrong'] }), '12.8% wrong');
  assert.ok(fs.statSync(largo).size > prima * 2, 'la copertina disegnata pesa più del fondo uniforme');
  assert.equal(copertina(alto, { titolo: 'S', miniatura: ['x y'] }), '');
  assert.deepEqual(fs.readFileSync(alto), primaAlto);
  fs.rmSync(d, { recursive: true, force: true });
});

// 6/12/2026 (Marco: «rifai le copertine con una parola diversa per video»): 20 copertine su 21 avevano le stesse frasi di riserva
test('dalla descrizione: confronti e numeri con l\'unità, mai numeri nudi, date o numeri del titolo', () => {
  const d = 'MiniMax M4 has 2.74 trillion total parameters and 66 billion active at inference.\nChapters:\n0:00 Intro\n1:02 Key specs\nTested on 4 Dec 2026 in 1280x720, 3 runs.';
  assert.deepEqual(dalTesto(d, 'MiniMax M4 boasts 2.74 trillion parameters'), ['66B active']);
  assert.deepEqual(dalTesto('Qwen 3.8 took the state\'s side in 23 of 40 answers, Arete in 1.'), ['23 of 40']);
  assert.deepEqual(dalTesto('It got 12.8% of words wrong. Price: $40 output.'), ['$40 output', '12.8%']);
  assert.deepEqual(dalTesto('Published on 4 December 2026, 3 runs each.'), []);
});

test('skill e guide: la fine della descrizione che il titolo non dice; riserva diversa da video a video', () => {
  assert.deepEqual(codaDescr('Creates specs before coding.', 'How to install and use spec-driven-development'), ['Specs before coding', 'Before coding', 'Coding']);
  assert.equal(scegli(codaDescr('Creates specs before coding.', 'How to install and use spec-driven-development'), 'How to install and use spec-driven-development', RISERVA_SKILL), 'Specs before coding');
  const prime = new Set(['skill-a', 'skill-b', 'skill-c', 'skill-d', 'skill-e', 'skill-f'].map((n) => ruota(RISERVA_SKILL, n)[0]));
  assert.ok(prime.size >= 3, `riserva sempre uguale: ${[...prime]}`);
  assert.deepEqual([...ruota(RISERVA, 'x')].sort(), [...RISERVA].sort());
});
