// Prove del filtro sul tema delle skill (5/12/2026). Uso: node --test script/skill/tema.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { inTema } from './tema.mjs';

test('skill di marketing: niente video (onboarding e referrals uscirono il 5/12)', () => {
  assert.equal(inTema({ name: 'onboarding', descr: 'When the user wants to optimize post-signup onboarding, user activation or time-to-value.' }), false);
  assert.equal(inTema({ name: 'referrals', descr: 'When the user wants to create or optimize a referral program.' }), false);
  assert.equal(inTema({ name: 'seo-audit', descr: 'Audit a website.' }), false);
});

test('skill per AI e sviluppo: il video si fa', () => {
  for (const c of [
    { name: 'agent-browser', descr: 'Browser automation for AI agents.' },
    { name: 'hyperframes-registry', descr: 'Install blocks and components into a HyperFrames project.' },
    { name: 'find-skills', descr: 'Find and install skills from the open ecosystem.' },
    { name: 'tdd', descr: 'Write the failing test first, then the code.' },
  ]) assert.equal(inTema(c), true, c.name);
});
