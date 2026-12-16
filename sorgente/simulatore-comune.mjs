// Pezzi comuni al simulatore «Run at home» (run-at-home.js) e al confronto fra due PC (compare-pcs.js):
// voto a lettere, elenco dei modelli di una categoria, riconoscimento della scheda video nel browser.
// 16/12/2026, Marco: «le prime tre» funzioni viste su canirun.ai (voto e riepilogo, modello di Hugging Face, due PC).
import { analizza } from './architettura.mjs';

export const LETTURA = 8; // token al secondo: una persona legge comoda più o meno a questa velocità
export const SOLO_PESI = new Set(['image', 'video', 'edit', 'i2v', 'vedit']); // immagini e video: niente contesto testuale
export const CONTESTI = [2048, 4096, 8192, 16384, 32768, 65536, 131072, 262144];

// Voto a lettere per un risultato di simula(): dice in una lettera come va il modello su quel PC.
// S = tutto nella GPU e almeno 3 volte più veloce della lettura; A = nella GPU e più veloce della lettura;
// B = nella GPU ma più lento della lettura, oppure con la RAM e ancora più veloce della lettura;
// C = con la RAM, lento (almeno 2 token al secondo); D = con la RAM, molto lento; F = non entra.
// Modelli di immagini e video (niente velocità): S nella GPU, C con la RAM, F se non entra.
export const VOTI = ['S', 'A', 'B', 'C', 'D', 'F'];
export function voto(r, soloPesi = false) {
  if (r.dove === 'no') return 'F';
  if (soloPesi || r.vel == null) return r.dove === 'gpu' ? 'S' : 'C';
  if (r.dove === 'gpu') return r.vel >= 3 * LETTURA ? 'S' : r.vel >= LETTURA ? 'A' : 'B';
  return r.vel >= LETTURA ? 'B' : r.vel >= 2 ? 'C' : 'D';
}
// gruppi del riepilogo: «va bene» (S, A), «funziona ma lento» (B, C, D), «troppo grande» (F)
export const gruppoVoto = (v) => (v === 'S' || v === 'A' ? 'ok' : v === 'F' ? 'no' : 'lento');

// Tutti i modelli aperti di una categoria, nello stesso ordine del simulatore: votati da Arena, poi (in Chat) quelli del
// Chat Index, poi i 25 piccoli più scaricati senza voti (dal più grande), poi i nuovi non ancora votati.
export function elencoModelli(dati, categoria) {
  const cat = dati.categorie.find((c) => c.id === categoria);
  const visti = new Set();
  const lista = [];
  const metti = (m) => { visti.add(m.hf.repo); lista.push(m); };
  for (const m of cat.modelli) if (m.aperto && m.hf && !visti.has(m.hf.repo)) metti(m);
  if (categoria === 'chat') for (const p of dati.chatIndice?.modelli || []) if (p.hf && !visti.has(p.hf.repo)) metti({ ...p, indice: true });
  const ammessi = (p) => p.cat.includes(categoria) || (categoria === 'code' && p.cat.includes('chat'));
  const popolari = (dati.piccoli || []).filter((p) => ammessi(p) && !visti.has(p.hf.repo)).slice(0, 25).sort((a, b) => b.hf.b - a.hf.b);
  for (const p of popolari) metti({ ...p, senzaVoti: true, licenza: '' });
  for (const p of dati.nuovi || []) if (p.hf && ammessi(p) && !visti.has(p.hf.repo)) metti({ ...p, senzaVoti: true, nuovo: true, licenza: '' });
  return { cat, lista };
}

// ---------- riconoscimento della scheda video ----------
// Il browser dichiara il nome della GPU attraverso WebGL (es. "ANGLE (AMD, AMD Radeon RX 7900 XTX ...)").
// Chiediamo la GPU potente: sui PC con grafica integrata altrimenti risponde quella.
export function nomeGpu() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { powerPreference: 'high-performance' }) || c.getContext('experimental-webgl');
    if (!gl) return null;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  } catch { return null; }
}
const norma = (s) => s.toLowerCase().replace(/geforce|radeon|nvidia|amd|intel|\(tm\)|graphics/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
export function trovaScheda(nome, schede) {
  const n = ' ' + norma(nome) + ' ';
  // «RTX 3050 Laptop GPU»: la versione da portatile ha memoria e banda sue
  const portatile = /\b(laptop|mobile)\b/.test(n);
  const codici = [
    /\b(rtx\s?(?:pro\s)?\d{4}(?:\s?ti)?(?:\s?super)?(?:\sada)?)\b/, /\b(gtx\s?\d{4}(?:\s?ti)?(?:\s?super)?)\b/, /\b(rtx\s?a\d{4})\b/, /\b(rx\s?\d{4}(?:\s?(?:xtx|xt|gre))?)\b/,
    /\b(arc\s?[ab]\d{3})\b/, /\b(m\d\s?(?:pro|max|ultra)?)\b/, /\b([ah]\d{3})\b/,
  ];
  for (const re of codici) {
    const k = re.exec(n);
    if (!k) continue;
    // la scheda del catalogo il cui nome contiene il codice; se non c'è, si accorcia il codice
    // ("rtx 4070 super" → "rtx 4070", che nel catalogo è "RTX 4070 / 4070 Super", stessi dati)
    const parole = k[1].split(/\s+/);
    for (let fine = parole.length; fine >= Math.min(2, parole.length); fine--) {
      const codice = parole.slice(0, fine).join(' ');
      const cand = schede.filter((s) => (' ' + norma(s.nome) + ' ').includes(' ' + codice + ' ') || norma(s.nome).replace(/ /g, '').includes(codice.replace(/ /g, '')));
      // vince chi aggiunge meno varianti (ti, super, xt…) che il browser non ha dichiarato
      const extra = (s) => {
        const w = norma(s.nome).match(/\b(ti|super|xtx|xt|gre|ada|pro|max|ultra|laptop)\b/g) || [];
        return w.filter((x) => !parole.includes(x) && !(portatile && x === 'laptop')).length + (portatile && !w.includes('laptop') ? 1 : 0);
      };
      // a parità vince il nome più corto, senza contare la memoria («RTX 3060 12 GB» e «8 GB»: resta la prima del catalogo)
      const lung = (s) => s.nome.replace(/\s\d+ GB$/, '').length;
      if (cand.length) return cand.sort((a, b) => extra(a) - extra(b) || lung(a) - lung(b))[0];
    }
  }
  return null;
}
// 24/10/2026, PC di Marco: Chrome rispondeva «Microsoft Basic Render Driver» (accelerazione hardware spenta o driver
// non usato dal browser). È un disegnatore software, non la scheda: proviamo WebGPU e, se niente, lo diciamo chiaro
export const SOFTWARE = /basic render driver|swiftshader|llvmpipe|software rasterizer|microsoft basic/i;
export async function nomeWebGpu() {
  try {
    const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    const i = a?.info || (await a?.requestAdapterInfo?.());
    return i ? [i.vendor, i.architecture, i.device, i.description].filter(Boolean).join(' ') : null;
  } catch { return null; }
}
// nome della GPU del visitatore (WebGL, poi WebGPU se WebGL dà un disegnatore software); null se il browser non lo dice
export async function leggiGpu() {
  let nome = nomeGpu();
  if (!nome || SOFTWARE.test(nome)) nome = (await nomeWebGpu()) || nome;
  return nome;
}
export const sembraIntegrata = (nome) => /integrated|radeon\(tm\) graphics|uhd|iris|apple gpu/i.test(nome);

// ---------- un modello qualsiasi di Hugging Face ----------
// «Qwen/Qwen3-8B», «https://huggingface.co/Qwen/Qwen3-8B/tree/main» → «Qwen/Qwen3-8B»; null se non è un repository
export function repoDa(testo) {
  const s = String(testo || '').trim().replace(/^https?:\/\/(www\.)?(huggingface\.co|hf\.co)\//i, '').replace(/[?#].*$/, '');
  const k = /^([\w.-]+)\/([\w.-]+)/.exec(s);
  if (!k || k[1] === 'datasets' || k[1] === 'spaces' || k[1] === 'models') return null;
  return `${k[1]}/${k[2]}`;
}

// Legge da Hugging Face numero di parametri e architettura, nello stesso formato di data.json (m.hf), così il simulatore
// lo tratta come gli altri. Errori: Error con .codice = 'nonTrovato' | 'rete' | 'senzaParametri' | 'nonTesto'.
const IMMAGINI = /text-to-image|image-to-image|text-to-video|image-to-video|video/;
const errore = (codice) => Object.assign(new Error(codice), { codice });
async function json(url) {
  let r;
  try { r = await fetch(url); } catch { throw errore('rete'); }
  if (r.status === 401 || r.status === 403 || r.status === 404) throw errore('nonTrovato');
  if (!r.ok) throw errore('rete');
  return r.json();
}
async function config(repo) {
  try { const r = await fetch(`https://huggingface.co/${repo}/resolve/main/config.json`); return r.ok ? await r.json() : null; } catch { return null; }
}
export async function leggiModelloHf(repoScritto) {
  const info = await json(`https://huggingface.co/api/models/${repoScritto}?expand[]=safetensors&expand[]=gguf&expand[]=gated&expand[]=cardData&expand[]=pipeline_tag`);
  const repo = info.id || repoScritto;
  if (IMMAGINI.test(info.pipeline_tag || '')) throw errore('nonTesto');
  const totale = info.safetensors?.total || info.gguf?.total;
  if (!totale) throw errore('senzaParametri');
  // i repository GGUF di solito non hanno config.json: si legge quello del modello di partenza (base_model)
  const base = [].concat(info.cardData?.base_model || [])[0];
  let cfg = await config(repo);
  let da = repo;
  if (!cfg && base && typeof base === 'string') { cfg = await config(base); da = base; }
  const a = cfg ? analizza(cfg, totale, repo) : null;
  const hf = { repo, b: +(totale / 1e9).toFixed(1) };
  if (a) Object.assign(hf, { att: +(a.attivi / 1e9).toFixed(1), kv: a.kvPerStrato, pf: a.pieni, fw: a.finestra, w: a.larghezzaFinestra, ctx: a.contestoMax });
  const [org, nome] = repo.split('/');
  return {
    m: { nome, org, hf, senzaVoti: true, esterno: true, gated: !!info.gated, licenza: '' },
    architettura: !!a, configDa: a ? da : null,
    // pesi già compressi (GPTQ, AWQ, bitsandbytes, NVFP4): Hugging Face conta i parametri impacchettati, il numero può essere basso
    giaCompresso: !!cfg?.quantization_config && !info.gguf,
    gguf: !!info.gguf,
  };
}
