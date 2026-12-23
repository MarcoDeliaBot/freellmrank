// Stampo «schema» (23/12/2026, crema v3): come funziona una cosa, con 2-4 riquadri uno sotto l'altro, frecce che si
// disegnano e punti che viaggiano lungo le frecce fino alla fine della scena. I punti sono movimenti contati (niente repeat).
import { C, TEMA, s3, esc, misura, attacchi } from '../base.mjs';
import { tavola, tinte, ombra, campo, pulito, nero, grassetto, COLONNA, FATTORE } from '../tavola.mjs';

const NODO = 156, SALTO = 104;
const nodi = (d) => (Array.isArray(d?.nodi) ? d.nodi : []);

export default {
  nome: 'schema',
  descrizione: 'how something works, as 2-4 boxes joined by arrows with moving dots (input, model, tool, result); ONLY when ARTICLE describes the steps or parts and their order',
  schema: '{ "titolo": "How it works, max 26", "nodi": [{ "nome": "Your voice, max 22", "nota": "audio and video, max 38, optional" }] (2-4, in order) }',
  valida(dati) {
    const p = [];
    if (!dati || typeof dati !== 'object') return ['dati mancanti'];
    campo(p, 'titolo', dati.titolo, 26);
    if (nodi(dati).length < 2 || nodi(dati).length > 4) p.push(`nodi: da 2 a 4 (ricevuti ${nodi(dati).length})`);
    nodi(dati).forEach((n, i) => { campo(p, `nodi[${i}].nome`, n?.nome, 22); campo(p, `nodi[${i}].nota`, n?.nota, 38, false); });
    return p;
  },
  parole: (dati) => attacchi(dati, nodi(dati).map((n, i) => [`n${i + 1}`, pulito(n?.nome)])),
  html({ id, px, dati, durata, t, etichetta, numero, formato }) {
    const K = tinte(), N = nodi(dati), n = N.length;
    const alto = n * NODO + (n - 1) * SALTO;
    const tempi = [];
    N.forEach((_, i) => {
      const v = t(`n${i + 1}`, durata * (0.05 + (0.7 * i) / n));
      // il primo riquadro c'è subito; gli altri quando la voce li nomina, in ordine
      tempi.push(i === 0 ? 0.2 : Math.min(durata - 1.7 - 0.45 * (n - 1 - i), Math.max(tempi[i - 1] + 0.45, v)));
    });
    const stile = (i) => (i === n - 1 && n > 2 ? { fondo: K.scuro, bordo: K.scuro, testo: '#FFFFFF', nota: '#C9CDCF' }
      : i === 0 ? { fondo: K.terzo.chiaro, bordo: K.terzo.pieno, testo: K.terzo.testo, nota: C.crema2 }
        : { fondo: K.scheda, bordo: K.noi.pieno, testo: K.noi.testo, nota: C.crema2 });
    const css = `
    .${px}nodo { position: absolute; left: 0; width: ${COLONNA}px; height: ${NODO}px; box-sizing: border-box; border: 3px solid; border-radius: 30px; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0; ${ombra()} }
    .${px}nome { ${nero()} line-height: 1.12; letter-spacing: -0.02em; white-space: nowrap; }
    .${px}nota { ${TEMA.nome === 'crema' ? 'font-family: "Inter", sans-serif; font-weight: 700;' : ''} line-height: 1.25; white-space: nowrap; }
    .${px}linea { position: absolute; left: ${COLONNA / 2 - 3}px; width: 6px; height: ${SALTO - 22}px; border-radius: 3px; transform-origin: center top; transform: scaleY(0); }
    .${px}punta { position: absolute; left: ${COLONNA / 2 - 17}px; width: 34px; height: 24px; opacity: 0; }
    .${px}punto { position: absolute; left: ${COLONNA / 2 - 14}px; width: 28px; height: 28px; border-radius: 50%; opacity: 0; }`;
    const corpo = N.map((nodo, i) => {
      const S = stile(i), y = i * (NODO + SALTO), nome = pulito(nodo.nome), nota = pulito(nodo.nota);
      const fN = misura(nome, { larghezza: COLONNA - 80, max: 60, min: 34, fattore: FATTORE });
      const fO = misura(nota || 'x', { larghezza: COLONNA - 80, max: 36, min: 30, fattore: 0.56 });
      const freccia = i ? `<div class="${px}linea" id="${px}l${i}" style="top:${y - SALTO + 6}px;background:${stile(i - 1).bordo}"></div>
        <svg class="${px}punta" id="${px}u${i}" style="top:${y - 26}px" viewBox="0 0 34 24"><path d="M0 0 L34 0 L17 24 Z" fill="${stile(i - 1).bordo}"/></svg>
        <div class="${px}punto" id="${px}d${i}" style="top:${y - SALTO}px;background:${stile(i - 1).bordo}"></div>` : '';
      return `${freccia}<div class="${px}nodo" id="${px}n${i}" style="top:${y}px;background:${S.fondo};border-color:${S.bordo}"><span class="${px}nome" style="font-size:${fN}px;color:${S.testo}">${esc(nome)}</span>${nota ? `<span class="${px}nota" style="font-size:${fO}px;color:${S.nota}">${esc(nota)}</span>` : ''}</div>`;
    }).join('');
    const righe = [];
    tempi.forEach((a, i) => {
      if (i) {
        righe.push(`tl.fromTo(q("#${px}l${i}"), { scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: "power2.out" }, ${s3(a - 0.25)});`,
          `tl.fromTo(q("#${px}u${i}"), { opacity: 0 }, { opacity: 1, duration: 0.15, ease: "power1.out" }, ${s3(a)});`);
        // il punto viaggia sulla freccia, un giro ogni 1,3 s, fino a poco prima della fine
        for (let g = a + 0.4; g < durata - 1.1; g += 1.3) {
          righe.push(`tl.fromTo(q("#${px}d${i}"), { y: 0, opacity: 1 }, { y: ${SALTO - 34}, opacity: 1, duration: 0.8, ease: "power1.inOut", immediateRender: false }, ${s3(g)});`,
            `tl.to(q("#${px}d${i}"), { opacity: 0, duration: 0.12, ease: "none" }, ${s3(g + 0.82)});`);
        }
      }
      righe.push(`tl.fromTo(q("#${px}n${i}"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${s3(a)});`);
    });
    return tavola({ id, px, durata, etichetta, numero, formato, titolo: pulito(dati.titolo), alto, css, corpo, anima: righe.join('\n      ') });
  },
};
