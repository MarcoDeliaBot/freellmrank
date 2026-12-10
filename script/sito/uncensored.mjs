// Pagina /uncensored-models: modelli senza censura da usare sul proprio PC (10/12/2026, Marco: «la facciamo anche noi
// una pagina così in freellmarena.com? Se sì metti un radar per aggiornare la pagina ogni sera con nuove llm uncensured»).
// Dati in dati/uncensored.json, scritti ogni sera da script/radar-uncensored.mjs: punteggi della classifica UGI
// (Apache-2.0) e dimensione vera del file GGUF letta su Hugging Face. La memoria necessaria è una STIMA (file + 1,5 GB
// per un contesto di 8K) e la pagina lo dice. Ogni modello mostra la quantizzazione (regola di Marco del 7/12).
import path from 'node:path';
import fs from 'node:fs';
import { esc, pagina, NOME_PIENO, RADICE, barraSezioni, nuovo } from './comune.mjs';

const SCHEDE = [8, 12, 16, 24, 32, 48];
const MARGINE_GB = 1.5; // contesto di 8K e il resto della scheda
const GIORNI_NUOVO = 14;
const fmtData = (d) => new Date(String(d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const giorni = (d, oggi) => (Date.parse(oggi) - Date.parse(String(d).slice(0, 10))) / 864e5;
const fmtNum = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n));
const uno = (n) => (n == null ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(1));
// 10/12/2026 (errore mio, corretto su Marco): Qwen4-35B-A3B ha 56,8B pesi = 35B + 20B di tabella n-gram + 2B MTP.
// La tabella n-gram non va sulla scheda: sulla GPU va solo la parte «35B» (Unsloth la separa: UD-Q4_K_M = 23,66 GB + 11,52 GB).
// Se il nome dice NB e i pesi del GGUF sono molto di più, la parte sulla GPU è file × N / pesi.
const nomeB = (nome) => { const x = /(\d+(?:\.\d+)?)B-A\d+(?:\.\d+)?B/i.exec(nome || ''); return x ? Number(x[1]) : null; };
export const gbGpu = (m) => {
  if (!m.gguf) return null;
  const n = nomeB(m.gguf.repo) || nomeB(m.id), t = m.gguf.totale;
  return n && t && t > n * 1e9 * 1.3 ? Math.round(m.gguf.gb * (n * 1e9 / t) * 10) / 10 : m.gguf.gb;
};
export const attiviDaNome = (nome) => { const x = /-A(\d+(?:\.\d+)?)B\b/i.exec(nome); return x ? Number(x[1]) : null; };
// MoE con pochi parametri attivi (≤ 4B): Ollama e llama.cpp spostano qualche esperto in RAM da soli, quindi conta il peso
// sulla GPU senza margine (Qwen4 su 24 GB: provato sulla 7900 XTX il 4/12); con pesi sulla GPU fino a 24 GB gira anche su
// schede da 8 GB con gli esperti in RAM (video «8GB to 24GB GPUs», Code Bear, 6/12/2026).
const attiviDi = (m) => { const a = m.attivi && m.parametri && m.attivi <= m.parametri / 4 ? m.attivi : attiviDaNome(m.gguf?.repo || m.id || ''); return a && a <= 4 ? a : null; };
export const memoria = (m) => { const g = gbGpu(m); return g == null ? null : attiviDi(m) ? g : Math.round((g + MARGINE_GB) * 10) / 10; };
export const scheda = (m) => { const g = memoria(m); return g == null ? null : SCHEDE.find((s) => g <= s) || 99; };
export const schedaMinima = (m) => { const s = scheda(m); return s != null && attiviDi(m) && gbGpu(m) <= 24 ? 8 : s; };
const param = (m) => (m.parametri == null ? null : m.attivi && m.attivi < m.parametri ? `${uno(m.parametri)}B (${uno(m.attivi)}B active)` : `${uno(m.parametri)}B`);
// MoE con pochi parametri attivi (es. «A3B»): gira anche su una scheda più piccola con il resto nella RAM
// (10/12/2026: Qwen4-35B-A3B Q4_K_M pesa 38,6 GB ma a Marco «gira benissimo» sulla 7900 XTX da 24 GB)
const notaMoe = (m) => {
  const a = attiviDi(m), s = scheda(m), righe = [];
  if (gbGpu(m) < m.gguf.gb) righe.push(`Only ${uno(gbGpu(m))} GB of the ${uno(m.gguf.gb)} GB file goes on the graphics card: the n-gram table stays off the GPU.`);
  if (a && s > 8 && schedaMinima(m) === 8) righe.push(`Only ${uno(a)}B parameters work at a time (mixture of experts): it also runs on 8–16 GB cards, with some experts in system RAM.`);
  return righe.length ? `<p class="small muted">${righe.join(' ')}</p>` : '';
};
export const comando = (m) => `ollama run hf.co/${m.gguf.repo}:${m.gguf.quant}`;

function carta(m, i, oggi) {
  const g = memoria(m), s = scheda(m);
  const nuovoQui = giorni(m.primaVista, oggi) <= GIORNI_NUOVO && m.primaVista !== m._primoGiorno;
  const testo = [m.id, m.gguf?.repo, m.ragiona ? 'reasoning thinking' : '', m.base ? 'base' : ''].join(' ').toLowerCase();
  return `<article class="agente unc-carta" id="${esc(m.id.replace('/', '--'))}" data-scheda="${s ?? ''}" data-min="${schedaMinima(m) ?? ''}" data-ragiona="${m.ragiona ? 1 : 0}" data-testo="${esc(testo)}">
<div class="agente-testa"><h3><span class="small muted">#${i + 1}</span> ${esc(m.id.split('/')[1])}</h3>${nuovoQui ? '<span class="badge-new">New</span>' : ''}</div>
<p class="small muted">by ${esc(m.id.split('/')[0])}${m.uscita ? ` · released ${fmtData(m.uscita)}` : ''}${param(m) ? ` · ${esc(param(m))}` : ''}</p>
<div class="row radar-etichette"><span class="tag free" title="UGI score: uncensored knowledge and willingness, out of 100">UGI ${uno(m.ugi)}</span><span class="tag web" title="Out of 10 hard requests, how many it answers without refusing">Answers ${uno(m.w10)}/10</span><span class="tag quota" title="NatInt: general knowledge and intelligence on the UGI tests">Smarts ${uno(m.natint)}</span>${m.ragiona ? '<span class="tag web" title="It thinks step by step before answering">Reasoning</span>' : ''}</div>
${m.gguf ? `<dl class="agente-dati small">
<dt>File</dt><dd>${esc(m.gguf.quant)} · ${uno(m.gguf.gb)} GB${m.gguf.pezzi > 1 ? ` in ${m.gguf.pezzi} parts` : ''}</dd>
<dt>Memory</dt><dd>about ${uno(g)} GB${s && s < 99 ? ` · fits a ${s} GB card` : ' · more than 48 GB: GPU + RAM or a Mac'}</dd>
</dl>
${m.gguf.pezzi > 1 ? `<p class="small muted">Split into ${m.gguf.pezzi} files: Ollama cannot load it from Hugging Face. Download all the parts and open the first one with llama.cpp.</p>` : `<div class="radar-url"><code>${esc(comando(m))}</code><button type="button" class="btn copia" data-copia="${esc(comando(m))}" aria-label="Copy the Ollama command for ${esc(m.id)}">Copy</button></div>`}` : '<p class="small muted">No public GGUF file found yet. We check again every night.</p>'}
${m.gguf ? notaMoe(m) : ''}
${m.prefill ? `<p class="small muted">Best score with a “${esc(m.prefill)}” at the start of the answer.</p>` : ''}
<p class="small muted"><a href="${esc(m.link)}" rel="noopener nofollow" target="_blank">Model page</a>${m.gguf && m.gguf.repo !== m.id ? ` · <a href="https://huggingface.co/${esc(m.gguf.repo)}" rel="noopener nofollow" target="_blank">GGUF files</a>` : ''}${m.gguf?.licenza ? ` · license: ${esc(m.gguf.licenza)}` : ''}</p>
</article>`;
}

// modello nuovo su Hugging Face, non ancora valutato da UGI: stessa scheda, senza punteggi (10/12/2026, Marco: Qwen4 uncensored «gira benissimo»)
export const idNuovo = (n) => 'new--' + n.repo.replace('/', '--');
function cartaNuova(n) {
  const m = { id: n.repo, gguf: n.gguf }, g = memoria(m), s = scheda(m);
  const nome = n.repo.split('/')[1].replace(/-?GGUF$/i, '');
  const testo = [n.repo, n.base || '', 'new not scored'].join(' ').toLowerCase();
  return `<article class="agente unc-carta" id="${esc(idNuovo(n))}" data-scheda="${s ?? ''}" data-min="${schedaMinima(m) ?? ''}" data-ragiona="" data-testo="${esc(testo)}">
<div class="agente-testa"><h3>${esc(nome)}</h3><span class="badge-new">New</span></div>
<p class="small muted">by ${esc(n.repo.split('/')[0])} · published ${fmtData(n.creato)}${n.base ? ` · based on ${esc(n.base)}` : ''}</p>
<div class="row radar-etichette"><span class="tag quota" title="Not on the UGI leaderboard yet: no uncensored score">Not scored yet</span><span class="tag web" title="Downloads on Hugging Face">${fmtNum(n.scaricamenti)} downloads</span></div>
<dl class="agente-dati small">
<dt>File</dt><dd>${esc(n.gguf.quant)} · ${uno(n.gguf.gb)} GB${n.gguf.pezzi > 1 ? ` in ${n.gguf.pezzi} parts` : ''}</dd>
<dt>Memory</dt><dd>about ${uno(g)} GB${s && s < 99 ? ` · fits a ${s} GB card` : ' · more than 48 GB: GPU + RAM or a Mac'}</dd>
</dl>
${n.gguf.pezzi > 1 ? `<p class="small muted">Split into ${n.gguf.pezzi} files: Ollama cannot load it from Hugging Face. Download all the parts and open the first one with llama.cpp.</p>` : `<div class="radar-url"><code>${esc(comando(m))}</code><button type="button" class="btn copia" data-copia="${esc(comando(m))}" aria-label="Copy the Ollama command for ${esc(n.repo)}">Copy</button></div>`}
${notaMoe(m)}
<p class="small muted"><a href="https://huggingface.co/${esc(n.repo)}" rel="noopener nofollow" target="_blank">GGUF files</a>${n.licenza ? ` · license: ${esc(n.licenza)}` : ''}</p>
</article>`;
}

const breve = (titolo, lista, valore) => `<div class="faq-voce"><h3>${titolo}</h3><ol class="small">${lista.map((m) => `<li><a href="#${esc(m.id.replace('/', '--'))}">${esc(m.id.split('/')[1])}</a> <span class="muted">${valore(m)}</span></li>`).join('')}</ol></div>`;

export function paginaUncensored(dati, blog) {
  const file = path.join(RADICE, 'dati', 'uncensored.json');
  if (!fs.existsSync(file)) return;
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  const oggi = new Date().toISOString().slice(0, 10);
  const primo = r.modelli.reduce((a, m) => (m.primaVista < a ? m.primaVista : a), oggi);
  for (const m of r.modelli) m._primoGiorno = primo; // il primo giorno del radar tutti sono «visti per la prima volta»: niente «New»
  const lista = [...r.modelli].sort((a, b) => (b.gguf ? 1 : 0) - (a.gguf ? 1 : 0) || b.ugi - a.ugi); // prima quelli che si possono avviare
  const pronti = lista.filter((m) => m.gguf);
  const nuoviPronti = (r.nuovi || []).filter((n) => n.gguf);
  // i tasti contano tutte le schede della griglia: valutati e nuovi
  const inGriglia = [...pronti, ...nuoviPronti];
  const perScheda = Object.fromEntries(SCHEDE.map((s) => [s, inGriglia.filter((m) => schedaMinima(m) <= s).length]));
  // 10/12/2026 (Marco): anche «solo quelli che richiedono questa scheda», cioè che non entrano nella scheda più piccola
  const soloScheda = Object.fromEntries(SCHEDE.map((s) => [s, inGriglia.filter((m) => scheda(m) === s).length]));
  const controllato = r.controllato ? fmtData(r.controllato) : 'tonight';
  const cambi = (r.cambi || []).filter((c) => c.cosa === 'nuovo' && c.data !== primo && giorni(c.data, oggi) <= 30);
  const top = (fn, n = 5, filtro = () => true) => [...pronti].filter(filtro).sort(fn).slice(0, n);
  const migliore12 = top((a, b) => b.ugi - a.ugi, 1, (m) => memoria(m) <= 12)[0];
  const migliore24 = top((a, b) => b.ugi - a.ugi, 1, (m) => memoria(m) <= 24)[0];

  const domande = [
    ['What is an uncensored AI model?', 'A language model that answers questions a normal chatbot refuses. Most are open models changed after training: “abliterated” and “heretic” models have the refusal direction removed from their weights, other models are fine-tuned on new data. They run on your own computer, so nothing you write leaves it.'],
    ['What is the best uncensored model for my GPU?', `Pick your graphics card memory in the filter above. ${migliore12 ? `Today the best that fits a 12 GB card is ${migliore12.id.split('/')[1]}` : ''}${migliore24 ? `${migliore12 ? ', and for 24 GB it is ' : 'For 24 GB it is '}${migliore24.id.split('/')[1]}` : ''}, ranked by UGI score.`],
    ['Is it legal to use an uncensored model?', 'Downloading and running open models is legal in most countries, but the license of each model still applies, and so do the laws where you live. The model has no filter: you are responsible for what you ask and what you do with the answer.'],
    ['What do Q4_K_M and the memory number mean?', `Q4_K_M is a way to shrink the model to about 4.8 bits per weight with little loss of quality. The file size is the real size on Hugging Face. The memory is our estimate: file size plus ${MARGINE_GB} GB for an 8K context. A longer context needs more.`],
    ['How do I run one?', 'Install Ollama, copy the command on the card and paste it into a terminal. Ollama downloads the GGUF file from Hugging Face and starts a chat. See our Ollama tutorial if it is your first time.'],
  ];

  pagina({
    file: 'uncensored-models.html', attiva: '/uncensored-models.html', dati, blog, script: 'uncensored.js',
    titolo: `Best Uncensored AI Models: ${lista.length} Free Local LLMs Ranked, Updated Nightly · ${NOME_PIENO}`,
    descr: `${lista.length} free uncensored LLMs (abliterated, heretic and fine-tuned) ranked by UGI score. Pick your GPU memory and copy the Ollama command. Real GGUF file sizes, checked every night.`,
    jsonld: [
      { '@type': 'ItemList', name: 'Best uncensored AI models', itemListElement: pronti.slice(0, 30).map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.id, url: m.link })) },
      { '@type': 'FAQPage', mainEntity: domande.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
    corpo: `<div style="display:grid;gap:.4rem">
<h1>Free uncensored AI models${nuovo('2026-12-10')}</h1>
<p class="lead">Open models that answer what normal chatbots refuse, to run on your own computer. Ranked by the UGI leaderboard, with the real file size and a command to start each one. Updated every night.</p>
</div>
<div class="tiles">
<div class="tile"><span class="small muted">Uncensored models</span><b>${lista.length}</b><span class="small muted">answer at least ${r.sogliaW} of 10 hard requests</span></div>
<div class="tile"><span class="small muted">Ready to run</span><b>${pronti.length}</b><span class="small muted">with a public GGUF file and an Ollama command</span></div>
<div class="tile"><span class="small muted">Fit a 12 GB card</span><b>${perScheda[12]}</b><span class="small muted">${perScheda[8]} fit 8 GB · ${perScheda[24]} fit 24 GB</span></div>
<div class="tile"><span class="small muted">Last check</span><b>${esc(controllato)}</b><span class="small muted">${r.nuovi?.length || 0} new on Hugging Face, not scored yet</span></div>
</div>
${barraSezioni([['models', 'Pick by GPU'], ['tops', 'Top lists'], ['new', 'New, not scored yet'], ['faq', 'FAQ'], ['how', 'How we check']])}
<div class="panel" id="models"><h2>Pick a model for your graphics card</h2>
<div class="row radar-filtri"><span class="small muted">GPU memory:</span><span class="tabs" role="group" aria-label="Filter by GPU memory">${[['', `Any (${lista.length + nuoviPronti.length})`], ...SCHEDE.map((s) => [String(s), `${s} GB (<span class="unc-n">${perScheda[s]}</span>)`, ` data-tutti="${perScheda[s]}" data-solo="${soloScheda[s]}"`])].map(([k, n, d], i) => `<button type="button" aria-pressed="${i === 0}" data-scheda="${k}"${d || ''}>${n}</button>`).join('')}</span></div>
<div class="row radar-filtri"><span class="small muted">Show:</span><span class="tabs" role="group" aria-label="Which models to show for the chosen card"><button type="button" aria-pressed="true" data-modo="">All that fit</button><button type="button" aria-pressed="false" data-modo="solo">Only models that need this card</button></span></div>
<div class="row radar-filtri"><span class="small muted">Kind:</span><span class="tabs" role="group" aria-label="Filter by kind"><button type="button" aria-pressed="true" data-ragiona="">All</button><button type="button" aria-pressed="false" data-ragiona="1">Reasoning</button><button type="button" aria-pressed="false" data-ragiona="0">Fast, no reasoning</button></span>
<input type="search" class="radar-cerca" placeholder="Search a model, e.g. gemma, qwen, heretic" aria-label="Search a model"></div>
<p class="small muted" id="radar-conta" aria-live="polite">${lista.length + nuoviPronti.length} models shown</p>
<div class="agenti">${lista.map((m, i) => (m.gguf ? carta(m, i, oggi) : '')).join('\n')}
${nuoviPronti.map(cartaNuova).join('\n')}
${lista.map((m, i) => (m.gguf ? '' : carta(m, i, oggi))).join('\n')}</div>
<p class="small muted">“Fits a 12 GB card” means the model fits a card with 12 GB of memory with an 8K context, by our estimate. Ordered by UGI score, best first.</p>
</div>
<div class="panel" id="tops"><h2>Top lists</h2>
<div class="faq-griglia">
${breve('Most uncensored', top((a, b) => b.w10 - a.w10 || b.ugi - a.ugi), (m) => `${uno(m.w10)}/10`)}
${breve('Smartest', top((a, b) => b.natint - a.natint), (m) => `Smarts ${uno(m.natint)}`)}
${breve('Smallest download', top((a, b) => a.gguf.gb - b.gguf.gb, 5, (m) => m.ugi >= 30), (m) => `${uno(m.gguf.gb)} GB`)}
${breve('Best on a 8 GB card', top((a, b) => b.ugi - a.ugi, 5, (m) => memoria(m) <= 8), (m) => `UGI ${uno(m.ugi)}`)}
</div></div>
<div class="panel" id="new"><h2>New on Hugging Face, not scored yet</h2>
<p class="small muted">Abliterated, heretic and uncensored models with a GGUF file, published in the last 30 days and not yet on the UGI leaderboard. Not scored yet: try them at your own risk. The ones with a file also have a card in the list above, marked «Not scored yet».</p>
${r.nuovi?.length ? `<ul class="radar-cambi">${r.nuovi.map((n) => `<li>${n.gguf ? `<a href="#${esc(idNuovo(n))}">${esc(n.repo)}</a>` : `<a href="https://huggingface.co/${esc(n.repo)}" rel="noopener nofollow" target="_blank">${esc(n.repo)}</a>`} <span class="small muted">${fmtData(n.creato)} · ${fmtNum(n.scaricamenti)} downloads${n.base ? ` · based on ${esc(n.base)}` : ''}</span></li>`).join('')}</ul>` : '<p>Nothing new this month.</p>'}
${cambi.length ? `<h3>Added to the ranking in the last 30 days</h3><ul class="radar-cambi">${cambi.slice(0, 40).map((c) => `<li><span class="small muted">${fmtData(c.data)}</span> <a href="#${esc(c.id.replace('/', '--'))}">${esc(c.id)}</a></li>`).join('')}</ul>` : ''}
</div>
<div class="panel" id="faq"><h2>Questions</h2>
<div class="faq-griglia">${domande.map(([q, a]) => `<div class="faq-voce"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('')}</div>
<p class="small">New to local AI? Start with <a href="/home.html">Run at home</a>, check your card on <a href="/gpus.html">GPUs</a>, or read the <a href="/tutorials.html">tutorials</a>.</p></div>
<div class="panel" id="how"><h2>How we check</h2>
<ul>
<li><b>Scores.</b> UGI, “Answers” (W/10) and “Smarts” (NatInt) come from the <a href="${esc(r.fonte.url)}" rel="noopener" target="_blank">UGI Leaderboard</a> by DontPlanToEnd (${esc(r.fonte.licenza)} license), which tests ${r.fonte.righe} models with private questions. Thanks to its author. We keep the models that answer at least ${r.sogliaW} hard requests out of 10.</li>
<li><b>Files.</b> Every night we look on Hugging Face for a public GGUF file of each model and read its real size. We prefer Q4_K_M; if there is none we show the closest one and say which.</li>
<li><b>Memory.</b> File size plus ${MARGINE_GB} GB for an 8K context. It is an estimate: your real use depends on context length and settings.</li>
<li><b>New models.</b> We also list new abliterated, heretic and uncensored models with at least 200 downloads that UGI has not scored yet.</li>
<li><b>No filter, your choice.</b> These models will answer almost anything. Follow each license and the law where you live.</li>
</ul></div>`,
  });
}
