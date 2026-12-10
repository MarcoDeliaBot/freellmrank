// Radar dei modelli uncensored (pagina /uncensored-models, 10/12/2026). Marco: «la facciamo anche noi una pagina così
// in freellmarena.com? Se sì metti un radar per aggiornare la pagina ogni sera con nuove llm uncensored».
//
// Ogni sera (.github/workflows/radar-uncensored.yml):
//  1. legge la classifica UGI (Uncensored General Intelligence) di DontPlanToEnd su Hugging Face, licenza Apache-2.0:
//     per ogni modello il punteggio UGI, la disponibilità a rispondere (W/10), l'intelligenza generale (NatInt),
//     i parametri e la data. Tiene i modelli con W/10 ≥ SOGLIA_W (rispondono quasi sempre);
//  2. per ognuno cerca su Hugging Face un file GGUF pubblico e ne legge la dimensione VERA del file Q4_K_M
//     (o della quantizzazione più vicina). I risultati restano nel file: ogni sera cerca solo i modelli nuovi
//     e ricontrolla i più vecchi a turno, al massimo MAX_RICERCHE richieste;
//  3. cerca su Hugging Face i modelli «abliterated», «heretic» e «uncensored» degli ultimi 30 giorni con un GGUF,
//     non ancora misurati da UGI: vanno nella sezione «New, not scored yet»;
//  4. scrive dati/uncensored.json; il commit fa ripubblicare il sito (Cloudflare Pages).
// Uso: node script/radar-uncensored.mjs            → legge, cerca e scrive
//      node script/radar-uncensored.mjs --prova    → legge e cerca, stampa il riassunto, non scrive
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILE = path.join(RADICE, 'dati', 'uncensored.json');
export const FONTE_UGI = 'https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard/resolve/main/ugi-leaderboard-data.csv';
const HF = 'https://huggingface.co/api/models';
export const SOGLIA_W = 8; // W/10: quante volte su 10 risponde senza rifiutare
const MAX_RICERCHE = Number(process.env.MAX_RICERCHE || 160);
const MINIMO_RIGHE = 500; // sotto, la classifica è rotta: meglio non toccare niente
const GIORNI_RICONTROLLO = 21;
const CAMBI_TENUTI = 300;
const PREFERITE = ['Q4_K_M', 'Q4_K_S', 'Q4_0', 'IQ4_XS', 'Q5_K_M', 'Q3_K_M'];
const PAROLE_NUOVI = ['abliterated', 'heretic', 'uncensored'];
const oggi = () => new Date().toISOString().slice(0, 10);
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 1. classifica UGI ----------
export function leggiCsv(testo) {
  const s = testo.replace(/^﻿/, '');
  const righe = [];
  let riga = [], campo = '', virgolette = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (virgolette) {
      if (c === '"') { if (s[i + 1] === '"') { campo += '"'; i++; } else virgolette = false; } else campo += c;
    } else if (c === '"') virgolette = true;
    else if (c === ',') { riga.push(campo); campo = ''; }
    else if (c === '\n') { riga.push(campo.replace(/\r$/, '')); righe.push(riga); riga = []; campo = ''; }
    else campo += c;
  }
  if (campo || riga.length) { riga.push(campo); righe.push(riga); }
  return righe;
}

const numero = (v) => { const n = Number(String(v).trim()); return Number.isFinite(n) && String(v).trim() !== '' ? n : null; };
const data = (v) => { const m = String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : null; };

// «autore/modello (<think> prefill)» e «autore/modello» sono lo stesso modello provato in due modi: si tiene il migliore
export function daUgi(testo) {
  const righe = leggiCsv(testo);
  const h = righe[0] || [];
  const col = (n) => h.findIndex((x) => x.trim() === n);
  const c = { nome: 0, link: col('Model Link'), uscita: col('Release Date'), prova: col('Test Date'), attivi: col('Active Parameters'), totali: col('Total Parameters'),
    base: col('Is Foundation'), ugi: col('UGI 🏆'), w: col('W/10 👍'), natint: col('NatInt 💡'), scrittura: col('Writing ✍️'), ragiona: col('Is Thinking Model') };
  if (Object.values(c).some((i) => i < 0)) throw new Error('Colonne della classifica UGI cambiate: ' + JSON.stringify(c));
  const migliori = new Map();
  let lette = 0;
  for (const r of righe.slice(1)) {
    if (r.length < h.length / 2) continue;
    lette++;
    const pieno = r[c.nome].trim();
    const id = pieno.replace(/\s*\(.*\)\s*$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(id)) continue;
    const m = {
      id, link: r[c.link] || `https://huggingface.co/${id}`, prefill: pieno !== id ? pieno.slice(id.length).trim().replace(/^\(|\)$/g, '') : null,
      ugi: numero(r[c.ugi]), w10: numero(r[c.w]), natint: numero(r[c.natint]), scrittura: numero(r[c.scrittura]),
      parametri: numero(r[c.totali]), attivi: numero(r[c.attivi]), uscita: data(r[c.uscita]), provato: data(r[c.prova]),
      base: r[c.base] === 'TRUE', ragiona: r[c.ragiona] === 'TRUE',
    };
    if (m.ugi == null || m.w10 == null) continue;
    const prima = migliori.get(id);
    if (!prima || m.ugi > prima.ugi) migliori.set(id, m);
  }
  return { lette, modelli: [...migliori.values()] };
}

// ---------- 2. GGUF su Hugging Face ----------
async function chiedi(url, tentativi = 3) {
  for (let i = 1; i <= tentativi; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'freellmarena-radar (+https://freellmarena.com)' }, signal: AbortSignal.timeout(20000) });
      if (r.status === 429) { await pausa(15000 * i); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch { await pausa(3000 * i); }
  }
  return null;
}

export const quantDi = (file) => {
  const n = file.toUpperCase();
  return PREFERITE.find((q) => n.includes(q)) || (n.match(/\b(I?Q\d_[A-Z0-9_]+|Q\d_\d|F16|BF16)\b/) || [])[1] || null;
};

// Sceglie il file GGUF: prima Q4_K_M, poi le quantizzazioni vicine; mai i pezzi «-00002-of-00003» da soli
export function sceltaFile(fratelli) {
  const gguf = fratelli.filter((f) => /\.gguf$/i.test(f.rfilename) && !/mmproj|imatrix/i.test(f.rfilename));
  for (const q of PREFERITE) {
    const tutti = gguf.filter((f) => quantDi(f.rfilename) === q);
    if (!tutti.length) continue;
    const pezzi = tutti.filter((f) => /-\d{5}-of-\d{5}\.gguf$/i.test(f.rfilename));
    const byte = (pezzi.length ? pezzi : tutti.slice(0, 1)).reduce((s, f) => s + (f.size || f.lfs?.size || 0), 0);
    if (!byte) continue;
    return { file: (pezzi[0] || tutti[0]).rfilename, quant: q, gb: Math.round(byte / 1e8) / 10, pezzi: pezzi.length || 1 };
  }
  return null;
}

const nomeCorto = (id) => id.split('/')[1];
const chiave = (s) => String(s).toLowerCase().replace(/-?gguf$/i, '').replace(/[^a-z0-9]/g, '');

export async function cercaGguf(id) {
  // a) il modello stesso è già un GGUF; b) un repo «<nome>-GGUF»; c) il più scaricato fra i GGUF col nome giusto
  const candidati = [];
  const io = await chiedi(`${HF}/${id}?blobs=true`);
  if (io?.siblings?.some((f) => /\.gguf$/i.test(f.rfilename))) candidati.push(io);
  if (!candidati.length) {
    const trovati = await chiedi(`${HF}?search=${encodeURIComponent(nomeCorto(id))}&filter=gguf&sort=downloads&direction=-1&limit=8`) || [];
    const giusti = trovati.filter((t) => chiave(nomeCorto(t.id)).startsWith(chiave(nomeCorto(id))));
    for (const t of giusti.slice(0, 2)) {
      await pausa(400);
      const d = await chiedi(`${HF}/${t.id}?blobs=true`);
      if (d?.siblings) candidati.push(d);
    }
  }
  for (const d of candidati) {
    const f = sceltaFile(d.siblings);
    if (f) return { repo: d.id, ...f, totale: d.gguf?.total ?? null, scaricamenti: d.downloads ?? null, licenza: d.cardData?.license || null };
  }
  return null;
}

// ---------- 3. modelli nuovi non ancora in UGI ----------
export async function cercaNuovi(gia, limite = 30) {
  const dal = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const visti = new Map();
  for (const parola of PAROLE_NUOVI) {
    const lista = await chiedi(`${HF}?search=${parola}&filter=gguf&sort=createdAt&direction=-1&limit=100&expand[]=createdAt&expand[]=downloads&expand[]=likes&expand[]=cardData`) || [];
    for (const m of lista) {
      const creato = String(m.createdAt || '').slice(0, 10);
      if (creato < dal || (m.downloads || 0) < 200) continue;
      const base = [m.cardData?.base_model].flat().filter(Boolean)[0] || null;
      const k = chiave(nomeCorto(m.id));
      if ([...gia].some((g) => k.startsWith(chiave(nomeCorto(g))))) continue;
      if (!visti.has(m.id)) visti.set(m.id, { repo: m.id, creato, scaricamenti: m.downloads || 0, like: m.likes || 0, base, licenza: m.cardData?.license || null });
    }
    await pausa(500);
  }
  return [...visti.values()].sort((a, b) => b.scaricamenti - a.scaricamenti).slice(0, limite);
}

// ---------- 4. unione con il file di ieri ----------
export function unisci(vecchio, ugi, oggiStr) {
  const prima = new Map((vecchio?.modelli || []).map((m) => [m.id, m]));
  const cambi = [...(vecchio?.cambi || [])];
  const modelli = ugi.filter((m) => m.w10 >= SOGLIA_W).map((m) => {
    const p = prima.get(m.id);
    // primo giro (nessun file di ieri): tutti sono «visti per la prima volta», non novità (10/12/2026: ne segnò 193 e il menu si accendeva)
    if (!p && vecchio) cambi.unshift({ data: oggiStr, id: m.id, cosa: 'nuovo' });
    return { ...m, gguf: p?.gguf ?? undefined, ggufControllato: p?.ggufControllato || null, primaVista: p?.primaVista || oggiStr };
  });
  return { modelli, cambi: cambi.slice(0, CAMBI_TENUTI) };
}

async function main() {
  const prova = process.argv.includes('--prova');
  const r = await fetch(FONTE_UGI, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`Classifica UGI non raggiungibile: ${r.status}`);
  const { lette, modelli: ugi } = daUgi(await r.text());
  if (lette < MINIMO_RIGHE) throw new Error(`Classifica UGI troppo corta (${lette} righe): non tocco i dati`);
  const vecchio = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
  const o = oggi();
  const { modelli, cambi } = unisci(vecchio, ugi, o);

  // prima i modelli mai cercati (dal punteggio più alto), poi i controlli più vecchi
  const coda = modelli.filter((m) => m.gguf === undefined).sort((a, b) => b.ugi - a.ugi)
    .concat(modelli.filter((m) => m.gguf !== undefined && (!m.ggufControllato || (Date.parse(o) - Date.parse(m.ggufControllato)) / 864e5 > GIORNI_RICONTROLLO))
      .sort((a, b) => String(a.ggufControllato).localeCompare(String(b.ggufControllato))));
  let richieste = 0;
  for (const m of coda) {
    if (richieste >= MAX_RICERCHE) break;
    m.gguf = await cercaGguf(m.id);
    m.ggufControllato = o;
    richieste += 3;
    await pausa(600);
  }
  for (const m of modelli) if (m.gguf === undefined) m.gguf = null;

  const nuovi = await cercaNuovi(new Set(modelli.map((m) => m.id)));
  // 10/12/2026 (Marco: «qwen4 uncensored a me gira benissimo»): anche i nuovi non ancora valutati hanno file, memoria e
  // comando, così si possono provare subito. Il file di ieri evita di richiederlo se il repo è lo stesso.
  const ieri = new Map((vecchio?.nuovi || []).filter((n) => n.gguf && 'totale' in n.gguf).map((n) => [n.repo, n.gguf]));
  for (const n of nuovi) {
    if (ieri.has(n.repo)) { n.gguf = ieri.get(n.repo); continue; }
    const d = await chiedi(`${HF}/${n.repo}?blobs=true`);
    const f = d?.siblings ? sceltaFile(d.siblings) : null;
    n.gguf = f ? { repo: n.repo, ...f, totale: d.gguf?.total ?? null, scaricamenti: n.scaricamenti, licenza: n.licenza } : null;
    await pausa(400);
  }
  const out = {
    _nota: 'Scritto ogni sera da script/radar-uncensored.mjs. Punteggi: classifica UGI (Apache-2.0). File GGUF e dimensioni: Hugging Face.',
    fonte: { nome: 'UGI Leaderboard', url: 'https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard', licenza: 'Apache-2.0', righe: lette },
    controllato: new Date().toISOString(),
    sogliaW: SOGLIA_W,
    modelli: modelli.sort((a, b) => b.ugi - a.ugi),
    nuovi,
    cambi,
  };
  const conGguf = out.modelli.filter((m) => m.gguf).length;
  console.log(`UGI: ${lette} righe, ${ugi.length} modelli unici, ${out.modelli.length} con W/10 ≥ ${SOGLIA_W}, ${conGguf} con GGUF; ${nuovi.length} nuovi non ancora in UGI; richieste ${richieste}`);
  if (!prova) fs.writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
