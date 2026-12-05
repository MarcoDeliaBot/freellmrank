// Il passaggio che ogni video fa prima di andare su YouTube (Marco, 5/12/2026: «il flusso n8n deve fare quei passaggi di
// copertina, titolo delle skill, nome video e trattini», per TUTTI i video, anche quelli fatti a mano).
// Lavora sui file di una release (<nome>.json, <nome>.jpg, <nome>.mp4) e:
//   1. trattini: U+2010 e U+2011 diventano «-» in titolo, descrizione, tag e localizzazioni (5 titoli su 40 li avevano);
//   2. titolo delle skill: «referrals: Agent Skill» diventa «referrals: Referral and affiliate programs…» dalla scheda in contenuti/skills;
//   3. nome nel titolo: il nome del soggetto (un tag che sta anche nel nome della release) entro i primi 40 caratteri, se no va davanti;
//   4. tag mai vuoti;
//   5. copertina dei video lunghi: 3 parole sopra il fotogramma (miniatura.mjs), una volta sola (campo «miniaturaFatta»).
// Alla fine segna la release con l'allegato «controllato.txt»: n8n carica solo le release che ce l'hanno (n8n/video-youtube.json).
// Se una regola non si può sistemare da sola (titolo di skill senza scheda, titolo troppo lungo) il segno non si mette e il
// comando esce con errore: il video resta fermo finché qualcuno non lo corregge.
//
// Uso:
//   node script/video-hf/controlla-release.mjs --release <tag>      una release (scarica, sistema, ricarica i file cambiati)
//   node script/video-hf/controlla-release.mjs --in-attesa          tutte le release video non ancora su YouTube e senza segno
//   node script/video-hf/controlla-release.mjs --cartella <dir> --tag <tag>   file locali, senza GitHub (prove)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { copertina } from './miniatura.mjs';
import { titoliSkill, titoloVuoto } from '../skill/titolo-skill.mjs';
import { titoloYT } from '../brag/controllo-yt.mjs';

const RADICE = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
export const SEGNO = 'controllato.txt';
const REPO = process.env.GITHUB_REPOSITORY || 'MarcoDeliaBot/freellmrank';
// tag che non sono il nome di nessuno: non servono a capire di chi parla il video
const GENERICI = new Set(['free-ai', 'free-llm', 'open-source-ai', 'ai', 'llm', 'local-llm', 'shorts', 'freellmarena', 'agent-skills',
  'ai-tools', 'ai-tutorial', 'ai-video', 'ollama', 'large-language-model', 'free-ai-model', 'artificial-intelligence', 'news', 'ai-news']);

const trattini = (v) => typeof v === 'string' ? v.replace(/[‐‑]/g, '-')
  : Array.isArray(v) ? v.map(trattini)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trattini(x)])) : v;
const pezzo = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '');
const piatto = (s) => String(s || '').toLowerCase().replace(/[\s_‐‑]+/g, '-');

export const eShort = (tag, info) => /^video-(breve|nuovo|settimana|gpu|corto)-/.test(tag)
  || !!(info.formato && info.formato.h > info.formato.w) || /#shorts?\b/i.test(info.titolo || '');

// i tag che sono il soggetto del video: compaiono anche nel nome della release (video-modello-ernie-5.5-… → «ERNIE-5.5-…»)
export function soggetti(info, tag) {
  // a parole intere: «elephant-goldfish-model» non sta in «…-elephant-goldfish-modelli-gratis-…»
  const nome = `-${pezzo(info.nome || tag.replace(/^video-/, ''))}-`;
  return [...new Set((info.tag || []).map((t) => String(t).trim()))]
    .filter((t) => { const p = pezzo(t); return p.length >= 3 && !GENERICI.has(p) && !/^[\d.-]+$/.test(p) && nome.includes(`-${p}-`); })
    .sort((a, b) => b.length - a.length);
}

// Le regole sui dati del video (niente file): restituisce le info sistemate, cosa è cambiato e cosa resta da fare a mano.
export function sistemaInfo(info0, { tag, scheda } = {}) {
  const cambi = [], blocchi = [];
  let info = trattini(info0);
  if (JSON.stringify(info) !== JSON.stringify(info0)) cambi.push('trattini normali al posto di U+2010/U+2011');
  const short = eShort(tag, info);
  // titolo delle skill
  if (/^video-(breve-)?skill-/.test(tag) && titoloVuoto(info.titolo)) {
    const nuovo = scheda ? titoloYT(titoliSkill(scheda), { shorts: short }) : '';
    if (nuovo && !titoloVuoto(nuovo)) { cambi.push(`titolo della skill: «${info.titolo}» → «${nuovo}»`); info = { ...info, titolo: nuovo }; }
    else blocchi.push(`titolo della skill senza cosa fa («${info.titolo}»)${scheda ? '' : ': scheda in contenuti/skills non trovata'}`);
  }
  // nome nel titolo
  const chi = soggetti(info, tag);
  if (chi.length) {
    const t = piatto(info.titolo);
    if (!chi.some((c) => { const i = t.indexOf(piatto(c)); return i >= 0 && i <= 40; })) {
      const senza = String(info.titolo || '').replace(/\s*#shorts?\b/gi, '').trim();
      const nuovo = `${chi[0]}: ${senza}${short && /#shorts?\b/i.test(info.titolo || '') ? ' #Shorts' : ''}`;
      if (nuovo.length <= 100) { cambi.push(`nome davanti nel titolo: «${nuovo}»`); info = { ...info, titolo: nuovo }; }
      else blocchi.push(`il nome «${chi[0]}» non è nei primi 40 caratteri del titolo e davanti non ci sta (oltre 100 caratteri)`);
    }
  }
  // tag mai vuoti
  if (!Array.isArray(info.tag) || !info.tag.filter((x) => String(x).trim()).length) {
    const base = chi[0] || String(info.titolo || '').split(/:\s/)[0].replace(/\s*#shorts?\b/gi, '').trim();
    info = { ...info, tag: [...new Set([base, 'free AI', 'FreeLLMArena'].filter(Boolean))] };
    cambi.push(`tag aggiunti: ${info.tag.join(', ')}`);
  }
  return { info, cambi, blocchi, short };
}

const esegui = (cmd, args, opz = {}) => {
  const p = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26, ...opz });
  if (p.status !== 0) throw new Error(`${cmd} ${args.join(' ')}: ${p.stderr || p.stdout}`);
  return p.stdout;
};

// Una cartella con <nome>.json (e .jpg, .mp4): sistema i file sul posto. Restituisce i file cambiati.
export function sistemaCartella(dir, tag, { scaricaMp4 } = {}) {
  const json = fs.readdirSync(dir).find((f) => f.endsWith('.json'));
  if (!json) throw new Error(`${tag}: nessun .json nella release`);
  const nome = json.slice(0, -5), file = (est) => path.join(dir, `${nome}.${est}`);
  const prima = JSON.parse(fs.readFileSync(file('json'), 'utf8'));
  const slug = String(prima.nome || nome).replace(/^(breve-)?skill-/, '');
  const fileScheda = path.join(RADICE, 'contenuti', 'skills', `${slug}.json`);
  const scheda = fs.existsSync(fileScheda) ? JSON.parse(fs.readFileSync(fileScheda, 'utf8')) : null;
  const { info, cambi, blocchi, short } = sistemaInfo(prima, { tag, scheda });
  const cambiati = new Set();
  // copertina dei lunghi, una volta sola
  if (!short && !info.miniaturaFatta) {
    if (!fs.existsSync(file('jpg'))) {
      const mp4 = fs.existsSync(file('mp4')) ? file('mp4') : scaricaMp4 ? scaricaMp4(dir) : '';
      if (mp4) {
        const durata = Number(esegui('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).trim()) || 30;
        esegui('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.round(durata * 0.3)), '-i', mp4, '-frames:v', '1', '-q:v', '2', file('jpg')]);
        cambi.push('copertina presa da un fotogramma (la release non aveva il .jpg)');
      }
    }
    if (fs.existsSync(file('jpg'))) {
      // le skill senza proposte usano le stesse parole di script/skill/video.mjs
      const proposte = !info.miniatura && /^video-(breve-)?skill-/.test(tag) ? { miniatura: ['Teach your agent', 'Free to install', 'One command install'] } : {};
      const testo = copertina(file('jpg'), { ...info, ...proposte });
      if (testo) { info.miniaturaFatta = testo; cambi.push(`copertina: «${testo}»`); cambiati.add(file('jpg')); }
      else blocchi.push('copertina non disegnata (nessuna parola valida o immagine non orizzontale)');
    } else blocchi.push('video lungo senza copertina e senza .mp4 da cui prenderla');
  }
  if (JSON.stringify(info) !== JSON.stringify(prima)) {
    fs.writeFileSync(file('json'), JSON.stringify(info, null, 1));
    cambiati.add(file('json'));
  }
  return { nome, cambi, blocchi, cambiati: [...cambiati] };
}

export function controllaRelease(tag) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-'));
  try {
    esegui('gh', ['release', 'download', tag, '-R', REPO, '-p', '*.json', '-p', '*.jpg', '-D', dir, '--clobber']);
    const scaricaMp4 = (d) => { esegui('gh', ['release', 'download', tag, '-R', REPO, '-p', '*.mp4', '-D', d, '--clobber']); return path.join(d, fs.readdirSync(d).find((f) => f.endsWith('.mp4'))); };
    const r = sistemaCartella(dir, tag, { scaricaMp4 });
    if (r.cambiati.length) esegui('gh', ['release', 'upload', tag, '-R', REPO, '--clobber', ...r.cambiati]);
    if (!r.blocchi.length) {
      const segno = path.join(dir, SEGNO);
      fs.writeFileSync(segno, [`controllato ${new Date().toISOString()}`, ...r.cambi.map((c) => `- ${c}`)].join('\n') + '\n');
      esegui('gh', ['release', 'upload', tag, '-R', REPO, '--clobber', segno]);
    }
    return r;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// release video non ancora sul canale (contenuti/youtube.json) e senza segno; anche le bozze, così sono pronte quando escono
export function inAttesa() {
  const canale = JSON.parse(fs.readFileSync(path.join(RADICE, 'contenuti', 'youtube.json'), 'utf8'));
  const lista = JSON.parse(esegui('gh', ['release', 'list', '-R', REPO, '-L', '400', '--json', 'tagName,createdAt']));
  return lista.filter((r) => r.tagName.startsWith('video-') && !r.tagName.endsWith('-it') && r.createdAt >= '2026-10-25T00:00:00Z'
    && !canale[r.tagName.slice(6)])
    .filter((r) => !JSON.parse(esegui('gh', ['release', 'view', r.tagName, '-R', REPO, '--json', 'assets'])).assets.some((a) => a.name === SEGNO))
    .map((r) => ({ tag: r.tagName, creato: r.createdAt }));
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const a = process.argv.slice(2), val = (k) => a[a.indexOf(k) + 1];
  // La corsa fallisce (e GitHub manda la mail) per un errore o per un video fermo appena uscito; i video fermi da prima
  // si elencano soltanto, così il giro ogni 15 minuti non riempie la posta con lo stesso avviso.
  let avvisi = 0;
  const mostra = (tag, r, nuovo = true) => {
    console.log(`${tag}: ${r.blocchi.length ? 'FERMO' : 'ok'}`);
    for (const c of r.cambi) console.log(`  - ${c}`);
    for (const b of r.blocchi) console.log(`  ! ${b}`);
    if (r.blocchi.length && nuovo) avvisi++;
  };
  if (a.includes('--cartella')) mostra(val('--tag'), sistemaCartella(val('--cartella'), val('--tag')));
  else {
    const lista = a.includes('--in-attesa') ? inAttesa() : [{ tag: val('--release'), creato: new Date().toISOString() }];
    console.log(`Release da controllare: ${lista.length}`);
    for (const { tag, creato } of lista) {
      try { mostra(tag, controllaRelease(tag), Date.now() - Date.parse(creato) < 20 * 60e3); }
      catch (e) { console.log(`${tag}: ERRORE ${e.message}`); avvisi++; }
    }
  }
  if (avvisi) { console.log(`Da guardare: ${avvisi} (n8n non carica i video fermi finché non sono a posto)`); process.exit(1); }
}
