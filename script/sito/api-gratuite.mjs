// Pagina /free-ai-api: radar delle API AI gratuite (6/12/2026, Marco: «voglio mettere un radar delle api gratuite,
// mettiamo la distinzione, con registrazione o senza e tutto quello che può essere utile, automatizziamo il servizio
// con sempre nuove info, nascondendo quelle che non funzionano più»).
// Dati in dati/api-gratuite.json, scritti ogni mattina da script/radar-api.mjs: l'elenco aperto di Free-LLM (MIT)
// più le nostre prove dai server di GitHub. «Senza registrazione» = ha risposto a una domanda SENZA chiave negli
// ultimi 7 giorni. Le API nascoste (3 giorni senza risposta, o non più gratis) finiscono in fondo, chiuse.
import fs from 'node:fs';
import path from 'node:path';
import { esc, pagina, NOME_PIENO, RADICE, barraSezioni, nuovo } from './comune.mjs';

const GIORNI_SENZA_CHIAVE = 7;
const GIORNI_NUOVA = 14;
const ACCESSO = {
  nessuno: ['No sign-up', 'free', 'It answered a test request with no key and no account.'],
  account: ['Free account, no card', 'web', 'Sign up with email, Google or GitHub to get a key. No card.'],
  telefono: ['Phone check', 'quota', 'Sign up and verify a phone number to get a key.'],
  carta: ['Card required', 'bad', 'You must add a card, even if the free part is not charged.'],
};
const ORDINE_ACCESSO = ['nessuno', 'account', 'telefono', 'carta'];
const GRATIS = {
  permanente: ['Free tier', 'Free with rate limits, no end date. The provider can still change it.'],
  rinnovabile: ['Credits that refill', 'A free allowance that refills every day or month.'],
  prova: ['One-time credit', 'Free credit when you sign up. When it is spent, you pay.'],
};
const fmtData = (d) => new Date(String(d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const giorni = (d, oggi) => (Date.parse(oggi) - Date.parse(String(d).slice(0, 10))) / 864e5;
const taglia = (s, n = 150) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

// nomi dei modelli: «GPT-OSS 120B», «openai/gpt-oss-120b:free» e «gpt-oss-120b» diventano la stessa chiave
const VIA = new Set(['instruct', 'it', 'free', 'preview', 'chat', 'fp8', 'latest', 'stealth', 'hf', 'high', 'low', 'minimal', 'image', 'vision']);
export const chiaveModello = (s) => String(s || '').toLowerCase().replace(/:free$/, '').replace(/^.*\//, '').split(/[^a-z0-9]+/)
  .filter((t) => t && !VIA.has(t) && !/^\d{4}$|^\d{6,8}$/.test(t)).join('');

export function indiceArena(modelli) {
  const mappa = new Map();
  for (const u of modelli) {
    const punti = u.cat?.chat?.punti;
    if (!punti) continue;
    for (const n of [u.nome, ...Object.values(u.nomi || {})]) {
      const k = chiaveModello(n);
      if (k && (!mappa.has(k) || mappa.get(k).cat.chat.punti < punti)) mappa.set(k, u);
    }
  }
  return mappa;
}

export function preparaRadar(file, modelli, oggi, fileNostre = path.join(RADICE, 'dati', 'api-nostre.json')) {
  if (!fs.existsSync(file)) return null;
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  // avvisi con fonte ufficiale (dati/api-nostre.json): letti qui, così il giro quotidiano del radar non li può perdere
  const avvisi = fs.existsSync(fileNostre) ? JSON.parse(fs.readFileSync(fileNostre, 'utf8')).avvisi || {} : {};
  const arena = indiceArena(modelli);
  const nuove = new Set(r.cambi.filter((c) => c.cosa === 'nuova' && giorni(c.data, oggi) <= GIORNI_NUOVA).map((c) => c.id));
  for (const a of r.api) {
    a.ultimo = a.controlli?.[0] || null;
    a.accesso = a.senzaChiave && giorni(a.senzaChiave.data, oggi) <= GIORNI_SENZA_CHIAVE ? 'nessuno' : a.accessoFonte;
    a.nuova = nuove.has(a.id);
    a.avvisi = avvisi[a.id] || [];
    a.arena = [];
    const viste = new Set();
    for (const m of a.modelli) {
      if (m.tipo !== 'chat') continue;
      const u = arena.get(chiaveModello(m.nome)) || arena.get(chiaveModello(m.id));
      if (u && !viste.has(u.href)) { viste.add(u.href); a.arena.push({ u, m }); }
    }
    a.arena.sort((x, y) => y.u.cat.chat.punti - x.u.cat.chat.punti);
    a.migliore = a.arena[0] || null;
  }
  const rango = { ok: 0, su: 1, np: 1, undefined: 2, ko: 3 };
  const ordina = (x, y) => ORDINE_ACCESSO.indexOf(x.accesso) - ORDINE_ACCESSO.indexOf(y.accesso)
    || rango[x.ultimo?.esito] - rango[y.ultimo?.esito]
    || (y.migliore?.u.cat.chat.punti || 0) - (x.migliore?.u.cat.chat.punti || 0)
    || y.modelli.length - x.modelli.length || x.nome.localeCompare(y.nome);
  r.visibili = r.api.filter((a) => !a.nascosto).sort(ordina);
  r.nascoste = r.api.filter((a) => a.nascosto).sort((x, y) => String(y.nascosto.dal).localeCompare(String(x.nascosto.dal)));
  return r;
}

const stato = (a) => {
  const c = a.ultimo;
  if (!c) return '<span class="tag novoti">Not checked yet</span>';
  const quando = fmtData(c.data);
  if (c.esito === 'ok') return `<span class="tag free radar-stato" title="Checked ${quando}">Answers with no key</span>`;
  if (c.esito === 'su') return `<span class="tag web radar-stato" title="Checked ${quando}">Online</span>`;
  if (c.esito === 'np') return '<span class="tag novoti" title="The address needs your own account id">Not testable</span>';
  return `<span class="tag bad radar-stato" title="Checked ${quando}">No answer for ${a.giorniKo} day${a.giorniKo === 1 ? '' : 's'}</span>`;
};

const curl = (a) => {
  const base = a.baseUrl.replace(/\/+$/, '');
  const chiave = a.id === 'ai-horde' ? ` \\\n  -H "Authorization: Bearer 0000000000"` : '';
  return `curl ${base}/chat/completions \\\n  -H "Content-Type: application/json"${chiave} \\\n  -d '{"model": "${a.senzaChiave.modello}", "messages": [{"role": "user", "content": "Hello"}]}'`;
};

const riga = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(taglia(v))}</dd>` : '');
// Il limite che l'API dichiara da sola a chi non ha la chiave (intestazione x-ratelimit-limit-year, letta dal radar).
// Vale più del testo della fonte: il 7/12/2026 la fonte dava «2 RPM» a OVH, ma la seconda richiesta era bloccata fino a fine anno.
export const limiteMisurato = (a) => {
  const n = a.limiteMisurato?.anno;
  return n ? `${n} request${n > 1 ? 's' : ''} per model per year with no key (the API says so itself: x-ratelimit-limit-year: ${n}, read on ${fmtData(a.limiteMisurato.data)})` : null;
};

export function scheda(a, oggi) {
  const [acc, classe, spiegaAcc] = ACCESSO[a.accesso];
  const [gratis, spiegaGratis] = GRATIS[a.gratis] || GRATIS.permanente;
  const l = a.limiti || {};
  const modelliTesto = a.modelli.filter((m) => m.tipo === 'chat').slice(0, 4).map((m) => {
    const u = a.arena.find((x) => x.m === m)?.u;
    return u ? `<a class="tag web" href="${u.href}">${esc(m.nome)}</a>` : `<span class="tag novoti">${esc(m.nome)}</span>`;
  }).join('');
  const piu = a.modelli.length - Math.min(4, a.modelli.filter((m) => m.tipo === 'chat').length);
  const testo = [a.nome, a.id, acc, gratis, ...a.modelli.map((m) => m.nome)].join(' ').toLowerCase();
  return `<article class="agente radar-api" id="${esc(a.id)}" data-accesso="${a.accesso}" data-gratis="${esc(a.gratis)}" data-testo="${esc(testo)}">
<div class="agente-testa"><h3>${esc(a.nome)}</h3>${a.nuova ? '<span class="badge-new">New</span>' : ''}${stato(a)}</div>
<div class="row radar-etichette"><span class="tag ${classe}" title="${esc(spiegaAcc)}">${acc}</span>${a.avvisi.filter((v) => v.etichetta).map((v) => `<span class="tag bad">${esc(v.etichetta)}</span>`).join('')}<span class="tag quota" title="${esc(spiegaGratis)}">${gratis}</span>${a.tipo === 'gateway' ? '<span class="tag web" title="Routes your request to models hosted by other companies">Gateway</span>' : ''}${a.openai ? '<span class="tag web" title="Works with the OpenAI SDK: change only the base URL and the key">OpenAI-compatible</span>' : ''}${a.ue ? `<span class="tag web" title="European company">EU · ${esc(a.ue)}</span>` : ''}</div>
${a.avvisi.length ? `<ul class="radar-avvisi small">${a.avvisi.map(avviso).join('')}</ul>` : ''}
${a.migliore ? `<p class="small">Best model here on our Arena: <a href="${a.migliore.u.href}"><b>${esc(a.migliore.u.nome)}</b></a>, chat score ${a.migliore.u.cat.chat.punti}.</p>` : ''}
<dl class="agente-dati small">
${limiteMisurato(a) ? `<dt>Limit with no key</dt><dd>${esc(limiteMisurato(a))}</dd>${riga('Listed by our source', l.minuto)}` : riga('Rate limit', l.minuto)}${riga('Daily limit', l.giorno)}${riga('Free credit', l.crediti ? `${l.crediti}${l.durata ? ` (${l.durata})` : ''}` : null)}
<dt>Free models</dt><dd>${a.modelli.length}</dd>
${a.modelliPubblici > a.modelli.length ? `<dt>All models</dt><dd>${a.modelliPubblici}, free and paid</dd>` : ''}
</dl>
${modelliTesto ? `<div class="radar-modelli">${modelliTesto}${piu > 0 ? `<span class="small muted">+${piu} more</span>` : ''}</div>` : ''}
${a.baseUrl ? `<div class="radar-url"><code>${esc(a.baseUrl)}</code><button type="button" class="btn copia" data-copia="${esc(a.baseUrl)}" aria-label="Copy the base URL of ${esc(a.nome)}">Copy</button></div>` : ''}
<p class="small muted">${a.sito ? `<a href="${esc(a.sito)}" rel="noopener nofollow" target="_blank">${esc(dominio(a.sito))}</a> · ` : ''}${a.pagina ? `<a href="${esc(a.pagina)}" rel="noopener" target="_blank">limits and setup on Free-LLM</a> · ` : ''}${a.lettaDaNoi ? `<a href="${esc(a.lettaDaNoi.url)}" rel="noopener nofollow" target="_blank">limits read by us</a> on ${fmtData(a.lettaDaNoi.data)}, not tested with an account · ` : ''}on our radar since ${fmtData(a.primaVista)}</p>
</article>`;
}

// un avviso: cosa succede, con la pagina ufficiale e la data in cui l'abbiamo letta
const avviso = (v) => `<li><b>${esc(v.titolo)}:</b> ${esc(v.testo)} <a href="${esc(v.url)}" rel="noopener nofollow" target="_blank">${esc(v.fonte)}</a>, read on ${fmtData(v.data)}.</li>`;

const COSA = {
  nuova: () => 'Added to the radar',
  nascosta: (c) => `Hidden: ${c.nota || 'stopped working'}`,
  tornata: () => 'Back: working again',
  'senza-chiave': () => 'Now answers with no sign-up',
  'serve-chiave': () => 'Now asks for a key',
};

export function paginaApiGratuite(dati, modelli, blog) {
  const oggi = new Date().toISOString().slice(0, 10);
  const r = preparaRadar(path.join(RADICE, 'dati', 'api-gratuite.json'), modelli, oggi);
  if (!r) return;
  const vis = r.visibili, senza = vis.filter((a) => a.accesso === 'nessuno');
  const perAccesso = Object.fromEntries(ORDINE_ACCESSO.map((k) => [k, vis.filter((a) => a.accesso === k).length]));
  const modelliUnici = new Set(vis.flatMap((a) => a.modelli.filter((m) => m.tipo === 'chat').map((m) => chiaveModello(m.nome) || m.id))).size;
  const controllato = r.controllato ? `${fmtData(r.controllato)}, ${r.controllato.slice(11, 16)} UTC` : 'from tomorrow morning';
  const cambi = r.cambi.filter((c) => giorni(c.data, oggi) <= 30);
  // 9/12/2026: un cambio punta alla scheda dell'API solo se è ancora in elenco. Un'API nascosta non ha scheda: il link va al
  // riquadro «Stopped working»; un'API sparita del tutto resta senza link (prima: ancora rotta e aggiornamento del sito fermo).
  const visibili = new Set(vis.map((a) => a.id)), nascoste = new Set(r.nascoste.map((a) => a.id));
  const ancora = (c) => visibili.has(c.id) ? `<a href="#${esc(c.id)}">${esc(c.nome)}</a>`
    : nascoste.has(c.id) ? `<a href="#stopped">${esc(c.nome)}</a>` : `<b>${esc(c.nome)}</b>`;

  const senzaPanel = senza.length
    ? `<div class="agenti">${senza.map((a) => `<article class="agente"><div class="agente-testa"><h3>${esc(a.nome)}</h3>${stato(a)}</div>
<p class="small">Answered our test on ${fmtData(a.senzaChiave.data)} with model <code>${esc(a.senzaChiave.modello)}</code>. ${esc(limiteMisurato(a) || taglia(a.limiti?.minuto || '', 120))}</p>
<pre class="codice">${esc(curl(a))}</pre>
<p class="small muted"><a href="#${esc(a.id)}">Full card</a>${a.sito ? ` · <a href="${esc(a.sito)}" rel="noopener nofollow" target="_blank">${esc(dominio(a.sito))}</a>` : ''}</p></article>`).join('\n')}</div>`
    : '<p>No API answered our test without a key today. The cards below show which ones only need a free account.</p>';

  const filtriAccesso = [['', `All (${vis.length})`], ...ORDINE_ACCESSO.filter((k) => perAccesso[k]).map((k) => [k, `${ACCESSO[k][0]} (${perAccesso[k]})`])];
  const filtriGratis = [['', 'Any kind of free'], ...Object.entries(GRATIS).map(([k, [n]]) => [k, n])];

  const domande = [
    ['Is there a free AI API with no sign-up?', senza.length
      ? `Yes. Today ${senza.length} answered our test request with no key and no account: ${senza.map((a) => a.nome).join(', ')}. Limits are low and they can change at any time, so use them for tests and small projects.`
      : 'Today none answered our test request without a key. Most free APIs need a free account, usually with no card.'],
    ['Which free AI API is the best?', `It depends on the model you need. Each card shows the best model it offers on our Arena, ranked by real votes. For the strongest free models with a free account, start with the cards at the top of the “Free account, no card” group.`],
    ['What is the difference between a free tier, refilling credits and a trial?', 'A free tier is free with rate limits and no end date. Refilling credits give you a free allowance every day or month. A trial gives you credit once: when it is spent, you pay. Any of them can end when the provider decides.'],
    ['Are free AI APIs safe for private data?', 'Your prompts go to the provider’s servers and some free tiers may use them to improve their models. Do not send personal or company data. For private data, run an open model on your own computer.'],
  ];

  pagina({
    file: 'free-ai-api.html', attiva: '/free-ai-api.html', dati, blog, script: 'free-api.js',
    titolo: `Free AI API Radar: ${vis.length} Free LLM APIs, ${senza.length ? `${senza.length} With No Sign-Up, ` : ''}Checked Daily · ${NOME_PIENO}`,
    descr: `${vis.length} free AI and LLM APIs checked every day: ${senza.length ? `${senza.length} work with no sign-up, ` : ''}${perAccesso.account} need only a free account, no card. Limits, credits, base URLs and the best model on each, ranked by Arena votes.`,
    jsonld: [
      { '@type': 'ItemList', name: 'Free AI APIs', itemListElement: vis.slice(0, 30).map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.nome, url: a.sito || a.pagina })) },
      { '@type': 'FAQPage', mainEntity: domande.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
    corpo: `<div style="display:grid;gap:.4rem">
<h1>Free AI API radar${nuovo('2026-12-06')}</h1>
<p class="lead">Every free AI and LLM API we know of, checked every morning. We send each one a test request with no key to find the ones you can use with no sign-up, and we hide the ones that stop working.</p>
</div>
<div class="tiles">
<div class="tile"><span class="small muted">Free APIs on the radar</span><b>${vis.length}</b><span class="small muted">${r.nascoste.length ? `${r.nascoste.length} hidden: stopped working or no longer free` : 'all hosted online, ready to call'}</span></div>
<div class="tile"><span class="small muted">No sign-up needed</span><b>${senza.length}</b><span class="small muted">answered with no key in the last ${GIORNI_SENZA_CHIAVE} days</span></div>
<div class="tile"><span class="small muted">Free account, no card</span><b>${perAccesso.account}</b><span class="small muted">email, Google or GitHub sign-up</span></div>
<div class="tile"><span class="small muted">Last check</span><b>${esc(controllato.split(',')[0])}</b><span class="small muted">${esc(controllato.split(',')[1] || '')} · ${modelliUnici} free models in all</span></div>
</div>
${barraSezioni([['no-signup', 'No sign-up'], ['all', 'All free APIs'], ['changes', 'What changed'], ['start', 'Quick start'], ...(r.nascoste.length ? [['stopped', 'Stopped working']] : []), ['faq', 'FAQ'], ['how', 'How we check']])}
<div class="panel" id="no-signup"><h2>Free AI APIs with no sign-up</h2>
<p class="small muted">These answered our test request with no key and no account. Copy the command into a terminal and it works right away.</p>
${senzaPanel}</div>
<div class="panel" id="all"><h2>All free AI APIs</h2>
<div class="row radar-filtri"><span class="small muted">Access:</span><span class="tabs" role="group" aria-label="Filter by access">${filtriAccesso.map(([k, n], i) => `<button type="button" aria-pressed="${i === 0}" data-accesso="${k}">${n}</button>`).join('')}</span></div>
<div class="row radar-filtri"><span class="small muted">Kind of free:</span><span class="tabs" role="group" aria-label="Filter by kind of free">${filtriGratis.map(([k, n], i) => `<button type="button" aria-pressed="${i === 0}" data-gratis="${k}">${n}</button>`).join('')}</span>
<input type="search" class="radar-cerca" placeholder="Search a provider or a model" aria-label="Search a provider or a model"></div>
<p class="small muted" id="radar-conta" aria-live="polite">${vis.length} APIs shown</p>
<div class="agenti">${vis.map((a) => scheda(a, oggi)).join('\n')}</div>
<p class="small muted">Limits and credits come from the providers’ official pages through Free-LLM and change often: check the provider before you rely on them. “Online” means the server answered but asked for a key.</p>
</div>
<div class="panel" id="changes"><h2>What changed in the last 30 days</h2>
${cambi.length ? `<ul class="radar-cambi">${cambi.slice(0, 60).map((c) => `<li><span class="small muted">${fmtData(c.data)}</span> ${ancora(c)}: ${esc((COSA[c.cosa] || (() => c.cosa))(c))}</li>`).join('')}</ul>` : '<p>No changes yet: the radar started on 6 December 2026. New APIs, the ones that stop working and the ones that come back will show up here.</p>'}
</div>
<div class="panel" id="start"><h2>Quick start: use any of them in 30 seconds</h2>
<p>Most of these APIs are OpenAI-compatible: you use the same code and change only the base URL, the key and the model name.</p>
<pre class="codice">${esc(`from openai import OpenAI

client = OpenAI(base_url="BASE_URL_FROM_THE_CARD", api_key="YOUR_FREE_KEY")
reply = client.chat.completions.create(
    model="MODEL_NAME",
    messages=[{"role": "user", "content": "Hello"}],
)
print(reply.choices[0].message.content)`)}</pre>
<p class="small muted">Want no limits and no account at all? Run an open model on your own computer: see <a href="/home.html">Run at home</a> and the <a href="/free-llm.html">best free LLMs</a>.</p>
</div>
${r.nascoste.length ? `<div class="panel" id="stopped"><details><summary><h2 style="display:inline">Stopped working (${r.nascoste.length})</h2></summary>
<p class="small muted">Hidden from the list above. If one starts working again, it comes back on its own.</p>
<ul class="radar-cambi">${r.nascoste.map((a) => `<li><b>${esc(a.nome)}</b> <span class="small muted">since ${fmtData(a.nascosto.dal)}: ${a.nascosto.motivo === 'ko' ? 'no answer for 3 days in a row' : 'no longer listed as free'}</span></li>`).join('')}</ul></details></div>` : ''}
<div class="panel" id="faq"><h2>Questions</h2>
<div class="faq-griglia">${domande.map(([q, a]) => `<div class="faq-voce"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('')}</div></div>
<div class="panel" id="how"><h2>How we check</h2>
<ul>
<li><b>The list.</b> Providers, limits, credits and models come from <a href="${esc(r.fonte.url)}" rel="noopener" target="_blank">Free-LLM</a>, an open list (${esc(r.fonte.licenza)} license) rebuilt every night from the providers’ official pages${r.fonte.aggiornata ? `, last updated ${fmtData(r.fonte.aggiornata)}` : ''}. Thanks to its authors.</li>
<li><b>Our test, every morning.</b> From GitHub’s servers we ask each API for its model list and send it a one-word question with no key. If it answers, the API goes under “No sign-up”. If the server answers but asks for a key, it is “Online”.</li>
<li><b>Hiding.</b> An API that does not answer for 3 days in a row, or that is no longer free, leaves the list. One bad day is not enough. Nothing is deleted: it comes back when it works again.</li>
<li><b>Best model.</b> We match each provider’s free models with our <a href="/">leaderboard</a> and show the one with the highest Arena chat score.</li>
</ul></div>`,
  });
}
