// Stampo «punteggio» (23/12/2026, crema v3): «40 su 50» come numero grande e pallini che si accendono uno dopo l'altro;
// quelli mancati restano grigi e si vedono (onestà). Fino a 10 pallini su una riga, oltre in righe da 10.
// fatti e totale sono TESTI, non numeri: così piano.mjs li controlla sulla notizia come ogni altra cifra.
import { C, s3, esc, misura, attacchi } from '../base.mjs';
import { tavola, tinte, campo, pulito, nero, grassetto, COLONNA, FATTORE } from '../tavola.mjs';

const INTERO = /^\d{1,2}$/;
const griglia = (n) => {
  const colonne = Math.min(10, n), gap = n <= 10 ? 26 : 22;
  const lato = Math.min(n <= 10 ? 104 : 64, Math.floor((COLONNA - (colonne - 1) * gap) / colonne));
  const righe = Math.ceil(n / colonne);
  return { colonne, gap, lato, righe, largo: colonne * lato + (colonne - 1) * gap, alto: righe * lato + (righe - 1) * gap };
};

export default {
  nome: 'punteggio',
  descrizione: 'a score out of a total, as dots that light up (e.g. best in 4 of 5 benchmarks, 40 of 50 tasks done); ONLY when ARTICLE states both numbers',
  schema: '{ "titolo": "Benchmark tasks, max 26", "fatti": "40 (digits, as text)", "totale": "50 (digits, as text, 2-50)", "conclusione": "tasks completed, max 34", "fonte": "NVIDIA reports, max 34, optional" }',
  valida(dati) {
    const p = [];
    if (!dati || typeof dati !== 'object') return ['dati mancanti'];
    campo(p, 'titolo', dati.titolo, 26);
    campo(p, 'conclusione', dati.conclusione, 34);
    campo(p, 'fonte', dati.fonte, 34, false);
    const f = campo(p, 'fatti', dati.fatti, 2), t = campo(p, 'totale', dati.totale, 2);
    if (f && !INTERO.test(f)) p.push('fatti: solo cifre');
    if (t && !INTERO.test(t)) p.push('totale: solo cifre');
    if (INTERO.test(f) && INTERO.test(t)) {
      if (Number(t) < 2 || Number(t) > 50) p.push(`totale: da 2 a 50 (ricevuto ${t})`);
      if (Number(f) > Number(t)) p.push(`fatti (${f}) più grande di totale (${t})`);
    }
    return p;
  },
  parole: (dati) => attacchi(dati, [['fatti', dati.fatti], ['conclusione', dati.conclusione], ['fonte', dati.fonte]]),
  html({ id, px, dati, durata, t, etichetta, numero, formato }) {
    const K = tinte();
    const f = Number(dati.fatti), n = Number(dati.totale), G = griglia(n);
    const conc = pulito(dati.conclusione), fonte = pulito(dati.fonte);
    const yG = 250, yC = yG + G.alto + 50, alto = yC + 80 + (fonte ? 84 : 0);
    const a = Math.min(Math.max(0.35, t('fatti', durata * 0.25)), Math.max(0.35, durata - 2));
    const passo = Math.min(0.14, 1.3 / Math.max(1, f));
    const c = Math.min(Math.max(a + 0.5, t('conclusione', a + f * passo + 0.2)), durata - 1.5);
    const s = Math.min(Math.max(c + 0.4, t('fonte', c + 0.6)), durata - 1.1);
    const x0 = Math.round((COLONNA - G.largo) / 2);
    const posti = Array.from({ length: n }, (_, i) => [x0 + (i % G.colonne) * (G.lato + G.gap), yG + Math.floor(i / G.colonne) * (G.lato + G.gap)]);
    const css = `
    #${px}voto { position: absolute; left: 0; right: 0; top: 10px; text-align: center; ${nero()} font-size: 190px; line-height: 200px; letter-spacing: -0.04em; color: ${C.accento}; }
    #${px}voto span { color: ${C.crema2}; font-size: 0.55em; }
    .${px}vuoto, .${px}pieno { position: absolute; width: ${G.lato}px; height: ${G.lato}px; border-radius: 50%; }
    .${px}vuoto { background: ${K.spento}; }
    .${px}pieno { background: ${C.accento}; opacity: 0; }
    .${px}pieno svg { position: absolute; left: 20%; top: 20%; width: 60%; height: 60%; }
    #${px}conc { position: absolute; left: 0; right: 0; top: ${yC}px; text-align: center; ${grassetto()} font-size: ${misura(conc, { larghezza: COLONNA, max: 58, min: 34, fattore: FATTORE })}px; line-height: 72px; color: ${K.noi.testo}; white-space: nowrap; opacity: 0; }
    #${px}fonte { position: absolute; left: 0; right: 0; top: ${yC + 88}px; text-align: center; opacity: 0; }
    #${px}fonte span { display: inline-block; ${grassetto()} font-size: 32px; line-height: 40px; padding: 10px 28px; border-radius: 30px; background: ${C.scuro}; color: ${C.crema}; }`;
    const corpo = `<div id="${px}voto">${f}<span> / ${n}</span></div>
      ${posti.map(([x, y]) => `<div class="${px}vuoto" style="left:${x}px;top:${y}px"></div>`).join('')}
      ${posti.slice(0, f).map(([x, y], i) => `<div class="${px}pieno" id="${px}p${i}" style="left:${x}px;top:${y}px"><svg viewBox="0 0 24 24" fill="none"><path d="M4 12.5 L9.5 18 L20 6.5" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`).join('')}
      <div id="${px}conc">${esc(conc)}</div>${fonte ? `<div id="${px}fonte"><span>${esc(fonte)}</span></div>` : ''}`;
    const anima = `
      tl.fromTo(q("#${px}voto"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${s3(a)});
      ${posti.slice(0, f).map((_, i) => `tl.fromTo(q("#${px}p${i}"), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, ${s3(a + 0.15 + i * passo)});`).join('\n      ')}
      tl.fromTo(q("#${px}conc"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${s3(c)});
      ${fonte ? `tl.fromTo(q("#${px}fonte"), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out" }, ${s3(s)});` : ''}`;
    return tavola({ id, px, durata, etichetta, numero, formato, titolo: pulito(dati.titolo), alto, css, corpo, anima });
  },
};
