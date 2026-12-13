import test from 'node:test';
import assert from 'node:assert/strict';
import { pickRepos } from './raccogli.mjs';

const e = (source, skillId = 'x') => ({ source, skillId });

test('non-GitHub trending entries (surge.sh flood of 2026-12-13) are audited but leave review slots to real repositories', () => {
  const spam = Array.from({ length: 28 }, (_, i) => e(`kit-${i}.surge.sh`));
  const real = Array.from({ length: 30 }, (_, i) => e(`owner${i}/skills`));
  const trending = [e('beltsh/superpowers', 'a'), e('beltsh/superpowers', 'b'), e('beltsh/superpowers', 'c'), e('beltsh/superpowers', 'd'), ...spam, ...real];
  const top = trending.slice(0, 20);
  const repos = pickRepos({ top, trending, github: [e('topic/one'), e('topic/two')], maxRepos: 24 });
  for (const x of top) assert.ok(repos.includes(x.source), `top20 source not audited: ${x.source}`);
  const github = repos.filter((s) => /^[\w.-]+\/[\w.-]+$/.test(s));
  // before the fix the 24 slots ended inside the spam: only beltsh/superpowers was a real repository
  assert.deepEqual(github, ['beltsh/superpowers', ...real.slice(0, 12).map((x) => x.source), 'topic/one', 'topic/two']);
  assert.ok(!repos.some((s, i) => repos.indexOf(s) !== i), 'duplicate repository');
  const many = Array.from({ length: 30 }, (_, i) => e(`topic/r${i}`));
  const capped = pickRepos({ top, trending, github: many, maxRepos: 24 }).filter((s) => /^[\w.-]+\/[\w.-]+$/.test(s));
  assert.equal(capped.length, 24);
});

test('a normal trending list keeps the previous selection: top20, then twelve more trending, then GitHub topics, capped', () => {
  const trending = Array.from({ length: 40 }, (_, i) => e(`o${i}/r`));
  const repos = pickRepos({ top: trending.slice(0, 20), trending, github: [e('t/a'), e('o3/r'), e('t/b')], maxRepos: 24 });
  assert.deepEqual(repos, trending.slice(0, 24).map((x) => x.source));
  const wide = pickRepos({ top: trending.slice(0, 20), trending, github: [e('t/a'), e('o3/r')], maxRepos: 40 });
  assert.deepEqual(wide, [...trending.slice(0, 32).map((x) => x.source), 't/a']);
});
