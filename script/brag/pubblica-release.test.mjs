import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pubblica, temporaneo } from './pubblica-release.mjs';

const ARGS = ['video-breve-x', 'a/x.mp4', 'a/x.srt', '--title', 'X', '--latest=false'];
const vero500 = 'HTTP 500 (https://api.github.com/repos/MarcoDeliaBot/freellmrank/releases/505147285)';
const finto = (risposte) => { const chiesti = []; return { chiesti, gh: (a) => { chiesti.push(a.slice(0, 2).join(' ')); const r = risposte[a[1]].shift(); return { ok: r.ok, testo: r.testo || '', out: r.out || '' }; } }; };
const opz = (f) => ({ gh: f.gh, aspetta: async () => {}, scrivi: () => {} });

test('the real HTTP 500 of 31 December is tried again and the Short comes out', async () => {
  const f = finto({ create: [{ ok: false, testo: vero500 }, { ok: true }], view: [{ ok: false, testo: 'release not found' }] });
  assert.equal(await pubblica(ARGS, opz(f)), 2);
});
test('a release that GitHub completed in spite of the error is not made twice', async () => {
  const f = finto({ create: [{ ok: false, testo: vero500 }], view: [{ ok: true, out: JSON.stringify({ isDraft: false, assets: [{ name: 'x.mp4' }, { name: 'x.srt' }] }) }] });
  await pubblica(ARGS, opz(f));
  assert.deepEqual(f.chiesti, ['release create', 'release view']);
});
test('a leftover draft is removed and made again; a public release gets only the missing file', async () => {
  const a = finto({ create: [{ ok: false, testo: vero500 }, { ok: true }], view: [{ ok: true, out: JSON.stringify({ isDraft: true, assets: [{ name: 'x.mp4' }] }) }], delete: [{ ok: true }] });
  await pubblica(ARGS, opz(a));
  assert.deepEqual(a.chiesti, ['release create', 'release view', 'release delete', 'release create']);
  const b = finto({ create: [{ ok: false, testo: vero500 }], view: [{ ok: true, out: JSON.stringify({ isDraft: false, assets: [{ name: 'x.mp4' }] }) }], upload: [{ ok: true }] });
  await pubblica(ARGS, opz(b));
  assert.deepEqual(b.chiesti, ['release create', 'release view', 'release upload']);
});
test('a permanent error stops at once, a long outage stops after five attempts', async () => {
  const p = finto({ create: [{ ok: false, testo: 'HTTP 422: Validation Failed' }] });
  await assert.rejects(pubblica(ARGS, opz(p)), /422/);
  const l = finto({ create: Array(9).fill({ ok: false, testo: vero500 }), view: Array(9).fill({ ok: false }) });
  await assert.rejects(pubblica(ARGS, opz(l)), /5 tentativi/);
  assert.equal(temporaneo('HTTP 401: Bad credentials'), false);
});
test('news workflow: one failed release does not stop the next video, and the links are saved anyway', () => {
  const y = fs.readFileSync(new URL('../../.github/workflows/video-notizie.yml', import.meta.url), 'utf8');
  assert.match(y, /if: \$\{\{ !cancelled\(\) && !inputs\.prova \}\}/);
  assert.match(y, /falliti="\$falliti/);
  assert.match(y, /\$breve\.srt" "\$s\/share-copy\.txt" "video\/esito\/\$breve\/"/);
  for (const f of ['video-notizie.yml', 'video.yml', 'top10.yml']) assert.doesNotMatch(fs.readFileSync(new URL('../../.github/workflows/' + f, import.meta.url), 'utf8').replace(/^\s*#.*$/gm, ''), /gh release create/, f);
});
