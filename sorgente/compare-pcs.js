// Pagina /compare-pcs: due PC a confronto, modello per modello, con le stesse formule del simulatore (calc.mjs).
// 16/12/2026, Marco: «le prime tre» funzioni viste su canirun.ai; questa è il confronto fra due dispositivi.
// Vince un PC se il modello gira solo lì, o se scrive oltre il 10% più veloce; entro il 10% è pari.
import { simula, daScheda } from './calc.mjs';
import { t, num } from './run-at-home-testi.mjs';
import { SOLO_PESI, VOTI, voto, elencoModelli, leggiGpu, trovaScheda, SOFTWARE, sembraIntegrata } from './simulatore-comune.mjs';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtVel = (v) => (v >= 10 ? num(v) : num(v, 1));
const MARGINE = 1.1; // sotto il 10% di differenza: pari
const MAX_RIGHE = 60;
let dati = null;

const bandaRam = () => dati.schede.ram.find((r) => r.id === 'ddr5')?.banda || 96;
function pc(x) {
  const s = dati.schede.schede.find((k) => k.id === $(`${x}-scheda`).value);
  const h = daScheda(s, { n: +$(`${x}-n`).value, ram: +$(`${x}-ram`).value, bandaRam: bandaRam(), bpp: +$('quant').value, ctx: +$('cp-ctx').value });
  return { s, h, nome: h.n > 1 ? `${h.n} × ${s.nome}` : s.nome };
}
// i menu «quante» e «RAM» non servono sulle macchine a memoria unificata (Mac, Ryzen AI Max, DGX Spark)
function aggiornaCampi() {
  for (const x of ['a', 'b']) {
    const s = dati.schede.schede.find((k) => k.id === $(`${x}-scheda`).value);
    $(`${x}-n`).disabled = !!s?.unificata;
    $(`${x}-ram`).disabled = !!s?.unificata;
  }
}

const rango = (v) => VOTI.indexOf(v); // 0 = S (meglio) … 5 = F
function vincitore(ra, rb, soloPesi) {
  if (ra.dove === 'no' && rb.dove === 'no') return null;
  if (ra.dove === 'no') return 'b';
  if (rb.dove === 'no') return 'a';
  if (soloPesi || ra.vel == null || rb.vel == null) return ra.dove === rb.dove ? 'pari' : ra.dove === 'gpu' ? 'a' : 'b';
  if (ra.vel > rb.vel * MARGINE) return 'a';
  if (rb.vel > ra.vel * MARGINE) return 'b';
  return 'pari';
}
function cella(r, soloPesi) {
  const v = voto(r, soloPesi);
  const lettera = `<span class="voto voto-${v.toLowerCase()}" title="${esc(t('votoTip', { v, spiega: t((soloPesi ? 'votoImg' : 'voto') + v, { n: 8, n3: 24 }) }))}">${v}</span>`;
  if (r.dove === 'no') return `${lettera} <span class="tag bad">${t('chipNo')}</span>`;
  if (soloPesi || r.vel == null) return `${lettera} <span class="tag ${r.dove === 'gpu' ? 'chip-gpu' : 'chip-ram'}">${t(r.dove === 'gpu' ? 'chipGpu' : 'chipRam')}</span>`;
  return `${lettera} <span class="n">${fmtVel(r.vel)} tok/s</span>${r.dove === 'ram' ? ` <span class="small muted">+RAM</span>` : ''}`;
}

function calcola() {
  if (!dati) return;
  const categoria = $('cp-cat').value;
  const soloPesi = SOLO_PESI.has(categoria);
  const A = pc('a'), B = pc('b');
  // stessa configurazione due volte: niente da confrontare
  const firma = (x) => `${x.s.id}|${x.h.n}|${x.h.ram}`;
  if (firma(A) === firma(B)) {
    $('cp-riepilogo').innerHTML = `<div class="panel"><p>${t('cpUguali')}</p></div>`;
    $('cp-tabella').innerHTML = '';
    return;
  }
  const { lista } = elencoModelli(dati, categoria);
  const righe = [];
  const conta = { a: 0, b: 0, pari: 0 };
  for (const m of lista) {
    const ra = simula(m.hf, A.h, soloPesi), rb = simula(m.hf, B.h, soloPesi);
    const w = vincitore(ra, rb, soloPesi);
    if (!w) continue;
    conta[w]++;
    righe.push({ m, ra, rb, w, meglio: Math.min(rango(voto(ra, soloPesi)), rango(voto(rb, soloPesi))) });
  }
  if (!righe.length) {
    $('cp-riepilogo').innerHTML = `<div class="panel"><p>${t('cpNessuno')}</p></div>`;
    $('cp-tabella').innerHTML = '';
    return;
  }
  const tot = conta.a + conta.b + conta.pari;
  const pct = (n) => (100 * n) / tot;
  $('cp-riepilogo').innerHTML = `<div class="panel riepilogo" aria-live="polite">
<p class="riep-frase">${t('cpRiep', { a: esc(A.nome), na: conta.a, b: esc(B.nome), nb: conta.b, np: conta.pari })}</p>
<div class="riep-barra" role="img" aria-label="${esc(t('cpRiepAria', { a: A.nome, na: conta.a, b: B.nome, nb: conta.b, np: conta.pari }))}"><span class="r-ok" style="width:${pct(conta.a)}%"></span><span style="width:${pct(conta.pari)}%;background:var(--line)"></span><span class="r-b" style="width:${pct(conta.b)}%;background:var(--indaco,var(--accent))"></span></div>
</div>`;
  // ordine: prima i modelli che girano bene almeno su uno dei due, poi l'ordine del simulatore (Arena, poi gli altri)
  righe.sort((x, y) => x.meglio - y.meglio);
  const mostrate = righe.slice(0, MAX_RIGHE);
  const nomeVince = (w) => (w === 'pari' ? t('cpPari') : t('cpVince', { nome: esc(w === 'a' ? t('cpPc', { x: 'A' }) : t('cpPc', { x: 'B' })) }));
  $('cp-tabella').innerHTML = `<div class="panel"><div class="tw"><table class="cp-esito"><thead><tr><th>${t('thModello')}</th><th>${esc(t('cpPc', { x: 'A' }))}<div class="org">${esc(A.nome)}</div></th><th>${esc(t('cpPc', { x: 'B' }))}<div class="org">${esc(B.nome)}</div></th><th></th></tr></thead><tbody>
${mostrate.map(({ m, ra, rb, w }) => `<tr><td class="m"><b>${esc(m.nome)}</b><div class="org">${esc(m.org || '')}${m.senzaVoti ? ` · ${t('novoti')}` : ''}</div></td>
<td data-etichetta="${esc(`${t('cpPc', { x: 'A' })} · ${A.nome}`)}">${cella(ra, soloPesi)}</td><td data-etichetta="${esc(`${t('cpPc', { x: 'B' })} · ${B.nome}`)}">${cella(rb, soloPesi)}</td>
<td class="${w === 'pari' ? 'muted' : 'cp-vince'}">${nomeVince(w)}</td></tr>`).join('')}
</tbody></table></div></div>`;
  // indirizzo da condividere: ?a=…&b=… (stessa pagina, stesse schede)
  const q = new URLSearchParams({ a: A.s.id, b: B.s.id });
  history.replaceState(null, '', `${location.pathname}?${q}`);
}

$('rileva').addEventListener('click', async () => {
  const esito = $('rileva-esito');
  const nome = await leggiGpu();
  if (!nome) { esito.textContent = t('rNome'); return; }
  if (SOFTWARE.test(nome)) { esito.innerHTML = t('rSoftware'); return; }
  const s = dati && trovaScheda(nome, dati.schede.schede);
  if (s) { $('a-scheda').value = s.id; aggiornaCampi(); calcola(); esito.innerHTML = t('cpTrovata', { nome: `<b>${esc(s.nome)}</b>` }); }
  else esito.innerHTML = t('rNonInLista', { nome: esc(nome), integrata: sembraIntegrata(nome) ? t('rIntegrata') : '' });
});
['a-scheda', 'a-n', 'a-ram', 'b-scheda', 'b-n', 'b-ram', 'cp-cat', 'quant', 'cp-ctx'].forEach((id) => $(id).addEventListener('input', () => { aggiornaCampi(); calcola(); }));

fetch('/data.json').then((r) => r.json()).then((d) => {
  dati = d;
  const p = new URLSearchParams(location.search);
  for (const x of ['a', 'b']) { const id = p.get(x); if (id && d.schede.schede.some((s) => s.id === id)) $(`${x}-scheda`).value = id; }
  aggiornaCampi(); calcola();
}).catch(() => { $('cp-riepilogo').innerHTML = `<div class="panel"><p>${t('errore')}</p></div>`; });
