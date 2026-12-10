// Scarica i voti di Arena (Hugging Face, CC-BY-4.0) e il listino OpenRouter,
// li collega per nome e scrive sito/data.json.
// Uso: node script/costruisci-dati.mjs [--offline]
import { apertiCoerenti } from './aperti-coerenti.mjs';
import { apiGratisPer } from './cf-modelli.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR_ARENA = path.join(RADICE, 'dati', 'arena');
fs.mkdirSync(DIR_ARENA, { recursive: true });
const OFFLINE = process.argv.includes('--offline');

// Arena config -> categoria del sito
const CATEGORIE = [
  { id: 'chat', arena: 'text_style_control', nome: 'Chat' }, // 25/10/2026: la classifica che arena.ai mostra di default è quella con il controllo dello stile (verificato: stessi punteggi)
  // 22/11/2026 (Marco: «fai tutte e due»): la classifica «webdev» di Arena misura app e siti fatti in un colpo solo, non il
  // lavoro di un agente sul codice: si chiama col suo nome. L'id resta «code» (indirizzi pubblicati, storico, confronti).
  { id: 'code', arena: 'webdev', nome: 'WebDev (coding)' },
  { id: 'vision', arena: 'vision_style_control', nome: 'Vision' },
  { id: 'image', arena: 'text_to_image', nome: 'Image' },
  { id: 'video', arena: 'text_to_video', nome: 'Video' },
  { id: 'edit', arena: 'image_edit', nome: 'Image edit' },
  // aggiunte il 20/10/2026 («metti sempre tutto»)
  { id: 'document', arena: 'document_style_control', nome: 'Documents' },
  { id: 'search', arena: 'search_style_control', nome: 'Search' },
  { id: 'i2v', arena: 'image_to_video', nome: 'Image to video' },
  { id: 'vedit', arena: 'video_edit', nome: 'Video edit' },
  // gli agenti hanno un'altra misura. Dal 22/11/2026 (Marco: «Sì, allinealo») l'«Agent Arena Index» che arena.ai mostra in
  // cima a /leaderboard/agent (dataset agent_capability, categoria overall; Fable 5.2 1.449 sul sito), non più lo score
  // da 0 a 1 del dataset «agent» che mostravamo ×100.
  { id: 'agent', arena: 'agent_capability', nome: 'Agents', scala: 'indice' },
  // 22/11/2026: «Coding Index» degli agenti, la scheda arena.ai/leaderboard/agent/code (dataset agent_capability, categoria
  // «code»; verificato: Claude Fable 5.2 1.487 sul sito, 1.489 nel dataset del 18/11). Indice da sessioni vere, non voti alla cieca.
  { id: 'agentcode', arena: 'agent_capability', sotto: 'code', nome: 'Agent coding', scala: 'indice' },
];

async function scaricaArena(config) {
  const file = path.join(DIR_ARENA, `${config}.parquet`);
  if (!OFFLINE) {
    const url = `https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/resolve/main/${config}/latest-00000-of-00001.parquet`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Arena ${config}: HTTP ${r.status}`);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  const b = fs.readFileSync(file);
  return parquetReadObjects({ file: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
}

async function scaricaOpenRouter() {
  const file = path.join(RADICE, 'dati', 'or.json');
  if (!OFFLINE) {
    const r = await fetch('https://openrouter.ai/api/v1/models');
    if (!r.ok) throw new Error(`OpenRouter: HTTP ${r.status}`);
    fs.writeFileSync(file, await r.text());
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')).data;
}

// "Kimi K3 (Max)" -> "kimik3" ; "moonshotai/kimi-k3:free" -> "kimik3"
// "NVIDIA-Nemotron-3-Ultra-550B-A55B (NVFP4)" -> "nemotron3ultra550ba55b" (Arena scrive la confezione, OpenRouter no)
const norma = (s) => String(s).toLowerCase()
  .replace(/^[^/]+\//, '')
  .replace(/:free$/, '')
  .replace(/\((max|high|xhigh|low|medium|thinking|nvfp4|bf16|fp8)\)/g, '')
  .replace(/-(nvfp4|bf16|fp8)$/g, '')
  .replace(/^nvidia-/, '')
  .replace(/-(max|high|xhigh|instruct|it|preview)$/g, '')
  .replace(/[^a-z0-9.]/g, '')
  .replace(/\./g, '');
// "Nemotron-3.5-Super-VL-120B-A12B" su OpenRouter è "nemotron-3.5-super-vl": seconda prova senza la taglia MoE
const senzaTaglia = (s) => String(s).replace(/-\d+(\.\d+)?b-a\d+(\.\d+)?b/i, '');

const libero = (m) => Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;

const orModelli = await scaricaOpenRouter();
const indiceOR = new Map();
for (const m of orModelli) {
  for (const k of [norma(m.id), norma(m.name), ...(m.hugging_face_id ? [norma(m.hugging_face_id)] : [])]) {
    const prima = indiceOR.get(k);
    // a parità di nome tiene la variante gratuita
    if (!prima || (libero(m) && !libero(prima))) indiceOR.set(k, m);
  }
}

// parametri letti da Hugging Face con script/costruisci-pesi.mjs
const filePesi = path.join(RADICE, 'dati', 'pesi.json');
const pesi = fs.existsSync(filePesi) ? JSON.parse(fs.readFileSync(filePesi, 'utf8')) : {};
// architettura (strati, KV cache, parametri attivi) da script/costruisci-architettura.mjs
const leggiJson = (nome, vuoto) => { const f = path.join(RADICE, 'dati', nome); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : vuoto; };
const arch = leggiJson('architettura.json', {});
const infoHf = (nome) => {
  const p = pesi[nome];
  if (!p) return null;
  const a = arch[p.repo];
  // suGpu (dati/pesi-manuali.json): pesi che vanno davvero sulla scheda, es. Qwen4 senza la tabella n-gram (10/12/2026)
  const info = { repo: p.repo, b: +((p.suGpu || p.parametri) / 1e9).toFixed(1), ...(p.suGpu ? { tot: +(p.parametri / 1e9).toFixed(1) } : {}) };
  if (a) Object.assign(info, { att: +(a.attivi / 1e9).toFixed(1), kv: a.kvPerStrato, pf: a.pieni, fw: a.finestra, w: a.larghezzaFinestra, ctx: a.contestoMax });
  return info;
};

const uscita = { aggiornato: new Date().toISOString().slice(0, 10), fonte: 'Arena leaderboard dataset (CC-BY-4.0) + OpenRouter', categorie: [] };
const nonCollegati = [];

for (const c of CATEGORIE) {
  const righe = (await scaricaArena(c.arena)).filter((r) => r.category === (c.sotto || 'overall'))
    .sort((a, b) => Number(a.rank) - Number(b.rank));
  const modelli = righe.map((r) => {
    const or = indiceOR.get(norma(r.model_name)) || indiceOR.get(norma(senzaTaglia(r.model_name)));
    const aperto = r.license !== 'Proprietary';
    if (aperto && !or && Number(r.rank) <= 80) nonCollegati.push(`${c.arena}: ${r.model_name}`);
    return {
      nome: r.model_name,
      org: r.organization || '',
      licenza: r.license,
      aperto,
      pos: Number(r.rank),
      punti: c.scala === 'agent' ? Math.round(Number(r.score) * 1000) / 10 : c.scala === 'indice' ? Math.round(Number(r.index_score)) : Math.round(r.rating),
      voti: Number(c.scala ? r.session_count : r.vote_count),
      or: or ? { id: or.id, gratis: libero(or) } : null,
      // 22/11/2026: API gratis del laboratorio (Free Tier di Google) o prova (Alibaba): conta come gratis, spiegato (script/gratis.mjs)
      api: aperto ? null : apiGratisPer(r.model_name),
      hf: aperto ? infoHf(r.model_name) : null,
    };
  });
  uscita.categorie.push({ id: c.id, nome: c.nome, ...(c.scala ? { scala: c.scala } : {}), data: righe[0]?.leaderboard_publish_date, totale: modelli.length, modelli });
}

// 9/12/2026 (Marco: «Sì, usalo»): il «Chat Index» degli agenti (arena.ai/leaderboard/agent/chat, dataset agent_capability,
// categoria «chat»). Serve alla home quando la classifica Text non ha ancora votato un modello aperto: Qwen4-35B-A3B il 9/12
// era nel Chat Index ma non in Text, ferma al 22/11. È un'altra scala (indice da sessioni vere, non voti alla cieca): la home
// lo mette dopo i modelli votati in Text e lo segna. Qui solo i modelli aperti con pesi noti che Text non ha.
{
  const inText = new Set(uscita.categorie.find((c) => c.id === 'chat').modelli.map((m) => m.hf?.repo).filter(Boolean));
  const righe = (await scaricaArena('agent_capability')).filter((r) => r.category === 'chat').sort((a, b) => Number(a.rank) - Number(b.rank));
  uscita.chatIndice = {
    data: righe[0]?.leaderboard_publish_date, totale: righe.length,
    modelli: righe.filter((r) => r.license !== 'Proprietary').map((r) => ({
      nome: r.model_name, org: r.organization || '', licenza: r.license, aperto: true, pos: Number(r.rank),
      punti: Math.round(Number(r.index_score)), voti: Number(r.session_count), hf: infoHf(r.model_name),
    })).filter((m) => m.hf && !inText.has(m.hf.repo)),
  };
  console.log(`Chat Index: ${uscita.chatIndice.modelli.length} modelli aperti assenti da Text (${uscita.chatIndice.modelli.map((m) => m.nome).join(', ')})`);
}

const resiAperti = apertiCoerenti(uscita.categorie, infoHf);
if (resiAperti.length) console.log(`Licenza aperta presa da un'altra classifica Arena: ${resiAperti.join(', ')}`);

// modelli gratuiti di OpenRouter, anche quelli che Arena non vota
const SCARTA = /^openrouter\/free$|lyria|content-safety/;
uscita.openrouterGratis = orModelli.filter((m) => libero(m) && !SCARTA.test(m.id))
  .map((m) => ({ id: m.id, nome: m.name, contesto: m.context_length, hf: m.hugging_face_id || null }));

uscita.schede = leggiJson('schede.json', { schede: [], ram: [] });

// modelli piccoli senza voti Arena (script/costruisci-piccoli.mjs), esclusi quelli già votati
const giaVotati = new Set(uscita.categorie.flatMap((c) => c.modelli.map((m) => m.hf?.repo)).filter(Boolean));
uscita.piccoli = leggiJson('piccoli.json', []).filter((p) => !giaVotati.has(p.repo)).map((p) => {
  const a = arch[p.repo];
  const hf = { repo: p.repo, b: +(p.parametri / 1e9).toFixed(1) };
  if (a) Object.assign(hf, { att: +(a.attivi / 1e9).toFixed(1), kv: a.kvPerStrato, pf: a.pieni, fw: a.finestra, w: a.larghezzaFinestra, ctx: a.contestoMax });
  return { nome: p.nome, org: p.org, download: p.download, cat: p.cat, gated: p.gated, creato: p.creato, hf };
});

// modelli nuovi che Arena non vota ancora (script/costruisci-nuovi.mjs)
uscita.nuovi = leggiJson('nuovi.json', []).filter((p) => !p.repo || !giaVotati.has(p.repo)).map((p) => {
  let hf = null;
  if (p.repo) {
    const a = arch[p.repo];
    hf = { repo: p.repo, b: +(p.parametri / 1e9).toFixed(1) };
    if (a) Object.assign(hf, { att: +(a.attivi / 1e9).toFixed(1), kv: a.kvPerStrato, pf: a.pieni, fw: a.finestra, w: a.larghezzaFinestra, ctx: a.contestoMax });
  }
  return { nome: p.nome, org: p.org, creato: p.creato || null, download: p.download || 0, cat: p.cat, gated: !!p.gated, or: p.or ? { id: p.or, gratis: true } : null, hf };
});

fs.mkdirSync(path.join(RADICE, 'sito'), { recursive: true });
fs.writeFileSync(path.join(RADICE, 'sito', 'data.json'), JSON.stringify(uscita));
for (const c of uscita.categorie) {
  const ap = c.modelli.filter((m) => m.aperto);
  console.log(`${c.id}: ${c.totale} modelli, ${ap.length} aperti, ${c.modelli.filter((m) => m.or?.gratis).length} gratis su OpenRouter, ${c.modelli.filter((m) => m.or).length} collegati a OpenRouter`);
}
console.log(`OpenRouter gratis (testo): ${uscita.openrouterGratis.length}`);
console.log(`Aperti nei primi 80 senza collegamento: ${nonCollegati.length}`);
console.log(nonCollegati.slice(0, 40).join('\n'));
