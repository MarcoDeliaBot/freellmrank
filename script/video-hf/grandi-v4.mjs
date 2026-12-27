// Crema v4 (27/12/2026, Marco: «usa questo stile ovunque»): gli stampi più usati negli Short, ridisegnati a grandezza piena.
// Perché: nello Short uscito il 27/12 alle 19 i testi riempivano un terzo dello schermo. Regola: la cosa importante occupa
// quasi tutta la larghezza (960 px su 1080), una sola idea per scena, il resto si attenua. Prova approvata da Marco:
// C:\Users\Marco\prove\crema-v4-rifatto\. I dati, i controlli (valida) e le parole della voce restano quelli degli stampi:
// qui cambia solo il disegno. monta.mjs usa questi disegni quando il tema è crema e il formato è verticale.
// Nella scena sono pronte le curve SP (molla morbida) e SM (frena dolcemente), da base.mjs.
import { C, scena, s3, esc, LOGO, OMBRA_CREMA } from './base.mjs';

const X = 60, L = 960, SU = 176, GIU = 1262; // colonna larga e zona del contenuto: sotto ci sono i sottotitoli e Bit
const txt = (v) => (v == null ? '' : String(v).trim());

// larghezza di un testo in Inter 800-900, in em (tabella prudente: il testo non deve mai uscire)
const em = (s) => [...s].reduce((n, c) => n + (/[ilj.,:;|'!’]/.test(c) ? 0.33 : /[frt()\-–]/.test(c) ? 0.44 : /[mwMW@%]/.test(c) ? 0.96 : c === ' ' ? 0.27 : /[A-Z0-9$€+=<>&]/.test(c) ? 0.72 : /[a-z]/.test(c) ? 0.62 : 0.8), 0) * 0.94;
export function righe(testo, px, larghezza) {
  const out = []; let r = '';
  for (const w of txt(testo).split(/\s+/)) { const p = r ? `${r} ${w}` : w; if (r && em(p) * px > larghezza) { out.push(r); r = w; } else r = p; }
  if (r) out.push(r);
  return out;
}
const sta = (rr, px, larghezza) => rr.every((r) => em(r) * px <= larghezza);
// il carattere più grande che entra: max → min, con al massimo «quante» righe
export function adatta(testo, { max, min, larghezza, quante = 1 }) {
  for (let px = max; px > min; px -= 2) { const rr = righe(testo, px, larghezza); if (rr.length <= quante && sta(rr, px, larghezza)) return { px, rr }; }
  return { px: min, rr: righe(testo, min, larghezza) };
}
// apici semplici: questi stili finiscono anche dentro style="…"
// il carattere più grande con cui un testo riempie un riquadro (larghezza x altezza); mono: caratteri a larghezza fissa
export function riempi(testo, { larghezza, altezza, max, min, riga = 1.16, mono = false }) {
  for (let px = max; px > min; px -= 2) {
    const n = mono ? String(testo).split('\n').reduce((k, r) => k + Math.max(1, Math.ceil(r.length / Math.floor(larghezza / (px * 0.61)))), 0) : righe(testo, px, larghezza).length;
    const parola = mono ? 0 : Math.max(...txt(testo).split(/\s+/).map((w) => em(w) * px));
    if (n * px * riga <= altezza && parola <= larghezza) return px;
  }
  return min;
}
// links and commands: lines end after "/" or a space, never inside a name, at the largest size that fits
export function spezza(testo, { larghezza, altezza, max, min, riga = 1.32 }) {
  let ultimo = null;
  for (let px = max; px >= min; px -= 2) {
    const n = Math.floor(larghezza / (px * 0.61)), out = [];
    let intero = true;
    for (const r of String(testo).split('\n')) {
      let ora = '';
      for (const p of r.match(/[^/ ]*[/ ]+|[^/ ]+/g) || ['']) {
        if (p.trimEnd().length > n) intero = false;
        if (ora && (ora + p.trimEnd()).length > n) { out.push(ora.trimEnd()); ora = ''; }
        ora += p;
      }
      out.push(ora.trimEnd());
    }
    ultimo = { px, testo: out.join('\n') };
    if (intero && out.length * px * riga <= altezza) return ultimo;
  }
  return { px: riempi(testo, { larghezza, altezza, max, min, riga, mono: true }), testo: String(testo) };
}
const N9 = "font-family:'Inter',sans-serif;font-weight:900;letter-spacing:-0.035em;", N8 = "font-family:'Inter',sans-serif;font-weight:800;letter-spacing:-0.02em;";
const SCHEDA = `background:#FFFFFF;border:3px solid #E0D9FC;border-radius:50px;box-shadow:${OMBRA_CREMA};`;
const entra = (sel, t, y = 110) => `tl.fromTo(q("${sel}"),{y:${y},autoAlpha:0,filter:"blur(8px)"},{y:0,autoAlpha:1,filter:"blur(0px)",duration:0.85,ease:SM},${s3(t)});`;
const SPUNTA = (px, c = '#FFFFFF') => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none"><path d="M5 12.500l4.700 4.700L19 7.500" stroke="${c}" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CROCE = (px, c = '#FFFFFF') => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11" stroke="${c}" stroke-width="3.400" stroke-linecap="round"/></svg>`;
const CURSORE = (id) => `<svg id="${id}" style="position:absolute;width:110px;height:130px;opacity:0;filter:drop-shadow(0 8px 10px rgba(0,0,0,.28))" viewBox="0 0 44 52"><path d="M5 3l0 38 9.500-8.500 6.500 15 7-3-6.500-14.500 13-1z" fill="#111111" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/></svg>`;
const testata = (px, testo, max = 104) => { const a = adatta(testo, { max, min: 54, larghezza: L, quante: 2 }); return { alto: a.rr.length * a.px * 1.04, html: `<div id="${px}tit" style="position:absolute;left:${X}px;width:${L}px;top:TOPpx;text-align:center;${N9}font-size:${a.px}px;line-height:1.04;color:${C.crema}">${a.rr.map(esc).join('<br>')}</div>`, anima: `tl.fromTo(q("#${px}tit"),{y:34,opacity:0.2},{y:0,opacity:1,duration:0.7,ease:SM},0);` }; };
const vesti = (a, css, corpo, anima, extra = {}) => scena({ id: a.id, px: a.px, durata: a.durata, etichetta: a.etichetta, numero: a.numero, css, corpo, anima, formato: 'verticale', ...extra });

function titolo(a) {
  const { px, dati, t, durata } = a, W = txt(dati.testo).split(/\s+/), E = txt(dati.evidenza).split(/\s+/).filter(Boolean);
  const nn = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  let i = E.length ? W.findIndex((_, k) => E.every((e, j) => W[k + j] != null && nn(W[k + j]) === nn(e))) : -1;
  let n = E.length;
  if (i < 0) { i = W.reduce((b, w, k) => (w.length > W[b].length ? k : b), 0); n = 1; } // senza evidenza: la parola più lunga
  const pre = W.slice(0, i).join(' '), ev = W.slice(i, i + n).join(' '), post = W.slice(i + n).join(' ');
  const sopra = txt(dati.sopra), alto0 = SU + (sopra ? 104 : 0), H = GIU - alto0;
  let g = null;
  for (let f = 236; f >= 72; f -= 2) {
    const p = pre ? righe(pre, f, L) : [], e = righe(ev, f, L - 110), o = post ? righe(post, f, L) : [];
    const h = (p.length + o.length) * f * 1.02 + e.length * f * 1.08 + 64 + (p.length ? 26 : 0) + (o.length ? 26 : 0);
    g = { f, p, e, o, h };
    if (h <= H && sta(p, f, L) && sta(e, f, L - 110) && sta(o, f, L)) break;
  }
  const y = Math.round(alto0 + (H - g.h) / 2);
  const riga = (r, k, cl) => `<div class="${px}r" id="${px}${cl}${k}">${esc(r)}</div>`;
  const css = `
    #${px}bl{position:absolute;left:${X}px;width:${L}px;top:${y}px;text-align:center;${N9}font-size:${g.f}px;line-height:1.02;color:${C.crema};perspective:1600px}
    .${px}r{white-space:nowrap}
    #${px}pil{display:inline-block;margin:${g.p.length ? 26 : 0}px 0 ${g.o.length ? 26 : 0}px;padding:30px 54px 36px;border-radius:${Math.min(84, Math.round(g.f * 0.36))}px;background:${C.accento};color:#FFFFFF;line-height:1.04;white-space:nowrap;box-shadow:0 34px 70px rgba(${C.aloneRgb},.38)}
    #${px}so{position:absolute;left:0;width:1080px;top:${SU}px;text-align:center}
    #${px}so span{display:inline-block;${N8}font-size:36px;letter-spacing:.01em;line-height:1;color:${C.crema2};background:#FFFFFF;border:3px solid #E0D9FC;border-radius:40px;padding:18px 34px 20px}`;
  const corpo = `${sopra ? `<div id="${px}so"><span>${esc(sopra)}</span></div>` : ''}<div id="${px}bl">${g.p.map((r, k) => riga(r, k, 'p')).join('')}<div id="${px}pil">${g.e.map(esc).join('<br>')}</div>${g.o.map((r, k) => riga(r, k, 'o')).join('')}</div>`;
  const tE = Math.min(Math.max(1.1, t('evidenza', 1.4)), durata - 1.4), np = g.p.length;
  const anima = `
    ${g.p.map((_, k) => `tl.fromTo(q("#${px}p${k}"),{y:46,opacity:${a.prima ? 0.35 : 0}},{y:0,opacity:1,duration:0.75,ease:SM},${s3(k * 0.1)});`).join('')}
    tl.fromTo(q("#${px}pil"),{scale:0.86,opacity:${a.prima ? 0.5 : 0}},{scale:1,opacity:1,duration:0.8,ease:SP},${s3(np * 0.1)});
    ${g.o.map((_, k) => `tl.fromTo(q("#${px}o${k}"),{y:46,opacity:0},{y:0,opacity:1,duration:0.75,ease:SM},${s3((np + 1 + k) * 0.1)});`).join('')}
    tl.to(q("#${px}pil"),{scale:1.045,duration:0.3,ease:"sine.out"},${s3(tE)});tl.to(q("#${px}pil"),{scale:1,duration:0.6,ease:SP},${s3(tE + 0.3)});`;
  return vesti(a, css, corpo, anima);
}

// schede una sotto l'altra: usata da «punti» e «lista»
function schede(a, titoloTesto, voci) {
  const { px, durata } = a, T = testata(px, titoloTesto), n = voci.length, gap = 26, spazio = GIU - SU - T.alto - 48 - gap * (n - 1);
  const segno = n > 4 ? 78 : 104, dentro = L - 44 * 2 - segno - 34;
  let f = 80, R;
  for (; f >= 34; f -= 2) { R = voci.map((v) => righe(v.testo, f, dentro)); if (R.every((r) => sta(r, f, dentro)) && R.reduce((s, r) => s + Math.max(segno, r.length * f * 1.1) + 60, 0) <= spazio) break; }
  const alti = R.map((r) => Math.max(segno, r.length * f * 1.1) + 60), avanzo = Math.max(0, spazio - alti.reduce((x, y) => x + y, 0)), piu = Math.min(76, avanzo / n);
  const H = T.alto + 48 + alti.reduce((x, y) => x + y + piu, 0) + gap * (n - 1), y0 = Math.round(SU + (GIU - SU - H) / 2);
  let y = y0 + T.alto + 48;
  const css = `.${px}k{position:absolute;left:${X}px;width:${L}px;${SCHEDA}display:flex;align-items:center;gap:34px;padding:0 44px;opacity:0}
    .${px}n{flex:none;width:${segno}px;height:${segno}px;border-radius:${Math.round(segno * 0.3)}px;background:${C.accento};color:#FFFFFF;display:flex;align-items:center;justify-content:center;${N9}font-size:${Math.round(segno * 0.58)}px;line-height:1}
    .${px}x{${N8}font-weight:800;font-size:${f}px;line-height:1.1;color:${C.crema};white-space:nowrap}`;
  const corpo = T.html.replace('TOP', y0) + voci.map((v, i) => { const h = alti[i] + piu, r = `<div class="${px}k" id="${px}k${i}" style="top:${Math.round(y)}px;height:${Math.round(h)}px"><div class="${px}n">${v.segno}</div><div class="${px}x">${R[i].map(esc).join('<br>')}</div></div>`; y += h + gap; return r; }).join('');
  const anima = T.anima + voci.map((v, i) => {
    const dopo = voci[i + 1]?.t;
    return entra(`#${px}k${i}`, v.t) + `tl.to(q("#${px}k${i}"),{borderColor:"${C.accento}",duration:0.35,ease:"sine.out"},${s3(v.t + 0.25)});`
      + (dopo ? `tl.to(q("#${px}k${i}"),{borderColor:"#E0D9FC",duration:0.5,ease:"sine.inOut"},${s3(Math.max(v.t + 0.65, dopo))});` : '');
  }).join('');
  return vesti(a, css, corpo, anima);
}
const ordinati = (tt, durata) => { let p = 0; return tt.map((x, i) => (p = Math.min(durata - 0.9, Math.max(i ? p + 0.18 : 0.1, x)))); };

function punti(a) {
  const { dati, t, durata } = a, P = dati.punti.map(txt), tt = ordinati(P.map((_, i) => t(`p${i + 1}`, 0.5 + (i * durata * 0.7) / P.length)), durata);
  return schede(a, txt(dati.titolo), P.map((testo, i) => ({ testo, segno: String(i + 1), t: tt[i] })));
}
function lista(a) {
  const { dati, t, durata } = a, v = [];
  (dati.blocchi || []).forEach((b, i) => v.push([`${txt(b.nome)}${txt(b.tipo) ? ` · ${txt(b.tipo)}` : ''}`, `blocco${i + 1}`]));
  (dati.righe || []).forEach((r, i) => v.push([txt(r), `riga${i + 1}`]));
  const alt = (dati.alternative || []).map((x) => txt(x.testo)); if (alt.length) v.push([alt.join(' or '), 'alternativa1']);
  const voci = v.slice(0, 7), tt = ordinati(voci.map(([, k], i) => t(k, 0.4 + (i * durata * 0.75) / voci.length)), durata);
  return schede(a, txt(dati.titoloLista), voci.map(([testo], i) => ({ testo, segno: SPUNTA(n6(voci.length)), t: tt[i] })));
}
const n6 = (n) => (n > 4 ? 52 : 70);

// il numero che corre: testo già giusto all'inizio per i controlli, poi da 0 al valore
const corri = (sel, valore, t0, d = 1.1) => { const s = String(valore).replace(/,/g, ''), dec = (s.split('.')[1] || '').length, virg = /,/.test(String(valore)); return `(function(){var o={v:0},e=q("${sel}"),f=function(){var x=o.v.toFixed(${dec});e.textContent=${virg ? 'x.replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")' : 'x'};};tl.fromTo(o,{v:0},{v:${Number(s)},duration:${d},ease:"power2.out",onUpdate:f},${s3(t0)});})();`; };

function numeri(a) {
  const { px, dati, t, durata } = a, V = dati.voci, n = V.length, T = testata(px, txt(dati.titolo), 96), gap = 34;
  const h = Math.min(470, Math.floor((GIU - SU - T.alto - 50 - gap * (n - 1)) / n)), H = T.alto + 50 + n * h + gap * (n - 1), y0 = Math.round(SU + (GIU - SU - H) / 2);
  const tt = ordinati(V.map((_, i) => t(`v${i + 1}`, 0.6 + (i * durata * 0.7) / n)), durata);
  const val = V.map((v) => Number(txt(v.valore).replace(/,/g, ''))), un = V.map((v) => txt(v.unita)), stessa = un.every((u) => u === un[0]), max = Math.max(...val);
  const css = `.${px}k{position:absolute;left:${X}px;width:${L}px;height:${h}px;${SCHEDA}opacity:0;overflow:hidden}
    .${px}e{position:absolute;left:52px;right:52px;top:${Math.round(h * 0.1)}px;${N8}color:${C.crema2};white-space:nowrap}
    .${px}v{position:absolute;left:48px;top:${Math.round(h * 0.26)}px;${N9}color:${C.accento};line-height:1;white-space:nowrap}
    .${px}u{color:${C.crema};margin-left:.12em;font-size:.5em}
    .${px}b{position:absolute;left:52px;right:52px;bottom:${Math.round(h * 0.1)}px;height:34px;border-radius:17px;background:${C.scuro}}
    .${px}b i{position:absolute;left:0;top:0;height:34px;border-radius:17px;background:${C.accento};transform-origin:left center}`;
  let anima = T.anima;
  const corpo = T.html.replace('TOP', y0) + V.map((v, i) => {
    const pct = un[i] === '%' && val[i] <= 100, barra = v.grafico !== 'nessuno' && (pct || stessa) && max > 0, w = pct ? val[i] : (val[i] / max) * 100;
    const fe = Math.min(54, Math.floor((L - 110) / em(txt(v.etichetta)))), fv = Math.min(Math.round(h * (barra ? 0.5 : 0.58)), Math.floor((L - 110) / (em(txt(v.valore)) + em(un[i]) * 0.55 + 0.2)));
    anima += entra(`#${px}k${i}`, Math.max(0.1, tt[i] - 0.15)) + corri(`#${px}v${i}`, txt(v.valore), tt[i]) + (barra ? `tl.fromTo(q("#${px}b${i}"),{scaleX:0},{scaleX:1,duration:1.1,ease:SM},${s3(tt[i])});` : '');
    return `<div class="${px}k" id="${px}k${i}" style="top:${y0 + T.alto + 50 + i * (h + gap)}px"><div class="${px}e" style="font-size:${fe}px">${esc(txt(v.etichetta))}</div><div class="${px}v" style="font-size:${fv}px"><span id="${px}v${i}">${esc(txt(v.valore))}</span><span class="${px}u">${esc(un[i])}</span></div>${barra ? `<div class="${px}b"><i id="${px}b${i}" style="width:${w.toFixed(1)}%"></i></div>` : ''}</div>`;
  }).join('');
  return vesti(a, css, corpo, anima);
}

function numero(a) {
  const { px, dati, t, durata } = a, v = txt(dati.valore), u = txt(dati.unita), et = txt(dati.etichetta), de = txt(dati.dettaglio), fo = txt(dati.fonte), ti = txt(dati.timbro);
  const fv = Math.min(400, Math.floor((L - 130) / (em(v) + em(u) * 0.62 + 0.1))), E = adatta(et, { max: 128, min: 60, larghezza: L, quante: 2 }), D = de ? adatta(de, { max: 74, min: 42, larghezza: L }) : null;
  const hp = Math.round(Math.max(330, fv * 1.12 + 90)), H = (fo ? 116 : 0) + hp + 50 + E.rr.length * E.px * 1.05 + (D ? D.px + 40 : 0) + (ti ? 130 : 0), y = Math.round(SU + (GIU - SU - H) / 2);
  const css = `#${px}bl{position:absolute;left:${X}px;width:${L}px;top:${y}px;text-align:center}
    #${px}fo span,#${px}ti span{display:inline-block;${N8}font-size:42px;line-height:1;padding:20px 38px 22px;border-radius:44px;white-space:nowrap}
    #${px}fo{height:116px}#${px}fo span{background:#FFFFFF;border:3px solid #E0D9FC;color:${C.crema2}}#${px}ti{margin-top:44px}#${px}ti span{background:${C.giallo};color:${C.crema}}
    #${px}pi{height:${hp}px;border-radius:84px;background:${C.accento};color:#FFFFFF;display:flex;align-items:center;justify-content:center;${N9}font-size:${fv}px;line-height:1;white-space:nowrap;box-shadow:0 40px 80px rgba(${C.aloneRgb},.4)}
    #${px}pi b{font-size:.58em;font-weight:900;margin-left:.08em}
    #${px}et{margin-top:50px;${N9}font-size:${E.px}px;line-height:1.05;color:${C.crema}}${D ? `#${px}de{margin-top:26px;${N8}font-size:${D.px}px;line-height:1.1;color:${C.crema2}}` : ''}`;
  const corpo = `<div id="${px}bl">${fo ? `<div id="${px}fo"><span>${esc(fo)}</span></div>` : ''}<div id="${px}pi"><span id="${px}va">${esc(v)}</span>${u ? `<b>${esc(u)}</b>` : ''}</div><div id="${px}et">${E.rr.map(esc).join('<br>')}</div>${D ? `<div id="${px}de">${D.rr.map(esc).join('<br>')}</div>` : ''}${ti ? `<div id="${px}ti"><span>${esc(ti)}</span></div>` : ''}</div>`;
  const m = (k, r) => Math.min(durata - 1, Math.max(0.2, t(k, r)));
  const anima = `tl.fromTo(q("#${px}pi"),{scale:0.86,opacity:0.3},{scale:1,opacity:1,duration:0.8,ease:SP},0);${corri(`#${px}va`, v, 0.15, 1.3)}${entra(`#${px}et`, Math.min(0.5, m('etichetta', 0.5)), 50)}${D ? entra(`#${px}de`, m('dettaglio', 1.4), 40) : ''}${fo ? entra(`#${px}fo`, Math.min(0.9, m('fonte', 0.9)), -30) : ''}${ti ? `tl.fromTo(q("#${px}ti"),{scale:0.7,autoAlpha:0},{scale:1,autoAlpha:1,duration:0.7,ease:SP},${s3(m('timbro', 2))});` : ''}`;
  return vesti(a, css, corpo, anima);
}

function confronto(a) {
  const { px, dati, t, durata } = a, S = dati.sinistra, D = dati.destra, chiuso = D.chiuso === true, vv = [S.voci.map(txt), D.voci.map(txt)], co = txt(dati.conclusione), ev = txt(dati.evidenza);
  const dentro = L - 100 - 76; let f = 68, cf, cr = [], H;
  for (; f >= 36; f -= 2) {
    cf = Math.min(62, f + 6); cr = co ? righe(co, cf, L) : [];
    H = vv.reduce((s, v) => s + 60 + f * 1.45 * 1.1 + 22 + v.length * f * 1.32 + 40, 0) + 40 + (co ? cr.length * cf * 1.12 + 40 : 0);
    if (H <= GIU - SU && [...vv[0], ...vv[1]].every((x) => em(x) * f <= dentro) && sta(cr, cf, L)) break;
  }
  const ft = Math.min(f * 1.45, ...[S, D].map((l) => (L - 100) / em(txt(l.titolo)))), al = vv.map((v) => Math.round(60 + f * 1.45 * 1.1 + 22 + v.length * f * 1.32 + 40)), y0 = Math.round(SU + (GIU - SU - H) / 2);
  const col = [C.accento, chiuso ? '#2A2833' : C.rivale], ys = [y0, y0 + al[0] + 40];
  const css = `.${px}c{position:absolute;left:${X}px;width:${L}px;${SCHEDA}padding:36px 50px 0}.${px}t{${N9}font-size:${ft}px;line-height:1.1;margin-bottom:18px;white-space:nowrap}
    .${px}v{display:flex;align-items:center;gap:24px;${N8}font-size:${f}px;line-height:1.32;color:${C.crema};white-space:nowrap}.${px}s{flex:none;width:${f * 0.86}px;height:${f * 0.86}px;border-radius:50%;display:flex;align-items:center;justify-content:center}
    #${px}co{position:absolute;left:${X}px;width:${L}px;top:${ys[1] + al[1] + 40}px;text-align:center;${N9}font-size:${cf}px;line-height:1.12;color:${C.crema}}#${px}co b{color:${C.accento};font-weight:900}`;
  const card = (k) => `<div class="${px}c" id="${px}c${k}" style="top:${ys[k]}px;height:${al[k]}px;border-color:${col[k]}"><div class="${px}t" style="color:${col[k]}">${esc(txt((k ? D : S).titolo))}</div>${vv[k].map((x, i) => `<div class="${px}v" id="${px}v${k}${i}"><span class="${px}s" style="background:${k && chiuso ? '#EF3B5B' : col[k]}">${k && chiuso ? CROCE(f * 0.6) : SPUNTA(f * 0.6)}</span>${esc(x)}</div>`).join('')}</div>`;
  let ch = esc(co); if (ev) { const p = co.toLowerCase().indexOf(ev.toLowerCase()); if (p >= 0) ch = `${esc(co.slice(0, p))}<b>${esc(co.slice(p, p + ev.length))}</b>${esc(co.slice(p + ev.length))}`; }
  const t0 = vv[0].map((_, i) => t(`sx${i}`, 0.5 + i * 0.4)), t1 = vv[1].map((_, i) => t(`dx${i}`, durata * 0.45 + i * 0.4));
  const T1 = Math.max(0.5, Math.min(t('dx', durata * 0.4), ...t1)), o0 = ordinati(t0, durata), o1 = ordinati([T1 + 0.2, ...t1.slice(1)], durata);
  const anima = `tl.fromTo(q("#${px}c0"),{x:-70,opacity:0.3},{x:0,opacity:1,duration:0.8,ease:SM},0);${entra(`#${px}c1`, T1, 130)}`
    + [o0, o1].map((o, k) => o.map((x, i) => `tl.fromTo(q("#${px}v${k}${i}"),{x:-36,opacity:0},{x:0,opacity:1,duration:0.6,ease:SM},${s3(x)});`).join('')).join('') + (co ? entra(`#${px}co`, Math.min(durata - 1.2, Math.max(T1 + 0.8, t('conclusione', durata * 0.75))), 40) : '');
  return vesti(a, css, `${card(0)}${card(1)}${co ? `<div id="${px}co">${ch}</div>` : ''}`, anima);
}

// quando il cursore preme SUBSCRIBE (serve anche ai suoni)
export const tocco = (durata) => Math.min(1.9, durata - 1.5);
function chiusura(a) {
  const { px, dati = {}, durata } = a, canale = dati.invito === 'canale', T = tocco(durata), y = canale ? 420 : 360;
  const css = `#${px}ca{position:absolute;left:${X}px;width:${L}px;top:176px;text-align:center;${N9}font-size:100px;line-height:1.02;color:${C.crema}}#${px}ca b{color:${C.accento};font-weight:900}
    #${px}sc{position:absolute;left:${X}px;width:${L}px;top:${y + 100}px;height:560px;${SCHEDA}}
    #${px}lo{position:absolute;left:430px;top:${y}px;width:220px;height:220px;border-radius:64px;background:#FFFFFF;box-shadow:0 20px 50px rgba(${C.aloneRgb},.35);padding:26px}#${px}lo svg{width:100%;height:100%;display:block}
    #${px}no{position:absolute;left:0;width:1080px;top:${y + 250}px;text-align:center;${N9}font-size:128px;line-height:1.1;letter-spacing:-0.04em;color:${C.crema};white-space:nowrap}
    #${px}bt{position:absolute;left:170px;width:740px;top:${y + 430}px;height:178px;border-radius:60px;background:${C.accento};color:#FFFFFF;display:flex;align-items:center;justify-content:center;${N9}font-size:92px;line-height:1}
    #${px}in{position:absolute;left:0;width:1080px;top:${y + 706}px;text-align:center;${N8}font-size:58px;line-height:1.1;color:${C.crema2}}#${px}b2{display:none}`;
  const corpo = `${canale ? `<div id="${px}ca">Full story<br><b>on our channel</b></div>` : ''}<div id="${px}sc"></div><div id="${px}lo">${LOGO}</div><div id="${px}no">FreeLLMArena</div><div id="${px}bt"><span id="${px}b1">Subscribe</span><span id="${px}b2">Subscribed ✓</span></div><div id="${px}in">freellmarena.com</div>${CURSORE(`${px}cu`)}`;
  const anima = `${canale ? `tl.fromTo(q("#${px}ca"),{y:40,opacity:0.3},{y:0,opacity:1,duration:0.8,ease:SM},0);` : ''}
    tl.fromTo(q("#${px}lo"),{scale:0.7,opacity:0},{scale:1,opacity:1,duration:0.8,ease:SP},0.08);${entra(`#${px}in`, 0.5, 40)}
    tl.set(q("#${px}cu"),{x:960,y:1380},0);tl.to(q("#${px}cu"),{opacity:1,duration:0.25},${s3(T - 0.95)});tl.to(q("#${px}cu"),{x:590,duration:0.85,ease:"power2.inOut"},${s3(T - 0.9)});tl.to(q("#${px}cu"),{y:${y + 520},duration:0.85,ease:"sine.inOut"},${s3(T - 0.9)});
    tl.to(q("#${px}bt"),{scale:0.955,duration:0.14,ease:"sine.out"},${s3(T)});tl.to(q("#${px}bt"),{scale:1,duration:0.55,ease:SP},${s3(T + 0.14)});tl.to(q("#${px}bt"),{backgroundColor:"#1FA463",duration:0.3},${s3(T + 0.05)});
    tl.set(q("#${px}b1"),{display:"none"},${s3(T + 0.1)});tl.set(q("#${px}b2"),{display:"inline"},${s3(T + 0.1)});tl.to(q("#${px}cu"),{x:720,y:"+=110",opacity:0,duration:0.9,ease:"sine.inOut"},${s3(T + 0.45)});`;
  return vesti(a, css, corpo, anima, { ultima: true });
}

export const GRANDI = { titolo, punti, lista, numeri, numero, confronto, chiusura };
