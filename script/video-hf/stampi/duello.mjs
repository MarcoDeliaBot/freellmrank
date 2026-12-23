// Stampo «duello» (23/12/2026, crema v3): chi c'era prima (blu) e chi risponde (verde), uniti da una linea del tempo che si
// riempie, con la distanza in una pillola nera («48 hours later»). Il primo riquadro è sullo schermo da subito.
import { C, s3, esc, misura, attacchi } from '../base.mjs';
import { tavola, tinte, ombra, campo, pulito, nero, grassetto, COLONNA } from '../tavola.mjs';

const CARTA = 240, SALTO = 230;

export default {
  nome: 'duello',
  descrizione: 'one product answering or replacing another, on a timeline (rival first, then the new one); ONLY when ARTICLE names both and says how they relate',
  schema: '{ "prima": { "nome": "Gemini Live, max 20", "sopra": "Google · 16 December, max 30" }, "dopo": { "nome": "GPT-Live, max 20", "sopra": "OpenAI · 18 December, max 30" }, "distanza": "48 hours later, max 22, optional" }',
  valida(dati) {
    const p = [];
    if (!dati || typeof dati !== 'object') return ['dati mancanti'];
    for (const k of ['prima', 'dopo']) { campo(p, `${k}.nome`, dati[k]?.nome, 20); campo(p, `${k}.sopra`, dati[k]?.sopra, 30, false); }
    campo(p, 'distanza', dati.distanza, 22, false);
    if (!p.length && pulito(dati.prima.nome).toLowerCase() === pulito(dati.dopo.nome).toLowerCase()) p.push('prima e dopo hanno lo stesso nome');
    return p;
  },
  parole: (dati) => attacchi(dati, [['prima', dati?.prima?.nome], ['distanza', dati?.distanza], ['dopo', dati?.dopo?.nome]]),
  html({ id, px, dati, durata, t, etichetta, numero, formato }) {
    const K = tinte(), dist = pulito(dati.distanza);
    const alto = 2 * CARTA + SALTO + 40;
    const d = Math.min(durata - 2.4, Math.max(0.6, t('distanza', durata * 0.35)));
    const b = Math.min(durata - 1.6, Math.max(d + 0.6, t('dopo', durata * 0.55)));
    const carta = (k, cls, y, tinta) => {
      const nome = pulito(dati[k].nome), sopra = pulito(dati[k].sopra);
      return `<div class="${px}carta" id="${px}${cls}" style="top:${y}px;background:${tinta.chiaro};border-color:${tinta.pieno}">
        ${sopra ? `<span class="${px}sopra" style="background:${tinta.pieno}">${esc(sopra)}</span>` : ''}
        <span class="${px}nome" style="color:${tinta.testo};font-size:${misura(nome, { larghezza: COLONNA - 90, max: 104, min: 48, fattore: 0.64 })}px">${esc(nome)}</span></div>`;
    };
    const css = `
    .${px}carta { position: absolute; left: 0; width: ${COLONNA}px; height: ${CARTA}px; box-sizing: border-box; border: 3px solid; border-radius: 36px; display: flex; align-items: center; justify-content: center; opacity: 0; ${ombra()} }
    .${px}sopra { position: absolute; left: 44px; top: -28px; ${grassetto()} font-size: 32px; line-height: 40px; padding: 8px 26px; border-radius: 28px; color: #ffffff; white-space: nowrap; }
    .${px}nome { ${nero()} letter-spacing: -0.03em; line-height: 1; white-space: nowrap; }
    #${px}binario, #${px}filo { position: absolute; left: ${COLONNA / 2 - 4}px; top: ${40 + CARTA}px; width: 8px; height: ${SALTO}px; background: ${K.spento}; }
    #${px}filo { background: linear-gradient(to bottom, ${K.rivale.pieno}, ${K.noi.pieno}); transform-origin: center top; transform: scaleY(0); }
    #${px}dist { position: absolute; left: 0; right: 0; top: ${40 + CARTA + SALTO / 2 - 44}px; text-align: center; opacity: 0; }
    #${px}dist span { display: inline-block; ${nero()} font-size: 40px; line-height: 48px; padding: 16px 38px; border-radius: 44px; background: #171717; color: #ffffff; text-transform: uppercase; }`;
    const corpo = `<div id="${px}binario"></div><div id="${px}filo"></div>${carta('prima', 'a', 40, K.rivale)}${carta('dopo', 'b', 40 + CARTA + SALTO, K.noi)}${dist ? `<div id="${px}dist"><span>${esc(dist)}</span></div>` : ''}`;
    const anima = `
      tl.fromTo(q("#${px}a"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, 0.05);
      tl.fromTo(q("#${px}filo"), { scaleY: 0 }, { scaleY: 1, duration: ${s3(Math.max(0.5, b - d))}, ease: "power1.inOut" }, ${s3(d)});
      ${dist ? `tl.fromTo(q("#${px}dist"), { opacity: 0, y: -30 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, ${s3(d)});` : ''}
      tl.fromTo(q("#${px}b"), { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }, ${s3(b)});`;
    return tavola({ id, px, durata, etichetta, numero, formato, alto, css, corpo, anima });
  },
};
