// Daily online check. --prova only reports; it never creates issues.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO, apriIssue } from './bozze.mjs';
import { LINGUE } from './traduci-lingue.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function registeredURLs(root, base) {
  const urls = [];
  for (const file of ['pagine-pubblicate.json', 'skill-pagine.json']) {
    const records = JSON.parse(fs.readFileSync(path.join(root, 'dati', file), 'utf8'));
    for (const p of records) {
      if (typeof p.url !== 'string' || !p.url.startsWith('/') || p.url.startsWith('//')) throw Error(`Invalid registry URL in ${file}`);
      urls.push(new URL(p.url, base).href);
    }
  }
  return [...urls, ...Object.keys(LINGUE).map(l => new URL(`/${l}/sitemap.xml`, base).href)];
}
// Le pagine entrate nel registro oggi o ieri: il registro si aggiorna col commit, il sito va online un paio di minuti dopo.
export function nuoveURLs(root, base, ora = Date.now()) {
  const nuove = new Set(), giorni = new Set([0, 1].map(g => new Date(ora - g * 864e5).toISOString().slice(0, 10)));
  for (const file of ['pagine-pubblicate.json', 'skill-pagine.json']) {
    const records = JSON.parse(fs.readFileSync(path.join(root, 'dati', file), 'utf8'));
    for (const p of records) if (typeof p.url === 'string' && giorni.has(p.primaVista)) nuove.add(new URL(p.url, base).href);
  }
  return nuove;
}
// Campione del giorno (19/12/2026): il giro completo delle 12.500 pagine costava circa 37.000 richieste a Cloudflare
// in un'ora, più di un terzo del limite gratuito di 100.000 al giorno. Nei giorni senza giro completo si controllano
// sempre le pagine nuove (oggi e ieri) e le sitemap, più «quante» pagine a caso. Lo stesso giorno dà lo stesso campione.
export function scegliCampione(tutte, sempre, quante, giorno) {
  const fisse = tutte.filter(u => sempre.has(u) || u.endsWith('/sitemap.xml')), fisseSet = new Set(fisse);
  const resto = tutte.filter(u => !fisseSet.has(u));
  let seme = [...giorno].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const caso = () => {
    seme = (seme + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seme ^ (seme >>> 15), seme | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = resto.length - 1; i > 0; i--) { const j = Math.floor(caso() * (i + 1)); [resto[i], resto[j]] = [resto[j], resto[i]]; }
  return [...fisse, ...resto.slice(0, quante)];
}
// Il commit più recente che Cloudflare Pages ha pubblicato (controllo «Cloudflare Pages» riuscito su GitHub) e gli
// indirizzi del registro a quel commit. Se gli ultimi commit aspettano da più di 3 ore, è un problema da solo.
const ATTESA_MASSIMA_ORE = 3;
export async function commitOnline(prendi, base, ora = Date.now()) {
  const gh = async (percorso) => {
    const r = await prendi(`https://api.github.com/repos/${REPO}${percorso}`, { headers: { Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } });
    if (r.status !== 200) throw Error(`GitHub ${percorso.split('?')[0]}: HTTP ${r.status}`);
    return r.json();
  };
  const commit = await gh('/commits?per_page=20');
  let online = null, inAttesa = [];
  for (const c of commit) {
    const corse = (await gh(`/commits/${c.sha}/check-runs?check_name=${encodeURIComponent('Cloudflare Pages')}`)).check_runs || [];
    if (corse.some(x => x.status === 'completed' && x.conclusion === 'success')) { online = c; break; }
    inAttesa.push({ sha: c.sha, data: c.commit.committer.date, esito: corse[0] ? (corse[0].conclusion || corse[0].status) : 'nessuna costruzione' });
  }
  if (!online) throw Error('nessuna pubblicazione Cloudflare riuscita negli ultimi 20 commit');
  const urls = new Set();
  for (const file of ['pagine-pubblicate.json', 'skill-pagine.json']) {
    const r = await prendi(`https://raw.githubusercontent.com/${REPO}/${online.sha}/dati/${file}`);
    if (r.status !== 200) throw Error(`registro ${file} al commit ${online.sha.slice(0, 7)}: HTTP ${r.status}`);
    for (const p of await r.json()) if (typeof p.url === 'string') urls.add(new URL(p.url, base).href);
  }
  const piuVecchio = inAttesa.at(-1), ore = piuVecchio ? (ora - Date.parse(piuVecchio.data)) / 36e5 : 0;
  const ferma = ore > ATTESA_MASSIMA_ORE
    ? `Cloudflare non pubblica da ${Math.floor(ore)} ore: online c'è ${online.sha.slice(0, 7)}, ${inAttesa.length} commit dopo in attesa (ultima costruzione: ${inAttesa[0].esito}).`
    : null;
  return { sha: online.sha, urls, inAttesa: inAttesa.length, ferma };
}
export async function controllaSalute({ root = ROOT, base = 'https://freellmarena.com', fetcher = fetch, onlyPages = false, campione = 0, pausa = 20000, pausaNuove = 240000, ora = Date.now() } = {}) {
  const problemi = [];
  const prendi = (url, opts = {}) => fetcher(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'freellmarena-salute' }, ...opts });
  let sitemapURLs = [];
  try {
    const response = await prendi(`${base}/sitemap.xml`);
    if (response.status !== 200) throw Error(`HTTP ${response.status}`);
    sitemapURLs = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(new URL(m[1]).pathname, base).href);
    if (sitemapURLs.length < 100) problemi.push(`La sitemap ha solo ${sitemapURLs.length} pagine.`);
  } catch (e) { problemi.push(`Sitemap non leggibile: ${e.message}`); }
  let registryURLs = [];
  try { registryURLs = registeredURLs(root, base); } catch (e) { problemi.push(`Registro non leggibile: ${e.message}`); }
  let nuove = new Set();
  try { nuove = nuoveURLs(root, base, ora); } catch { /* il registro illeggibile è già fra i problemi */ }
  const tutte = [...new Set([...sitemapURLs, ...registryURLs])], sitemapSet = new Set(sitemapURLs);
  const pagine = campione > 0 && tutte.length > campione ? scegliCampione(tutte, nuove, campione, new Date(ora).toISOString().slice(0, 10)) : tutte;
  const misura = async u => {
    try { const r = await prendi(u, { method: 'HEAD' }); await r.body?.cancel(); return r.status === 200 ? null : { u, esito: String(r.status), riprova: r.status >= 500 }; }
    catch (e) { const causa = e.cause?.code || e.cause?.message; return { u, esito: causa ? `${e.name} (${causa})` : e.name, riprova: true }; }
  };
  const aGruppi = async (lista, quanti, lavoro) => {
    const esiti = [];
    for (let i = 0; i < lista.length; i += quanti) esiti.push(...await Promise.all(lista.slice(i, i + quanti).map(lavoro)));
    return esiti.filter(Boolean);
  };
  let guaste = await aGruppi(pagine, 8, misura);
  // Un errore di rete o un 5xx vale solo se si ripete: il 1/11/2026 324 errori di rete e un 500 erano spariti pochi minuti dopo,
  // e la mail parlava di 347 problemi con soli 24 indirizzi rotti davvero. Il 404 è una risposta del sito e non si riprova.
  const riprovate = guaste.filter(g => g.riprova).length, perEsito = {};
  for (const g of guaste) if (g.riprova) perEsito[g.esito] = (perEsito[g.esito] || 0) + 1;
  for (let giro = 0; giro < 2 && guaste.some(g => g.riprova); giro++) {
    await new Promise(fine => setTimeout(fine, pausa));
    guaste = [...guaste.filter(g => !g.riprova), ...await aGruppi(guaste.filter(g => g.riprova), 4, g => misura(g.u))];
  }
  // Un 404 su una pagina registrata oggi o ieri può essere solo il sito non ancora online: l'11/11/2026 la mail contava 28
  // problemi per 2 notizie appena uscite, tutte a posto poco dopo. Si aspetta la messa online e si riprova una volta sola.
  const attese = guaste.filter(g => g.esito === '404' && nuove.has(g.u));
  if (attese.length) {
    await new Promise(fine => setTimeout(fine, pausaNuove));
    guaste = [...guaste.filter(g => !attese.includes(g)), ...await aGruppi(attese, 4, g => misura(g.u))];
  }
  // L'attesa di 4 minuti non basta se Cloudflare è in ritardo: l'11/11/2026 la prima costruzione fallì e le 2 notizie andarono online
  // 38 minuti dopo il commit. Un 404 conta solo se la pagina era già nel registro del commit che Cloudflare ha messo online.
  // Su un sito provato in casa (T7 di pagine-pubblicate.test.mjs) Cloudflare non c'entra: lì ogni 404 è un problema.
  let pubblicazione = null;
  const inCasa = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname);
  if (!inCasa && guaste.some(g => g.esito === '404')) {
    try {
      pubblicazione = await commitOnline(prendi, base, ora);
      const nonAncora = guaste.filter(g => g.esito === '404' && !pubblicazione.urls.has(g.u));
      guaste = guaste.filter(g => !nonAncora.includes(g));
      pubblicazione.nonAncora = nonAncora.map(g => g.u);
    } catch (e) { pubblicazione = { errore: e.message }; }
  }
  if (pubblicazione?.ferma) problemi.push(pubblicazione.ferma);
  const rotte = guaste.map(g => `${g.u} → ${g.esito}`);
  problemi.push(...rotte.map(u => `Pagina non 200: ${u}`));
  if (!onlyPages) {
    try {
      const r = await prendi(`${base}/data.json`), dati = await r.json();
      if (r.status !== 200 || !dati.aggiornato) throw Error(`HTTP ${r.status}`);
      const giorni = (Date.now() - Date.parse(dati.aggiornato)) / 864e5;
      if (giorni > 2.5) problemi.push(`I dati del sito sono fermi al ${dati.aggiornato} (${Math.floor(giorni)} giorni).`);
    } catch (e) { problemi.push(`data.json non si legge: ${e.message}`); }
    try {
      const response = await prendi(`https://api.github.com/repos/${REPO}/actions/workflows/aggiorna-dati.yml/runs?per_page=4`, { headers: { Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) } });
      if (response.status !== 200) throw Error(`HTTP ${response.status}`);
      const r = await response.json(), ultima = r.workflow_runs?.find(x => x.status === 'completed');
      if (ultima && ultima.conclusion !== 'success') problemi.push(`L'ultimo aggiornamento dati e finito con ${ultima.conclusion}: ${ultima.html_url}`);
      if (ultima && (Date.now() - Date.parse(ultima.created_at)) / 36e5 > 30) problemi.push(`L'aggiornamento dati non parte da ${Math.round((Date.now() - Date.parse(ultima.created_at)) / 36e5)} ore.`);
    } catch (e) { problemi.push(`Non riesco a leggere le corse di GitHub: ${e.message}`); }
    for (const [method, p, body, expected] of [['GET', '/api/arena/ranking', null, 200], ['POST', '/api/try', {}, 400], ['POST', '/api/audio', {}, 400], ['POST', '/api/arena/vote', {}, 400], ['POST', '/api/report', {}, 400]]) {
      try {
        const r = await prendi(`${base}${p}`, { method, headers: { 'Content-Type': 'application/json', Origin: base }, body: body ? JSON.stringify(body) : undefined });
        if (r.status !== expected) problemi.push(`${method} ${p} risponde ${r.status} invece di ${expected}`);
        await r.body?.cancel();
      } catch (e) { problemi.push(`${method} ${p}: ${e.name}`); }
    }
  }
  return { nuoveAttese: attese.length, nonAncoraOnline: pubblicazione?.nonAncora || [], commitOnline: pubblicazione?.sha || null, erroreCommitOnline: pubblicazione?.errore || null, checked: pagine.length, totali: tutte.length, campione: pagine.length < tutte.length, fromRegistry: new Set(registryURLs).size, onlyRegistry: registryURLs.filter(u => !sitemapSet.has(u)).length, riprovate, perEsito, rotte, problemi };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
  // La domenica (UTC) o con --completo: tutte le pagine. Gli altri giorni il campione (500 pagine a caso, o --campione=N).
  const completo = process.argv.includes('--completo') || new Date().getUTCDay() === 0;
  const result = await controllaSalute({ root: option('radice') || ROOT, base: option('sito') || 'https://freellmarena.com', onlyPages: process.argv.includes('--solo-pagine'), campione: completo ? 0 : Number(option('campione') || 500) });
  console.log(`Pagine controllate: ${result.checked}${result.campione ? ` (campione del giorno su ${result.totali})` : ''}; registro: ${result.fromRegistry}; fuori sitemap: ${result.onlyRegistry}; riprovate: ${result.riprovate}. Problemi: ${result.problemi.length}`);
  if (result.riprovate) console.log('Riprovate per esito:', JSON.stringify(result.perEsito));
  if (result.commitOnline) console.log(`Online su Cloudflare: ${result.commitOnline.slice(0, 7)}; 404 non ancora pubblicati (non contati): ${result.nonAncoraOnline.length}`);
  if (result.erroreCommitOnline) console.log(`Commit online non letto (i 404 restano tutti problemi): ${result.erroreCommitOnline}`);
  for (const p of result.problemi) console.log('-', p);
  if (option('json')) fs.writeFileSync(option('json'), JSON.stringify(result, null, 2) + '\n');
  if (result.problemi.length && !process.argv.includes('--prova')) {
    const giorno = new Date().toISOString().slice(0, 10), batches = []; let body = '';
    for (const p of result.problemi) { if (body.length + p.length > 55000) { batches.push(body); body = ''; } body += `- ${p}\n`; }
    if (body) batches.push(body);
    for (const [i, text] of batches.entries()) await apriIssue(`Sito: ${result.problemi.length} problemi il ${giorno}${batches.length > 1 ? ` (${i + 1}/${batches.length})` : ''}`, `Controllo automatico su ${result.checked} pagine${result.campione ? ` (campione del giorno su ${result.totali})` : ''}.\n\n${text}`, ['salute']);
  }
  process.exitCode = result.problemi.length ? 1 : 0;
}
