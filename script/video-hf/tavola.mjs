// Tavola comune degli stampi crema v3 (23/12/2026, Marco: «SI» all'analisi dello Short -Tfa4dU_3qM): punteggio, schema,
// prezzi, duello e barre grandi disegnano una colonna larga 860 px (come l'originale: a destra restano libere le icone di
// YouTube) alta «alto» px. Qui la colonna si mette nei due formati: nello Short in alto a sinistra a grandezza vera, nel
// video lungo al centro, ingrandita o rimpicciolita per stare sopra i sottotitoli. Il titolo è sullo schermo dal primo
// istante: una scena non comincia mai vuota.
import { C, TEMA, scena, s3, esc, misura, formatoDi, OMBRA_CREMA } from './base.mjs';

export const COLONNA = 860;
const TITOLO_ALTO = 118;

// i colori dei protagonisti: nel tema crema quelli della v2, nel classico i più vicini
export const tinte = () => {
  const crema = TEMA.nome === 'crema';
  return {
    noi: { pieno: C.accento, chiaro: C.verdeChiaro || C.pannello, testo: crema ? '#4A29C4' : C.crema },
    rivale: { pieno: C.blu || C.accentoScuro, chiaro: C.bluChiaro || C.pannello, testo: crema ? '#2F56AE' : C.crema },
    terzo: { pieno: C.rivale || C.crema2, chiaro: C.rivaleChiaro || C.pannello, testo: crema ? '#9A5420' : C.crema },
    scheda: crema ? '#FFFFFF' : C.pannello,
    spento: crema ? '#DAD4EE' : C.scuro,
    scuro: '#2A2833',
  };
};
export const ombra = () => (TEMA.nome === 'crema' ? `box-shadow: ${OMBRA_CREMA};` : '');
export const grassetto = () => (TEMA.nome === 'crema' ? 'font-family: "Inter", sans-serif; font-weight: 800;' : 'font-weight: 600;');
export const nero = () => (TEMA.nome === 'crema' ? 'font-family: "Inter", sans-serif; font-weight: 900;' : 'font-weight: 700;');
export const FATTORE = 0.62; // larghezza media prudente di un carattere Inter 800/900 minuscolo, in em

// un testo di «dati»: controlla che ci sia, che sia un testo e che stia nel limite
export function campo(p, nome, v, max, obbligatorio = true) {
  if (v == null || (typeof v === 'string' && !v.trim())) { if (obbligatorio) p.push(`${nome}: manca`); return ''; }
  if (typeof v !== 'string') { p.push(`${nome}: deve essere un testo`); return ''; }
  const s = v.trim();
  if (/[\r\n\t]/.test(s)) p.push(`${nome}: niente a capo`);
  if (s.length > max) p.push(`${nome}: ${s.length} caratteri, massimo ${max}`);
  return s;
}
export const pulito = (v) => (typeof v === 'string' ? v.trim() : '');

export function tavola({ id, px, durata, etichetta, numero, formato, titolo = '', alto, css, corpo, anima }) {
  const vert = formato === 'verticale';
  const { W, margine: M } = formatoDi(formato);
  const H = alto + (titolo ? TITOLO_ALTO : 0);
  // crema v4: la colonna riempie la larghezza (960 px) e finisce sopra i sottotitoli, che stanno a y 1300-1390
  const v4 = TEMA.nome === 'crema';
  const su = vert ? 176 : 150, giu = vert ? (v4 ? 1262 : 1180) : 846;
  const largo = vert && v4 ? W - 120 : W - 2 * M;
  const k = Math.min((giu - su) / H, largo / COLONNA, vert ? 1.12 : 1.35);
  const libero = giu - su - H * k;
  const x = vert && !v4 ? M : Math.round((W - COLONNA * k) / 2);
  const y = Math.round(su + libero * (vert && !v4 ? 0.38 : 0.5));
  const T = titolo.toUpperCase();
  const fT = misura(T, { larghezza: COLONNA, max: 62, min: 30, fattore: 0.72 });
  const base = `
    #${px}tavola { position: absolute; left: ${x}px; top: ${y}px; width: ${COLONNA}px; height: ${H}px; transform-origin: 0 0; transform: scale(${k.toFixed(4)}); }
    #${px}tav-titolo { position: absolute; left: 0; right: 0; top: 0; text-align: center; ${nero()} font-size: ${fT}px; line-height: 74px; letter-spacing: -0.02em; white-space: nowrap; color: ${C.crema}; }
    #${px}tav-corpo { position: absolute; left: 0; right: 0; top: ${titolo ? TITOLO_ALTO : 0}px; height: ${alto}px; }`;
  return scena({
    id, px, durata, etichetta, numero, formato: vert ? 'verticale' : 'orizzontale',
    css: base + css,
    corpo: `<div id="${px}tavola">${titolo ? `<div id="${px}tav-titolo">${esc(T)}</div>` : ''}<div id="${px}tav-corpo">${corpo}</div></div>`,
    anima: `${titolo ? `tl.fromTo(q("#${px}tav-titolo"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, ${s3(0.05)});` : ''}
      ${anima}`,
  });
}
