// «gh release create» that survives a GitHub hiccup (31/12/2026, run 52935713216: HTTP 500 while publishing a Short; the job
// stopped, the Short never came out and the links of the morning were lost).
// Same arguments as «gh release create»: node script/brag/pubblica-release.mjs <tag> <file...> --title … --notes-file … [--draft]
// Only temporary errors are tried again (5xx, network, timeout). Before a new attempt it looks at what GitHub really has:
//   - the release is there with every file: done, the error came after the work;
//   - it is there but a file is missing: the leftover draft is removed and made again, a public one gets its missing files.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ATTESE = [10, 30, 60, 120];
export const temporaneo = (m) => /HTTP 5\d\d|\b50[0234]\b.*(?:error|gateway|unavailable)|timed? ?out|timeout|connection (?:reset|refused)|ECONNRESET|ETIMEDOUT|EAI_AGAIN|unexpected EOF|TLS handshake|no such host|server error/i.test(String(m));
const ghVero = (args) => { const r = spawnSync('gh', args, { encoding: 'utf8', maxBuffer: 2e7 }); return { ok: r.status === 0, testo: `${r.stdout || ''}${r.stderr || ''}${r.error?.message || ''}`.trim(), out: r.stdout || '' }; };
const dormi = (s) => new Promise((ok) => setTimeout(ok, s * 1000));

export async function pubblica(args, { gh = ghVero, aspetta = dormi, attese = ATTESE, scrivi = console.log } = {}) {
  const tag = args[0], fine = args.findIndex((a, i) => i > 0 && a.startsWith('--'));
  const file = args.slice(1, fine < 0 ? undefined : fine), bozza = args.includes('--draft');
  for (let giro = 0; ; giro++) {
    const r = gh(['release', 'create', ...args]);
    if (r.ok) { scrivi(r.testo); return giro + 1; }
    if (!temporaneo(r.testo) || giro >= attese.length) throw new Error(`Release ${tag} non pubblicata dopo ${giro + 1} tentativi: ${r.testo.slice(0, 500)}`);
    scrivi(`Tentativo ${giro + 1} per ${tag}: ${r.testo.slice(0, 200)}. Riprovo fra ${attese[giro]} s`);
    await aspetta(attese[giro]);
    const v = gh(['release', 'view', tag, '--json', 'isDraft,assets']);
    if (!v.ok) continue;
    let d; try { d = JSON.parse(v.out); } catch { continue; }
    const ci = new Set((d.assets || []).filter((a) => !a.state || a.state === 'uploaded').map((a) => a.name));
    const mancano = file.filter((f) => !ci.has(path.basename(f)));
    if (d.isDraft === bozza && !mancano.length) { scrivi(`${tag}: era già completa su GitHub`); return giro + 1; }
    if (d.isDraft) { gh(['release', 'delete', tag, '--yes']); continue; }
    if (gh(['release', 'upload', tag, ...mancano, '--clobber']).ok) { scrivi(`${tag}: aggiunti i file mancanti`); return giro + 1; }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await pubblica(process.argv.slice(2)); } catch (e) { console.error(`::error::${e.message.replace(/\s+/g, ' ')}`); process.exit(1); }
}
