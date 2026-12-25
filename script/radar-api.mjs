// Radar delle API gratuite (pagina /free-ai-api, 6/12/2026). Marco: «voglio mettere un radar delle api gratuite,
// mettiamo la distinzione, con registrazione o senza e tutto quello che può essere utile, automatizziamo il servizio con
// sempre nuove info, nascondendo quelle che non funzionano più».
//
// Ogni giorno (.github/workflows/radar-api.yml):
//  1. legge l'elenco aperto di Free-LLM (github.com/nejib1/Free-LLM, licenza MIT, rifatto ogni notte dai suoi autori
//     sulle pagine ufficiali): fornitori, limiti, crediti, modelli, indirizzo compatibile OpenAI;
//  2. prova ogni API dai server di GitHub: GET /models senza chiave e una domanda di una parola SENZA chiave.
//     Se la domanda riceve risposta, l'API è «senza registrazione» (nell'elenco di Free-LLM «no» vuol dire solo
//     «senza carta»: Google AI Studio vuole comunque un account);
//  3. nasconde dall'elenco le API che non rispondono per 3 giorni di fila (un giorno di guasto non basta) e quelle che
//     Free-LLM non elenca più; non cancella niente: tornano da sole se ripartono;
//  4. scrive dati/api-gratuite.json; il commit fa ripubblicare il sito (Cloudflare Pages).
// Uso: node script/radar-api.mjs            → legge, prova e scrive
//      node script/radar-api.mjs --offline  → legge e scrive senza provare le API (prove sul computer di lavoro)
//      node script/radar-api.mjs --prova    → legge e prova, stampa il riassunto, non scrive
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILE = path.join(RADICE, 'dati', 'api-gratuite.json');
// 25/12/2026: API che Free-LLM non elenca e avvisi con fonte ufficiale, scritti a mano. Stanno in un file loro perché
// api-gratuite.json si riscrive ogni mattina.
export const FILE_NOSTRE = path.join(RADICE, 'dati', 'api-nostre.json');
export const FONTI = [
  'https://raw.githubusercontent.com/nejib1/Free-LLM/main/data/providers.json',
  'https://cdn.jsdelivr.net/gh/nejib1/Free-LLM@main/data/providers.json',
];
export const GIORNI_KO_PER_NASCONDERE = 3;
const CONTROLLI_TENUTI = 14;
const CAMBI_TENUTI = 300;
const MINIMO_FORNITORI = 40; // sotto, l'elenco è rotto: meglio non toccare niente
// chiavi pubbliche dichiarate dai fornitori stessi per l'uso anonimo
const CHIAVI_ANONIME = { 'ai-horde': '0000000000' };
// aziende europee (dati trattati nell'UE): solo quelle che lo dichiarano sulle pagine ufficiali
export const UE = { 'ovh-ai': 'France', scaleway: 'France', 'regolo-ai': 'Italy', 'hetzner-inference': 'Germany', 'mistral-ai': 'France', 'mistral': 'France' };

const ACCESSO = { no: 'account', registration: 'account', phone_verification: 'telefono', credit_card: 'carta' };
const GRATIS = { permanent: 'permanente', renewable: 'rinnovabile', trial_credit: 'prova' };
const oggi = () => new Date().toISOString().slice(0, 10);

// ---------- 1. dall'elenco di Free-LLM alla nostra scheda ----------
export function daFonte(p) {
  const base = p.openai_base_url || p.base_url || null;
  return {
    id: p.slug,
    nome: p.name,
    sito: p.website || null,
    pagina: p.url || null,
    tipo: p.type === 'Proxy' ? 'gateway' : 'api',
    gratis: GRATIS[p.category] || (p.free_tier === 'trial_credits' ? 'prova' : 'permanente'),
    accessoFonte: ACCESSO[p.signup_requirement] || 'account',
    openai: !!p.openai_compatible,
    baseUrl: base,
    serveAccount: (p.needs || []).length ? p.needs : null,
    limiti: { minuto: p.rate_limit || null, giorno: p.daily_limit || null, crediti: p.credits || null, durata: p.credits_duration || null },
    verificatoFonte: !!p.verified,
    ue: UE[p.slug] || null,
    modelli: (p.models || []).map((m) => ({ id: m.id, nome: m.name, tipo: m.kind || 'chat', contesto: m.context_tokens || null, vista: !!m.vision })),
  };
}
export const ospitata = (p) => p.type !== 'Local';
// Le nostre voci entrano nell'elenco come le altre. Se un giorno anche Free-LLM elenca la stessa API (stesso id o stesso
// indirizzo) teniamo la nostra, letta sulle pagine ufficiali: niente doppioni.
const ospite = (u) => { try { return new URL(u).hostname; } catch { return null; } };
export function conNostre(fonte, nostre = []) {
  const id = new Set(nostre.map((a) => a.id)), ospiti = new Set(nostre.map((a) => ospite(a.baseUrl)).filter(Boolean));
  return [...fonte.filter((a) => !id.has(a.id) && !ospiti.has(ospite(a.baseUrl))), ...nostre];
}

// ---------- 2. le prove ----------
const conTempo = async (prendi, url, opz, ms) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms), t0 = Date.now();
  try {
    const r = await prendi(url, { ...opz, signal: c.signal, redirect: 'follow' });
    let corpo = null;
    try { corpo = await r.text(); } catch { /* corpo illeggibile: conta il codice */ }
    // OVH dichiara il limite di chi non ha la chiave in un'intestazione: «x-ratelimit-limit-year: 1»
    const anno = Number(r.headers?.get?.('x-ratelimit-limit-year')) || null;
    return { codice: r.status, corpo, ms: Date.now() - t0, anno };
  } catch (e) {
    return { codice: 0, errore: e.name === 'AbortError' ? 'timeout' : String(e.cause?.code || e.message).slice(0, 60), ms: Date.now() - t0 };
  } finally { clearTimeout(t); }
};
const json = (s) => { try { return JSON.parse(s); } catch { return null; } };
// codici che dicono «il server c'è»: risponde, ma vuole la chiave o rallenta
const VIVO = new Set([200, 400, 401, 402, 403, 404, 405, 406, 409, 415, 422, 429]);
const testoRisposta = (j) => {
  const m = j?.choices?.[0]?.message;
  return String(m?.content || m?.reasoning_content || m?.reasoning || j?.choices?.[0]?.text || '').trim();
};

// esito: ok = risponde senza chiave · su = il server risponde, serve la chiave · ko = non risponde · np = non provabile
export async function prova(api, prendi = fetch) {
  const base = api.baseUrl?.replace(/\/+$/, '');
  if (!base || /[{}]/.test(base)) return { esito: 'np', nota: 'needs your account id in the URL' };
  const chiave = CHIAVI_ANONIME[api.id];
  const testa = { 'User-Agent': 'FreeLLMArena-radar/1.0 (+https://freellmarena.com/free-ai-api)', Accept: 'application/json', ...(chiave ? { Authorization: `Bearer ${chiave}` } : {}) };
  // a) l'elenco dei modelli: se è pubblico lo contiamo
  const elenco = await conTempo(prendi, `${base}/models`, { headers: testa }, 15000);
  const lista = elenco.codice === 200 ? json(elenco.corpo)?.data : null;
  const modelliPubblici = Array.isArray(lista) ? lista.length : null;
  if (!api.openai) {
    // non compatibile OpenAI: basta che il server risponda
    return { esito: VIVO.has(elenco.codice) ? 'su' : 'ko', codice: elenco.codice, ms: elenco.ms, modelliPubblici, errore: elenco.errore };
  }
  // b) una domanda di una parola, senza chiave, al primo modello di testo
  const idPubblici = Array.isArray(lista) ? new Set(lista.map((m) => m.id)) : null;
  const chat = api.modelli.filter((m) => m.tipo === 'chat');
  const modello = (idPubblici && chat.find((m) => idPubblici.has(m.id))) || chat[0] || (Array.isArray(lista) ? { id: lista[0]?.id } : null);
  if (!modello?.id) return { esito: VIVO.has(elenco.codice) ? 'su' : 'ko', codice: elenco.codice, ms: elenco.ms, modelliPubblici, errore: elenco.errore };
  const domanda = await conTempo(prendi, `${base}/chat/completions`, {
    method: 'POST',
    headers: { ...testa, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modello.id, messages: [{ role: 'user', content: 'Reply with one word: ok' }], max_tokens: 16, stream: false }),
  }, chiave ? 60000 : 30000);
  const risposta = domanda.codice === 200 ? testoRisposta(json(domanda.corpo)) : '';
  if (risposta) return { esito: 'ok', codice: 200, ms: domanda.ms, modello: modello.id, modelliPubblici, limiteAnno: domanda.anno || null };
  const vivo = VIVO.has(domanda.codice) || VIVO.has(elenco.codice);
  return { esito: vivo ? 'su' : 'ko', codice: domanda.codice || elenco.codice, ms: domanda.ms, modelliPubblici, limiteAnno: domanda.anno || null, errore: vivo ? undefined : (domanda.errore || elenco.errore || `HTTP ${domanda.codice}`) };
}

// ---------- 3. unione con lo stato di ieri ----------
// precedente: il file di ieri; fonte: le schede di oggi; esiti: id → risultato della prova (vuoto con --offline)
export function unisci(precedente, fonte, esiti, giorno = oggi(), { primaVolta = false, giornataStorta = false } = {}) {
  const vecchie = new Map((precedente?.api || []).map((a) => [a.id, a]));
  const cambi = [...(precedente?.cambi || [])];
  const segna = (a, cosa, nota) => { if (!primaVolta) cambi.unshift({ data: giorno, id: a.id, nome: a.nome, cosa, ...(nota ? { nota } : {}) }); };
  const viste = new Set();
  const api = [];
  for (const nuova of fonte) {
    viste.add(nuova.id);
    const v = vecchie.get(nuova.id);
    const a = { ...nuova, primaVista: v?.primaVista || giorno, controlli: v?.controlli || [], senzaChiave: v?.senzaChiave || null, giorniKo: v?.giorniKo || 0, nascosto: v?.nascosto || null, modelliPubblici: v?.modelliPubblici ?? null, limiteMisurato: v?.limiteMisurato || null };
    if (!v) segna(a, 'nuova');
    const e = esiti[a.id];
    if (e) {
      a.controlli = [{ data: giorno, esito: e.esito, codice: e.codice ?? null, ms: e.ms ?? null }, ...a.controlli.filter((c) => c.data !== giorno)].slice(0, CONTROLLI_TENUTI);
      if (e.modelliPubblici != null) a.modelliPubblici = e.modelliPubblici;
      if (e.esito === 'ok') {
        if (!a.senzaChiave) segna(a, 'senza-chiave');
        a.senzaChiave = { data: giorno, modello: e.modello };
        // 7/12/2026: la fonte dava «2 RPM» a OVH senza chiave, ma la seconda richiesta riceve 429 fino a fine anno.
        // Il limite scritto dall'API stessa vale più dell'elenco: lo teniamo, e sparisce se l'API smette di dichiararlo.
      }
      // l'intestazione arriva anche col 429: si aggiorna a ogni lettura e si toglie solo se una risposta buona non la porta più
      if (e.limiteAnno) a.limiteMisurato = { data: giorno, anno: e.limiteAnno };
      else if (e.esito === 'ok') a.limiteMisurato = null;
      // senza chiave fino a ieri, oggi rifiuta chi non ha la chiave (401/403; un 429 è solo traffico)
      if (e.esito === 'su' && a.senzaChiave && (e.codice === 401 || e.codice === 403)) { a.senzaChiave = null; segna(a, 'serve-chiave'); }
      if (e.esito === 'ko') { if (!giornataStorta) a.giorniKo += 1; } else a.giorniKo = 0;
    }
    // nascondere e far tornare
    if (a.nascosto?.motivo === 'fonte') { a.nascosto = null; segna(a, 'tornata'); }
    if (!a.nascosto && a.giorniKo >= GIORNI_KO_PER_NASCONDERE) { a.nascosto = { dal: giorno, motivo: 'ko' }; segna(a, 'nascosta', `no answer for ${a.giorniKo} days in a row`); }
    if (a.nascosto?.motivo === 'ko' && a.giorniKo === 0 && e && e.esito !== 'ko') { a.nascosto = null; segna(a, 'tornata'); }
    api.push(a);
  }
  // quelle che Free-LLM non elenca più: restano, nascoste, con i dati dell'ultima volta
  for (const v of vecchie.values()) {
    if (viste.has(v.id)) continue;
    if (!v.nascosto) { v.nascosto = { dal: giorno, motivo: 'fonte' }; segna(v, 'nascosta', 'no longer listed as free by our source'); }
    api.push(v);
  }
  api.sort((x, y) => x.nome.localeCompare(y.nome));
  return { api, cambi: cambi.slice(0, CAMBI_TENUTI) };
}

// ---------- programma ----------
async function leggiFonte(prendi = fetch) {
  for (const url of FONTI) {
    const r = await conTempo(prendi, url, { headers: { Accept: 'application/json' } }, 30000);
    const j = r.codice === 200 ? json(r.corpo) : null;
    if (Array.isArray(j?.providers) && j.providers.length >= MINIMO_FORNITORI) return { url, dati: j };
    console.warn(`Fonte ${url}: ${r.codice || r.errore}, ${j?.providers?.length ?? 0} fornitori`);
  }
  throw Error('Elenco di Free-LLM non leggibile o troppo corto: non tocco niente');
}

async function aGruppi(voci, quanti, fai) {
  const out = {};
  let i = 0;
  await Promise.all(Array.from({ length: quanti }, async () => {
    while (i < voci.length) { const v = voci[i++]; out[v.id] = await fai(v); }
  }));
  return out;
}

async function main() {
  const offline = process.argv.includes('--offline'), soloProva = process.argv.includes('--prova');
  const { url, dati } = await leggiFonte();
  const nostre = JSON.parse(fs.readFileSync(FILE_NOSTRE, 'utf8')).api;
  const fonte = conNostre(dati.providers.filter(ospitata).map(daFonte), nostre);
  const precedente = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null;
  let esiti = {}, giornataStorta = false;
  if (!offline) {
    esiti = await aGruppi(fonte, 8, (a) => prova(a));
    const provate = Object.values(esiti).filter((e) => e.esito !== 'np');
    const ko = provate.filter((e) => e.esito === 'ko').length;
    // se cade più di metà delle API insieme è la rete del server di GitHub, non le API: oggi non conta
    giornataStorta = provate.length > 0 && ko / provate.length > 0.5;
    if (giornataStorta) console.warn(`Giornata storta: ${ko} su ${provate.length} non rispondono, i giorni di fila non avanzano`);
  }
  const giorno = oggi();
  const { api, cambi } = unisci(precedente, fonte, esiti, giorno, { primaVolta: !precedente, giornataStorta });
  const conta = (f) => api.filter(f).length;
  console.log(`Fonte ${url} (aggiornata ${dati.updated_at}): ${fonte.length} API online.`);
  console.log(`Oggi: senza chiave ${conta((a) => a.controlli[0]?.data === giorno && a.controlli[0].esito === 'ok')}, rispondono con chiave ${conta((a) => a.controlli[0]?.data === giorno && a.controlli[0].esito === 'su')}, non rispondono ${conta((a) => a.controlli[0]?.data === giorno && a.controlli[0].esito === 'ko')}, nascoste ${conta((a) => a.nascosto)}.`);
  for (const c of cambi.filter((c) => c.data === giorno)) console.log(`  ${c.cosa}: ${c.nome}${c.nota ? ` (${c.nota})` : ''}`);
  if (soloProva) {
    for (const [id, e] of Object.entries(esiti)) console.log(`  ${e.esito.padEnd(2)} ${id} ${e.codice ?? ''} ${e.errore || ''}`);
    return;
  }
  const out = {
    _nota: 'Pagina /free-ai-api. Scritto ogni giorno da script/radar-api.mjs: non si corregge a mano (le correzioni vanno a Free-LLM, in dati/api-nostre.json o nello script). controlli: ok = risposta senza chiave, su = il server risponde ma vuole la chiave, ko = nessuna risposta, np = non provabile.',
    fonte: { nome: 'Free-LLM', url: 'https://github.com/nejib1/Free-LLM', sito: dati.source || 'https://free-llm.com', licenza: dati.license || 'MIT', aggiornata: dati.updated_at || null },
    controllato: offline ? (precedente?.controllato || null) : new Date().toISOString(),
    api,
    cambi,
  };
  const testo = JSON.stringify(out, null, 1) + '\n';
  if (!fs.existsSync(FILE) || fs.readFileSync(FILE, 'utf8') !== testo) fs.writeFileSync(FILE, testo);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
