// Bollino «update» nel menu, acceso da solo (9/12/2026, richiesta di Marco).
// Una pagina è «aggiornata» se negli ultimi GIORNI giorni un commit fatto a mano (non dai robot
// che rinfrescano dati e notizie ogni giorno) ha toccato uno dei suoi file. Senza storia git
// (cartella senza .git, o copia troppo corta) non si accende niente: meglio nessun bollino che uno falso.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const GIORNI = 14;
const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// voce del menu → file che fanno la pagina (cartelle con la barra finale)
// solo file propri della pagina: style.css o comune.mjs cambiano tutte le pagine e non contano.
export const FILE_PAGINE = {
  '/arena.html': ['script/sito/arena.mjs', 'sorgente/arena.js', 'sorgente/arena-leaderboard.js', 'sorgente/arena-mia.mjs'],
  '/audio.html': ['script/sito/audio.mjs', 'sorgente/audio-piper.js', 'sorgente/audio-try.js'],
  '/music.html': ['script/sito/musica.mjs', 'sorgente/music.js'],
  '/decision.html': ['script/sito/decisioni.mjs', 'sorgente/decision.js'],
  '/models.html': ['script/sito/modelli.mjs', 'sorgente/models.js'],
  '/compare.html': ['sorgente/compare.js'],
  '/3d-models.html': ['script/sito/tred.mjs'],
  '/always-on-agents.html': ['script/sito/agenti.mjs'],
  '/free-ai-api.html': ['script/sito/api-gratuite.mjs', 'sorgente/free-api.js'],
  '/uncensored-models.html': ['script/sito/uncensored.mjs', 'sorgente/uncensored.js'],
  '/home.html': ['sorgente/run-at-home.js', 'sorgente/run-at-home-testi.mjs', 'sorgente/calc.mjs'],
  '/gpus.html': ['script/sito/gpus.mjs', 'sorgente/gpus.js', 'sorgente/gpu-table.mjs'],
  '/blog/free-cloud-gpus-for-ai.html': ['contenuti/blog/free-cloud-gpus-for-ai.md'],
  '/ram.html': ['script/sito/ram.mjs'],
  '/ai-pcs.html': ['script/sito/pc.mjs'],
  '/apps.html': ['script/sito/app.mjs', 'sorgente/apps.js'],
  '/skills.html': ['script/sito/skill-archivio.mjs'],
  '/tutorials.html': ['script/sito/skill-tutorial.mjs', 'contenuti/video-guide/'],
};

// 10/12/2026 (Marco: «quando il radar trova nuove opportunità appare update? Sì, accendilo»): le pagine dei radar
// si accendono anche quando il radar aggiunge una voce nuova (non a ogni giro: i commit del robot restano esclusi).
// Si legge l'elenco «cambi» che il radar scrive già, con la data di ogni novità.
export const NOVITA_RADAR = {
  '/free-ai-api.html': { file: 'dati/api-gratuite.json', cosa: ['nuova'] },
  '/uncensored-models.html': { file: 'dati/uncensored.json', cosa: ['nuovo'] },
};

export function novitaRecente(href, oggi = new Date()) {
  const r = NOVITA_RADAR[href];
  if (!r) return false;
  try {
    const dati = JSON.parse(fs.readFileSync(path.join(RADICE, r.file), 'utf8'));
    const limite = new Date(oggi.getTime() - GIORNI * 864e5).toISOString().slice(0, 10);
    return (dati.cambi || []).some((c) => r.cosa.includes(c.cosa) && String(c.data) >= limite);
  } catch { return false; }
}

const robot = (email) => /\[bot\]|github-actions/i.test(email);

let toccati = null; // file toccati a mano negli ultimi GIORNI giorni
function fileToccati() {
  if (toccati) return toccati;
  toccati = new Set();
  try {
    const git = (args) => execFileSync('git', args, { cwd: RADICE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
    // copia corta (alcuni servizi di build clonano solo l'ultimo commit): si prova ad allungarla
    if (git(['rev-parse', '--is-shallow-repository']).trim() === 'true') {
      try { git(['fetch', '--quiet', `--shallow-since=${GIORNI + 2} days ago`, 'origin']); } catch { /* senza rete: si resta senza bollini */ }
    }
    const uscita = git(['log', `--since=${GIORNI} days ago`, '--no-merges', '--format=@@%ae', '--name-only']);
    let umano = false;
    for (const riga of uscita.split('\n')) {
      if (riga.startsWith('@@')) umano = !robot(riga.slice(2));
      else if (riga && umano) toccati.add(riga.trim());
    }
  } catch { /* niente git: nessun bollino */ }
  return toccati;
}

// true se la pagina del menu è stata cambiata a mano di recente
export function aggiornata(href) {
  const file = FILE_PAGINE[href];
  if (novitaRecente(href)) return true;
  if (!file) return false;
  const t = fileToccati();
  return file.some((f) => (f.endsWith('/') ? [...t].some((x) => x.startsWith(f)) : t.has(f)));
}
