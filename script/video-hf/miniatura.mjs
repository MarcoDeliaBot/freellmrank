// Copertina dei video lunghi (5/12/2026, Marco: «perché non c'è copertina?»). Prima la copertina era un fotogramma del video:
// il primo cartello col nome del modello e altre 10 parole (ripeteva il titolo), e nei video delle skill la scena «Requirements»
// («Prepare your assistant»). La regola della skill video-virali e di youtube-agent-skill: al massimo 3 parole, nessuna
// uguale a quelle del titolo, così titolo e copertina dicono due cose diverse sulla stessa promessa.
// Il fotogramma resta come sfondo (sfocato e schiarito, si riconosce lo stile del canale); sopra, le parole grandi,
// l'ultima riga in rosso. Gli Short no: la loro copertina si mette solo da YouTube Studio.
// Uso: node script/video-hf/miniatura.mjs <copertina.jpg> <info.json>  (info.titolo, info.miniatura: proposte in ordine,
// poi i numeri di info.descrizione, poi la riserva a rotazione secondo info.nome)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const QUI = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const VUOTE = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'for', 'and', 'or', 'by', 'with', 'from', 'is', 'it', 'its', 'your', 'you', 'how', 'what', 'this', 'vs']);
// parole di un testo, minuscole, spezzate anche sui trattini (Molmo3-4B → molmo3, 4b); i numeri contano come parole
export const parole = (t) => String(t || '').toLowerCase().normalize('NFKC').split(/[^a-z0-9.]+/).map((x) => x.replace(/^\.+|\.+$/g, '')).filter(Boolean);
const piene = (t) => parole(t).filter((x) => !VUOTE.has(x) && !/^[~≈]$/.test(x));
// RISERVA: vere per ogni video del canale (le notizie diventano video solo con qualcosa di gratis da usare, notizia-filtro.mjs)
export const RISERVA = ['Free to try', 'Try it free', 'Worth testing?', 'Test it yourself', 'Worth a look?', 'What changed?'];
export const RISERVA_SKILL = ['Teach your agent', 'Free to install', 'One command install', 'New agent skill', 'Give it a skill'];

// 6/12/2026 (Marco: «rifai le copertine con una parola diversa per video»): 20 copertine su 21 in coda dicevano «Free to try»,
// «Worth testing?» o «Teach your agent», perché le notizie arrivavano senza proposte e le skill avevano parole fisse.
// Prima della riserva si cercano i numeri della descrizione del video: «66 billion active» → «66B active», «23 of 40», «4.8x faster».
const MESI = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i;
const UNITA = { billion: 'B', trillion: 'T', million: 'M', times: 'x', b: 'B', t: 'T', m: 'M', k: 'K', x: 'x', gb: ' GB', tb: ' TB', '%': '%' };
// Un numero nudo («4», «3.5») sulla copertina non dice niente: valgono solo i confronti («23 of 40», «9 vs 12») e i numeri
// con l'unità («66B active», «12.8%», «$40»). Si scartano i numeri che il titolo dice già.
export function dalTesto(testo, titolo = '') {
  const righe = String(testo || '').split(/\r?\n/)
    .filter((r) => !/^\s*\d+:\d\d/.test(r) && !/https?:|^\s*(Full story|Sources?|Chapters):/i.test(r));
  const numeriTitolo = new Set((String(titolo).match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '')));
  const confronti = [], conParola = [], soli = [];
  const re = /(^|[\s(])(\$?\d+(?:[.,]\d+)?)(?:\s?(%|x|GB|TB|billion|trillion|million|times|[BMKT])(?![A-Za-z0-9]))?(?:\s+(of|vs)\s+(\$?\d+(?:[.,]\d+)?)(?![\d.,]*[A-Za-z]))?(?:\s+([A-Za-z]{3,12})(?![\w-]))?/g;
  for (const r of righe) {
    for (const m of r.matchAll(re)) {
      const [, , n, u, ov, n2, dopo] = m;
      if (!u && !ov && !n.startsWith('$')) continue;
      if (numeriTitolo.has(n.replace(/[$,]/g, '')) && !ov) continue;
      const num = n + (u ? UNITA[u.toLowerCase()] : '');
      if (ov) { confronti.push(`${num} ${ov} ${n2}`); continue; }
      if (dopo && !MESI.test(dopo) && !VUOTE.has(dopo.toLowerCase()) && !/^(per|and|but|than|on|at)$/i.test(dopo)) conParola.push(`${num} ${dopo}`);
      else soli.push(num);
    }
  }
  return [...new Set([...confronti, ...conParola, ...soli])];
}

// skill e guide: le parole in fondo alla prima riga della descrizione che il titolo non ha già detto
// («Creates specs before coding.» → «Before coding»)
export function codaDescr(testo, titolo) {
  const delTitolo = new Set(piene(titolo));
  const w = String(testo || '').split(/\r?\n/)[0].replace(/[.,;:!?]+/g, ' ').split(/\s+/).filter(Boolean);
  const coda = [];
  for (let i = w.length - 1; i >= 0 && !parole(w[i]).some((x) => delTitolo.has(x)); i--) coda.unshift(w[i]);
  while (coda.length && VUOTE.has(coda[0].toLowerCase())) coda.shift();
  const su = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  return [3, 2, 1].filter((n) => coda.length >= n).map((n) => su(coda.slice(-n).join(' '))).filter((s) => !VUOTE.has(s.toLowerCase()));
}

// la riserva parte da un punto diverso per ogni video, così due video senza numeri non hanno la stessa copertina
export function ruota(lista, chiave = '') {
  let h = 0;
  for (const c of String(chiave)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const i = h % lista.length;
  return [...lista.slice(i), ...lista.slice(0, i)];
}

// la prima proposta con 1-3 parole e nessuna parola piena del titolo
export function scegli(proposte = [], titolo = '', riserva = RISERVA) {
  const delTitolo = new Set(piene(titolo));
  for (const p of [...proposte, ...riserva]) {
    const s = String(p || '').replace(/\s+/g, ' ').trim();
    const n = s.split(' ').filter(Boolean).length;
    if (!s || n > 3 || s.length > 22) continue;
    if (piene(s).some((x) => delTitolo.has(x))) continue;
    return s;
  }
  return '';
}

// una riga se è corta, altrimenti due il più possibile pari
export function righe(s) {
  const w = s.split(' ');
  if (s.length <= 11 || w.length === 1) return [s];
  let meglio = null;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
    const d = Math.abs(a.length - b.length);
    if (!meglio || d < meglio.d) meglio = { d, r: [a, b] };
  }
  return meglio.r;
}

export function disegna(file, testo) {
  const [W, H] = [1280, 720];
  const r = righe(testo);
  const lungo = Math.max(...r.map((x) => x.length));
  // Source Serif 4: una lettera è larga circa 0,52 volte la dimensione del carattere
  const size = Math.min(r.length === 1 ? 210 : 170, Math.floor((W - 160) / (lungo * 0.52)));
  const passo = Math.round(size * 1.08);
  const y0 = Math.round(H / 2 - (passo * r.length) / 2 + size * 0.06);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miniatura-'));
  const font = path.join(tmp, 'serif.ttf'), mono = path.join(tmp, 'mono.ttf');
  fs.copyFileSync(path.join(QUI, 'fonti', 'Source_Serif_4.ttf'), font);
  fs.copyFileSync(path.join(QUI, 'fonti', 'JetBrains_Mono.ttf'), mono);
  const filtri = [`scale=${W}:${H}`, 'boxblur=22:2', `drawbox=x=0:y=0:w=${W}:h=${H}:color=0xF7F3EC@0.82:t=fill`];
  r.forEach((riga, i) => {
    const t = path.join(tmp, `r${i}.txt`);
    fs.writeFileSync(t, riga);
    const colore = i === r.length - 1 ? '0xD7281E' : '0x15120F';
    filtri.push(`drawtext=fontfile=serif.ttf:expansion=none:textfile=r${i}.txt:fontsize=${size}:fontcolor=${colore}:borderw=3:bordercolor=${colore}:x=(w-text_w)/2:y=${y0 + i * passo}`);
  });
  fs.writeFileSync(path.join(tmp, 'marchio.txt'), 'FreeLLMArena');
  filtri.push('drawtext=fontfile=mono.ttf:textfile=marchio.txt:fontsize=34:fontcolor=0x1F7A4D:x=48:y=40');
  const fuori = path.join(tmp, 'out.jpg');
  const p = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', path.resolve(file), '-vf', filtri.join(','), '-frames:v', '1', '-q:v', '2', fuori], { cwd: tmp, encoding: 'utf8' });
  if (p.status !== 0) { fs.rmSync(tmp, { recursive: true, force: true }); throw new Error(`Copertina non disegnata: ${p.stderr}`); }
  fs.copyFileSync(fuori, file);
  fs.rmSync(tmp, { recursive: true, force: true });
}

// copertina di un video lungo: niente per i verticali (Short)
export function copertina(file, info) {
  if (info.formato && info.formato.h > info.formato.w) return '';
  const dim = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path.resolve(file)], { encoding: 'utf8' });
  const [w, h] = String(dim.stdout || '').trim().split(',').map(Number);
  if (!(w > h)) return '';
  const skill = /^(breve-)?(skill|tutorial)-/.test(info.nome || '');
  const proposte = [...(info.miniatura || []), ...dalTesto(info.descrizione, info.titolo), ...(skill ? codaDescr(info.descrizione, info.titolo) : [])];
  const testo = scegli(proposte, info.titolo || '', ruota(skill ? RISERVA_SKILL : RISERVA, info.nome || info.titolo));
  if (!testo) return '';
  disegna(file, testo);
  return testo;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [file, fileInfo] = process.argv.slice(2);
  const info = JSON.parse(fs.readFileSync(fileInfo, 'utf8'));
  const testo = info.miniaturaFatta ? '' : copertina(file, info);
  // il segno «miniaturaFatta» evita che controlla-release.mjs la disegni una seconda volta sopra la prima
  if (testo) fs.writeFileSync(fileInfo, JSON.stringify({ ...info, miniaturaFatta: testo }, null, 1));
  console.log(testo ? `Copertina: «${testo}»` : 'Copertina: fotogramma (Short o nessuna proposta valida)');
}
