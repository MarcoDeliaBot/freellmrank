// Stampo «prezzi» (23/12/2026, crema v3): un prezzo grande per riga, l'unità piccola, la riga meno importante in grigio
// («spento») e una nota onesta sotto (cosa non è compreso). Al massimo 4 righe.
import { C, s3, esc, misura, attacchi } from '../base.mjs';
import { tavola, tinte, ombra, campo, pulito, nero, grassetto, COLONNA, FATTORE } from '../tavola.mjs';

const RIGA = 156, GAP = 26;
const righeDi = (d) => (Array.isArray(d?.righe) ? d.righe : []);

export default {
  nome: 'prezzi',
  descrizione: 'price list: 1-4 rows with a big price each (API prices, plans, free tier next to paid); ONLY prices written in ARTICLE',
  schema: '{ "titolo": "What it costs, max 26", "righe": [{ "nome": "Input, max 18", "prezzo": "$0.05 or Free, max 9", "unita": "/ 1M tokens, max 14, optional", "spento": false }] (1-4), "nota": "what is not included or who it is for, max 60, optional" }',
  valida(dati) {
    const p = [];
    if (!dati || typeof dati !== 'object') return ['dati mancanti'];
    campo(p, 'titolo', dati.titolo, 26);
    campo(p, 'nota', dati.nota, 60, false);
    const r = righeDi(dati);
    if (r.length < 1 || r.length > 4) p.push(`righe: da 1 a 4 (ricevute ${r.length})`);
    r.forEach((x, i) => {
      campo(p, `righe[${i}].nome`, x?.nome, 18);
      const z = campo(p, `righe[${i}].prezzo`, x?.prezzo, 9);
      campo(p, `righe[${i}].unita`, x?.unita, 14, false);
      if (z && !/\d|^free$/i.test(z)) p.push(`righe[${i}].prezzo: serve una cifra o «Free»`);
    });
    return p;
  },
  parole: (dati) => attacchi(dati, [...righeDi(dati).map((x, i) => [`r${i + 1}`, pulito(x?.nome)]), ['nota', dati.nota]]),
  html({ id, px, dati, durata, t, etichetta, numero, formato }) {
    const K = tinte(), R = righeDi(dati), n = R.length, nota = pulito(dati.nota);
    const yN = n * RIGA + (n - 1) * GAP + 34;
    const alto = yN - 34 + (nota ? 34 + 112 : 0);
    const tempi = [];
    R.forEach((_, i) => tempi.push(Math.min(durata - 1.5 - 0.3 * (n - 1 - i), Math.max(i ? tempi[i - 1] + 0.3 : 0.25, i ? t(`r${i + 1}`, durata * (0.1 + (0.6 * i) / n)) : Math.min(0.6, t('r1', 0.3))))));
    const tN = Math.min(durata - 0.7, Math.max(tempi.at(-1) + 0.5, t('nota', durata * 0.75)));
    const css = `
    .${px}riga { position: absolute; left: 0; width: ${COLONNA}px; height: ${RIGA}px; box-sizing: border-box; padding: 0 44px; border: 3px solid ${C.accento}; border-radius: 30px; display: flex; align-items: center; background: ${K.scheda}; opacity: 0; ${ombra()} }
    .${px}nome { ${grassetto()} flex: 1; color: ${C.crema}; white-space: nowrap; }
    .${px}prezzo { ${nero()} font-size: 92px; letter-spacing: -0.03em; color: ${C.accento}; white-space: nowrap; }
    .${px}unita { ${grassetto()} font-size: 30px; color: ${C.crema2}; margin-left: 20px; white-space: nowrap; }
    .${px}spento { border-color: ${K.spento}; } .${px}spento .${px}prezzo { color: ${C.crema2}; }
    #${px}nota { position: absolute; left: 0; right: 0; top: ${yN}px; text-align: center; ${grassetto()} font-size: 40px; line-height: 54px; color: ${C.crema}; opacity: 0; }`;
    const corpo = R.map((x, i) => {
      const nome = pulito(x.nome), unita = pulito(x.unita);
      const resto = COLONNA - 96 - pulito(x.prezzo).length * 58 - (unita ? unita.length * 18 + 20 : 0) - 24;
      return `<div class="${px}riga${x.spento === true ? ` ${px}spento` : ''}" id="${px}r${i}" style="top:${i * (RIGA + GAP)}px"><span class="${px}nome" style="font-size:${misura(nome, { larghezza: Math.max(120, resto), max: 54, min: 28, fattore: FATTORE })}px">${esc(nome)}</span><span class="${px}prezzo">${esc(pulito(x.prezzo))}</span>${unita ? `<span class="${px}unita">${esc(unita)}</span>` : ''}</div>`;
    }).join('') + (nota ? `<div id="${px}nota">${esc(nota)}</div>` : '');
    const anima = tempi.map((a, i) => `tl.fromTo(q("#${px}r${i}"), { opacity: 0, x: 40, y: 20 }, { opacity: 1, x: 0, y: 0, duration: 0.35, ease: "power3.out" }, ${s3(a)});`).join('\n      ')
      + (nota ? `\n      tl.fromTo(q("#${px}nota"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }, ${s3(tN)});` : '');
    return tavola({ id, px, durata, etichetta, numero, formato, titolo: pulito(dati.titolo), alto, css, corpo, anima });
  },
};
