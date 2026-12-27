// Parti comuni delle pagine: nome, intestazione, piè di pagina, scrittura dei file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arteAscii } from './arte.mjs';
import { aggiornata } from './aggiornate.mjs';

export const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SITO = path.resolve(process.env.SITO_OUTPUT || path.join(RADICE, 'sito'));
export const URL_SITO = (process.env.SITO_URL || 'https://freellmarena.com').replace(/\/$/, '');
// repository pubblico: i video stanno nelle sue release
export const REPO = 'MarcoDeliaBot/freellmrank';

// Google Analytics 4 (si attiva solo dopo il consenso, vedi sorgente/consent.js)
export const GA_ID = 'G-D4DK3X1MQJ';
// versione dei file statici: cambia a ogni build, così i browser non usano lo stile vecchio
export const VER = Date.now().toString(36);
// Affiliazione Amazon: un codice per negozio. Oggi solo amazon.it (codice di Marco, 19/10/2026).
// Per gli altri negozi il link va su amazon.com senza codice finché non arriva il loro.
export const AMAZON = { it: { host: 'www.amazon.it', tag: 'comecosa-21' } };
export const AMAZON_ALTRI = 'www.amazon.com';
export const linkAmazon = (q, negozio = 'it') => { const n = AMAZON[negozio]; return `https://${n ? n.host : AMAZON_ALTRI}/s?k=${encodeURIComponent(q)}${n ? `&tag=${n.tag}` : ''}`; };
// contatto del titolare per la pagina privacy (scelto da Marco il 19/10, casella su Server Plan)
export const CONTATTO_PRIVACY = 'info@freellmarena.com';

// Nome di lavoro: si cambia qui e basta.
export const NOME = { testa: 'FreeLLM', coda: 'Arena' };
export const NOME_PIENO = NOME.testa + NOME.coda;

// Chat web ufficiali dei laboratori (raggiungibili il 18/10/2026).
export const CHAT_WEB = {
  deepseek: 'https://chat.deepseek.com', moonshot: 'https://www.kimi.com', zai: 'https://chat.z.ai',
  alibaba: 'https://chat.qwen.ai', minimax: 'https://agent.minimax.io', tencent: 'https://yuanbao.tencent.com',
  google: 'https://aistudio.google.com', nvidia: 'https://build.nvidia.com',
};

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n));
export const fmtData = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// sotto ogni grafico: cosa mostra e come si legge (idea presa da Artificial Analysis)
export const spiega = (cosa, come) => `<details class="spiega"><summary>What this shows · How to read it</summary><p><b>What it shows.</b> ${cosa}</p><p><b>How to read it.</b> ${come}</p></details>`;
// barra delle sezioni della pagina, che resta in alto mentre si scorre
export const barraSezioni = (voci) => `<nav class="su-pagina" aria-label="On this page"><span class="small muted">On this page</span>${voci.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>`;
// etichetta «New» per 45 giorni dalla data di uscita di una sezione
// "Apache 2.0" → "Apache 2.0 license"; "Falcon-180B TII License" e "license to accept" restano come sono (niente "License license")
export const conLicenza = (l) => (/licen[cs]e/i.test(l) ? l : `${l} license`);
export const nuovo = (dal) => (Date.now() - Date.parse(dal) < 45 * 864e5 ? ' <span class="badge-new">New</span>' : '');

const ARTE = arteAscii(); // uguale in tutte le pagine
const pagine = []; // per la sitemap
const indice = []; // per la ricerca nel sito (cerca.json)
export const indiceRicerca = () => indice;
const SVG = (d) => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONA_CERCA = SVG('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>');
// tasto tema: tre icone, il CSS mostra quella dello stato (automatico, chiaro, scuro)
const ICONA_TEMA = `<svg class="icona tema-auto" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg><svg class="icona tema-chiaro" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg><svg class="icona tema-scuro" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>`;
const TASTO_TEMA = `<button type="button" class="icona-btn tema-btn" aria-label="Theme: automatic, like your device. Click for light." title="Theme: automatic, like your device. Click for light.">${ICONA_TEMA}</button>`;
const ICONA_PANNELLO = SVG('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>');
export const pagineScritte = () => pagine;

export function pagina({ file, titolo, descr, attiva, corpo, script, dati, blog = [], jsonld = [], noindex = false, htmlCompleto }) {
  // icone a linea, disegnate qui (niente librerie esterne)
  const ICONE = {
    classifica: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    modelli: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    confronto: '<rect x="3.5" y="5" width="7" height="14" rx="1.5"/><rect x="13.5" y="5" width="7" height="14" rx="1.5"/>',
    casa: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
    blog: '<path d="M6.5 3.5h8l3 3v14h-11z"/><path d="M9.5 11.5h5M9.5 15h5"/>',
    audio: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>',
    pc: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    ram: '<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 17v3M11 17v3M15 17v3M7 7V4M17 7V4"/>',
    tred: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12v9M12 12 4 7.5"/>',
    musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    arena: '<path d="M5 19 19 5M15 5h4v4M19 19 5 5M9 5H5v4"/>',
    gpus: '<rect x="2.5" y="6.5" width="19" height="10" rx="2"/><circle cx="8.5" cy="11.5" r="2.6"/><circle cx="15.5" cy="11.5" r="2.6"/><path d="M5 16.5v2.5M9 16.5v2.5"/>',
    nuvola: '<path d="M7 18.5a4 4 0 0 1-.6-7.95 5.8 5.8 0 0 1 11.2-1.2A4.6 4.6 0 0 1 17 18.5z"/>',
    app: '<rect x="3.5" y="4.5" width="17" height="13" rx="2"/><path d="m8 9.5 2.5 2-2.5 2M13 13.5h3"/>',
    telefono: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    decisioni: '<path d="M12 3.5v6M12 9.5l-6 5M12 9.5l6 5"/><circle cx="6" cy="17" r="2.5"/><circle cx="18" cy="17" r="2.5"/>',
  };
  const icona = (k) => `<svg class="icona" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONE[k]}</svg>`;
  // menu a gruppi (struttura a F, scelta di Marco il 20/10/2026): colonna a sinistra sul computer, pulsante Menu sotto i 1024 px
  const GRUPPI = [
    ['Rankings', [
      ['/', `${icona('classifica')}Free leaderboard <span class="badge-free">free</span>`],
      ['/free-llm.html', `${icona('classifica')}Best free LLMs`],
      ['/best-free-ai.html', `${icona('modelli')}Best free AI for every task`],
      ['/free-ai.html', `${icona('confronto')}Free AI chats`],
      ['/arena.html', `${icona('arena')}Free Arena${nuovo('2026-10-20')}`],
      ['/audio.html', `${icona('audio')}Audio${nuovo('2026-10-20')}`],
      ['/music.html', `${icona('musica')}Music${nuovo('2026-10-20')}`],
      ['/decision.html', `${icona('decisioni')}Decision models`],
    ]],
    ['Models', [
      ['/models.html', `${icona('modelli')}All free models`],
      ['/compare.html', `${icona('confronto')}Try and compare`],
      ['/3d-models.html', `${icona('tred')}3D models${nuovo('2026-10-21')}`],
      ['/always-on-agents.html', `${icona('app')}Always-on AI agents${nuovo('2026-11-06')}`],
      ['/free-ai-api.html', `${icona('app')}Free AI API radar${nuovo('2026-12-06')}`],
      ['/uncensored-models.html', `${icona('modelli')}Uncensored models${nuovo('2026-12-10')}`],
    ]],
    ['Run it yourself', [
      ['/home.html', `${icona('casa')}Run at home <span class="badge-hot">Hot</span>`],
      ['/gpus.html', `${icona('gpus')}GPUs`],
      ['/blog/free-cloud-gpus-for-ai.html', `${icona('nuvola')}Free cloud GPUs${nuovo('2026-12-26')}`],
      ['/ram.html', `${icona('ram')}RAM${nuovo('2026-10-20')}`],
      ['/ai-pcs.html', `${icona('pc')}AI PCs${nuovo('2026-10-22')}`],
      ['/phone.html', `${icona('telefono')}On your phone`],
      ['/apps.html', `${icona('app')}AI apps${nuovo('2026-10-20')}`],
    ]],
    ['Skills and tutorials', [
      ['/skills.html', `${icona('app')}Agent Skills: best this week`],
      ['/tutorials.html', `${icona('blog')}Tutorials`],
    ]],
    ['Read', [
      ['/blog/', `${icona('blog')}Blog`],
      ['/about.html', `${icona('info')}How we rank`],
    ]],
  ];
  // title: col menu chiuso restano solo le icone, il nome compare passandoci sopra
  // bollini: il titolo al passaggio è il nome senza bollini; «update» da solo se la pagina è cambiata di recente (non sulle voci «new»; può stare con «hot» perché fluttua sull’angolo e non occupa la riga): attributo data-upd, la scritta la mette style.css nella lingua della pagina, così le frasi tradotte del menu non cambiano
  const senzaBollini = (t) => t.replace(/<(span|b) class="badge-[^"]*">[^<]*<\/(span|b)>/g, '').replace(/<[^>]+>/g, '').replace(/\s+(free|New)$/, '').trim();
  const voceMenu = ([h, t]) => `<a href="${h}" title="${esc(senzaBollini(t))}"${h === attiva ? ' aria-current="page"' : ''}${!t.includes('badge-new') && aggiornata(h) ? ' data-upd' : ''}>${t}</a>`;
  const menuGruppi = GRUPPI.map(([g, v]) => `<p class="menu-gruppo">${g}</p>${v.map(voceMenu).join('')}`).join('');
  const canonico = URL_SITO + '/' + file.replace(/index\.html$/, '').replace(/\.html$/, '');
  // un'immagine di anteprima per sezione (disegnate da script/immagini.py)
  const ANTEPRIMA = { '/models.html': 'og-models.png', '/decision.html': 'og-decision.png', '/compare.html': 'og-compare.png', '/home.html': 'og-run-at-home.png', '/blog/': 'og-blog.png', '/gpus.html': 'og-gpus.png' };
  const anteprima = ANTEPRIMA[attiva?.startsWith('/blog/') ? '/blog/' : attiva] || 'og-default.png';
  const condividi = encodeURIComponent(canonico), testoCond = encodeURIComponent(titolo);
  const colonne = [
    ['Leaderboards', [['/free-llm.html', 'Best free LLMs'], ['/best-free-ai.html', 'Best free AI for every task'], ['/free-ai.html', 'Free AI chats'], ...dati.categorie.map((c) => [`/#${c.id}`, `Best free ${c.nome.toLowerCase()} models`])]],
    ['Tools', [['/home.html', 'Run at home: GPU simulator'], ['/gpus.html', 'GPUs for local AI, compared'], ['/ram.html', 'How much RAM for local AI'], ['/ai-pcs.html', 'AI PCs: Mac Studio, DGX Spark, Ryzen AI Max'], ['/phone.html', 'AI models on your phone'], ['/audio.html', 'Speech to text and text to speech'], ['/music.html', 'Free AI music generators'], ['/3d-models.html', 'Free AI 3D model generators'], ['/apps.html', 'Free and paid AI apps'], ['/embed.html', 'Widget for your site'], ['/arena.html', 'Free Arena: vote blind'], ['/compare.html', 'Try two free models'], ['/models.html', 'All free models'], ['/decision.html', 'Decision models (Jev-style)']]],
    ['Blog', [...blog.slice(0, 4).map((p) => [`/blog/${p.slug}.html`, p.titolo]), ['/blog/', 'All posts']]],
    ['About', [['/about.html', 'How we rank'], ['/about.html#faq', 'FAQ'], ['/about.html#sources', 'Data sources'], ['/blog/feed.xml', 'RSS feed'], ['https://github.com/MarcoDeliaBot/freellmrank', 'Source code']]],
  ];
  const html = `<!doctype html>
<html lang="en">
<head>
<!-- Google tag (gtag.js), con Consent Mode v2: niente cookie finché il visitatore non accetta -->
<script>
  // da www e da freellmrank.pages.dev all'indirizzo ufficiale: prima lo faceva functions/_middleware.js,
  // che però faceva contare ogni pagina nel limite giornaliero dei Workers (20/12/2026)
  if (location.hostname === 'www.freellmarena.com' || location.hostname === 'freellmrank.pages.dev') location.replace('https://freellmarena.com' + location.pathname + location.search + location.hash);
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
  // lo script di Google si carica SOLO dopo "Accept": prima del consenso non parte nessuna richiesta
  window.caricaGa = function () {
    if (window.gaCaricato) return; window.gaCaricato = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_ID}';
    document.head.appendChild(s);
    gtag('js', new Date()); gtag('config', '${GA_ID}');
  };
  try { if (localStorage.getItem('consenso') === 'si') window.caricaGa(); } catch (e) {}
  // menu laterale chiuso dal visitatore (sorgente/menu.js): si applica prima di disegnare, senza salti
  try { if (localStorage.getItem('menu') === 'chiuso') document.documentElement.classList.add('menu-chiuso'); } catch (e) {}
  // tema scelto col tasto sole/luna (sorgente/tema.js): prima di disegnare, così la pagina non lampeggia
  try { var tema = localStorage.getItem('tema'); if (tema === 'chiaro' || tema === 'scuro') document.documentElement.setAttribute('data-tema', tema); } catch (e) {}
</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descr)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${canonico}">
<meta property="og:title" content="${esc(titolo)}">
<meta property="og:description" content="${esc(descr)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonico}">
<meta property="og:site_name" content="${NOME_PIENO}">
<meta property="og:image" content="${URL_SITO}/${anteprima}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${NOME_PIENO}: the best AI models you can use for free">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0e1419">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${VER}">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="alternate" type="application/rss+xml" href="/blog/feed.xml" title="${NOME_PIENO} blog">
${(Array.isArray(jsonld) ? jsonld : [jsonld]).filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<header class="top"><div class="barra">
  <a class="logo" href="/"><img src="/favicon.svg" alt="FreeLLMArena logo" width="26" height="26">${NOME.testa}<span>${NOME.coda}</span></a>
  <span class="barra-spazio"></span>
  <a class="barra-link" href="/arena.html">Vote in Free Arena</a>
  <button type="button" class="icona-btn cerca-apri" aria-label="Search the site" title="Search the site">${ICONA_CERCA}</button>
  <details class="menu-mobile"><summary aria-label="Open the menu">Menu</summary><nav class="menu-pannello" aria-label="Site sections">${menuGruppi}<div class="menu-lingua"><!--lingue-->${TASTO_TEMA}</div></nav></details>
</div></header>
<div class="impianto">
<aside class="lato"><div class="lato-testa"><a class="logo logo-lato" href="/"><img src="/favicon.svg" alt="FreeLLMArena logo" width="28" height="28">${NOME.testa}<span>${NOME.coda}</span><b class="badge-free">free</b></a><span class="lato-icone"><button type="button" class="icona-btn cerca-apri" aria-label="Search the site" title="Search the site">${ICONA_CERCA}</button><button type="button" class="icona-btn lato-chiudi" aria-label="Collapse the menu" title="Collapse the menu" data-apri="Expand the menu" aria-expanded="true">${ICONA_PANNELLO}</button></span></div><nav class="menu-lato" aria-label="Site sections">${menuGruppi}</nav><div class="lato-lingua"><!--lingue-->${TASTO_TEMA}</div><p class="lato-piede"><b>${esc(NOME_PIENO)}</b><br>Data updated ${esc(dati.aggiornato)}<br>Blind human votes from Arena</p></aside>
<main class="contenuto">
${corpo}
<p class="condividi small"><span class="muted">Share this page:</span><a href="https://x.com/intent/post?url=${condividi}&amp;text=${testoCond}" rel="noopener" target="_blank">X</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${condividi}" rel="noopener" target="_blank">LinkedIn</a><a href="https://www.reddit.com/submit?url=${condividi}&amp;title=${testoCond}" rel="noopener" target="_blank">Reddit</a><a href="https://wa.me/?text=${testoCond}%20${condividi}" rel="noopener" target="_blank">WhatsApp</a><button type="button" class="link-btn" data-copia="${canonico}">Copy link</button></p>
${file === 'report.html' ? '' : `<p class="small segnala-link">Spotted a wrong number or a broken link? <a href="/report?from=${encodeURIComponent('/' + file.replace(/(index)?\.html$/, ''))}" rel="nofollow">Report a mistake</a></p>`}
</main>
</div>
<footer><div class="wrap">
  <div class="piede">
    <div class="piede-marca"><a class="logo" href="/">${NOME.testa}<span>${NOME.coda}</span></a><p>The best AI models you can use for free, ranked by real human votes.</p><p><a href="https://www.google.com/preferences/favorites?q=freellmarena.com" target="_blank" rel="noopener">Add to favorites on Google</a></p></div>
    ${colonne.map(([t, l]) => `<div><h3>${t}</h3><ul>${l.map(([h, x]) => `<li><a href="${h}"${h.startsWith('http') ? ' rel="noopener"' : ''}>${esc(x)}</a></li>`).join('')}</ul></div>`).join('')}
  </div>
  ${ARTE}
  <p>Rankings: <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">Arena leaderboard dataset</a> by Arena Intelligence, licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We filtered it to models you can use for free and added sizes from Hugging Face. ${esc(NOME_PIENO)} is not affiliated with Arena. Data updated ${esc(dati.aggiornato)}.</p>
  <p><a class="link-youtube" href="https://www.youtube.com/@FreeLLMArena" rel="noopener"><svg viewBox="0 0 28 20" width="21" height="15" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#FF0000"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>Our videos on YouTube</a> · <a href="/privacy.html">Privacy and cookies</a> · <a href="/terms.html">Terms of service</a> · <button type="button" class="link-btn" id="consenso-cambia">Cookie settings</button></p>
</div></footer>
<dialog class="cerca" id="cerca" aria-label="Search the site"><form method="dialog" class="cerca-testa"><span class="cerca-lente">${ICONA_CERCA}</span><input type="search" id="cerca-campo" placeholder="Search models, GPUs, guides…" aria-label="Search models, GPUs, guides" autocomplete="off" spellcheck="false"><button type="submit" class="icona-btn" aria-label="Close search" title="Close search">✕</button></form><ul class="cerca-risultati" id="cerca-risultati" role="listbox" aria-label="Results"></ul><p class="cerca-vuoto small muted" id="cerca-vuoto" hidden>No results. Try a model name, a GPU or a topic.</p><p class="cerca-aiuto small muted">Press / or Ctrl+K to search from any page.</p></dialog>
<div class="consenso" id="consenso" role="dialog" aria-live="polite" aria-label="Cookie consent" hidden>
  <p>We use Google Analytics to count visits, only if you agree. No ads, no tracking for advertising. <a href="/privacy.html">Details</a></p>
  <div class="row"><button type="button" class="btn" id="consenso-no">Reject</button><button type="button" class="btn" id="consenso-si">Accept</button></div>
</div>
<script src="/sito.js?v=${VER}" defer></script>
${script ? `<script type="module" src="/${script}?v=${VER}"></script>` : ''}
</body>
</html>
`;
  const dest = path.join(SITO, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, htmlCompleto ?? html);
  pagine.push(file);
  // ricerca: titolo senza il nome del sito, una riga di descrizione, il tipo di pagina
  if (!/^(404|report|embed)\.html$/.test(file)) {
    const tipo = file.startsWith('model/') ? 'Model' : file.startsWith('gpu/') || file === 'gpus.html' ? 'GPU' : file.startsWith('compare/') ? 'Comparison' : file.startsWith('blog/') ? (file.startsWith('blog/video-') ? 'Video' : 'Blog') : 'Page';
    indice.push({ u: '/' + file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''), t: titolo.replace(/\s*·\s*FreeLLMArena$/, ''), d: String(descr || '').slice(0, 140), k: tipo });
  }
}
