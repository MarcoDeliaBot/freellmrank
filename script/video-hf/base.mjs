// Parti comuni degli stampi dei video (deciso da Marco il 24/10/2026: i video delle notizie nello stile della prova DeepInfer,
// fatti ogni giorno da n8n sui computer di GitHub, senza Claude). Uno stampo è una scena HyperFrames già disegnata e animata,
// con i buchi (testi, numeri, tempi) riempiti dal piano del video (script/video-hf/piano.mjs).
// Caratteri dal preset «editorial-forest»; dal 4/11/2026 colori chiari di Claude al posto del verde del sito (#4ccb8b).
import fs from 'node:fs';

// Colori chiari di Claude (Marco, 4/11/2026: prova «Sì, prepara la prova», poi «Sì, passali» per tutti i video a stampi),
// gli stessi dello Short Top 10 (d-022), col logo del sito come in quello Short (d-023). I nomi restano quelli del verde
// per non toccare gli stampi: «crema» è il testo principale (ora scuro), «fondo» il fondo (ora chiaro), «accentoScuro»
// l'arancio tenue delle tacche. marchio: il verde del logo e di «Arena»; aloneRgb/aloneScuroRgb: gli accenti in r,g,b
// per gli aloni; pillola e futura: i sottotitoli.
export const C = {
  fondo: '#faf9f5', pannello: '#e8e6dc', scuro: '#d9d6cb',
  accento: '#d97757', accentoScuro: '#e39e86',
  crema: '#141413', crema2: '#6b6b69', inchiostro: '#141413',
  marchio: '#0d7a47', aloneRgb: '217,119,87', aloneScuroRgb: '227,158,134',
  pillola: '#ffffff', futura: '#b0aea5',
};
// Tema «crema» degli Short (13/12/2026, Marco: «Sì, adotta lo stile crema negli Short» dopo l'analisi dello Short
// N2gGOdaR3E4 e la prova in C:\analisi-video\stile-N2gGOdaR3E4\). Colori misurati sui pixel di quello Short: fondo
// #F6F6EF piatto, testo #171717, verde #05917E per il protagonista, arancio #DF7D54 per il rivale, giallo #F6CE58 per
// bollini e numeri chiave, schede bianche con un'ombra morbida. Caratteri: Inter 800/900 al posto del serif.
// Vale solo per il formato verticale; usaTema() lo accende per un processo (monta.mjs lo chiama prima delle scene).
// 20/12/2026, crema v2 «documento con le prove» (Marco: lo Short azhlrhqlZfw è «1000 volte meglio»; misure in
// C:\Users\Marco\prove\rev-short-azhl\, ricetta nella skill stile-crema-short): fondo più caldo #F6F1EA, verde #0A906B,
// arancio #D68246, blu #537BB6 per il secondo rivale, binari #E5E3D7. Niente sottotitoli, nome del canale in alto a sinistra,
// ogni scena entra ed esce in dissolvenza (0,3 s). Il giallo resta per i bollini.
// 27/12/2026, crema v4 (Marco: «usa questo stile ovunque», dopo la prova di rifacimento dello Short ogeNvyL6VzU in
// C:\Users\Marco\prove\crema-v4-rifatto\): fondo crema chiarissimo con alone viola, un solo viola acceso per la cosa
// importante, schede bianche grandi, movimenti lenti e morbidi «come Apple», flash fra le scene, un suono per movimento,
// sottotitoli di 1-3 parole. Vale per tutti i video, Short e lunghi. «verdeChiaro» resta come nome: ora è il viola tenue.
export const CREMA = {
  fondo: '#FAF9F5', pannello: '#FFFFFF', scuro: '#E7E2F8',
  accento: '#6C43F5', accentoScuro: '#B7A4FA',
  crema: '#121214', crema2: '#66637C', inchiostro: '#121214',
  marchio: '#6C43F5', aloneRgb: '108,67,245', aloneScuroRgb: '183,164,250',
  pillola: '#3B3A3D', futura: '#FFFFFF',
  rivale: '#D9782F', giallo: '#F2C766', rosso: '#EF3B5B', blu: '#4A78D8',
  verdeChiaro: '#ECE6FF', rivaleChiaro: '#FCEBDD', bluChiaro: '#E3EBFB', nomeCanale: '#8A86A0',
};
export const CANALE = '@FreeLLMArena';
export const OMBRA_CREMA = '0 6px 14px rgba(96,66,200,0.10), 0 26px 60px rgba(96,66,200,0.22)';
// l'alone viola dietro le schede, uguale in tutte le scene
export const ALONE_CREMA = 'radial-gradient(circle at 50% 42%, rgba(140,105,255,0.40) 0%, rgba(165,138,255,0.24) 30%, rgba(200,185,255,0.08) 52%, rgba(200,185,255,0) 66%)';
export const TEMA = { nome: 'classico' };
const CLASSICO = { ...C };
export function usaTema(nome) {
  TEMA.nome = nome === 'crema' ? 'crema' : 'classico';
  for (const k of Object.keys(C)) delete C[k];
  Object.assign(C, TEMA.nome === 'crema' ? CREMA : CLASSICO);
  return TEMA.nome;
}
// tema di un piano: gli Short (verticale) sono crema salvo «tema: "classico"»; i video lunghi restano classici
// 27/12/2026: crema anche nei video lunghi («ovunque»); «tema: "classico"» lo spegne
export const temaDi = (piano) => (piano?.tema === 'classico' ? 'classico' : 'crema');

// il logo del sito (quadrato verde con tre barre), in linea nella barra in alto e nella chiusura
export const LOGO = fs.readFileSync(new URL('../../sorgente/favicon.svg', import.meta.url), 'utf8').trim();
export const W = 1920;
export const H = 1080;
export const FONDO_SOTTOTITOLI = 860; // sotto questa riga ci sono i sottotitoli: niente contenuto
// i due formati (24/10/2026 sera, Marco: «li vorrei tutti così», anche gli Short). Verticale = Short di YouTube: in basso
// YouTube copre lo schermo con titolo, canale e pulsanti, quindi contenuto fra y 150 e 1180, sottotitoli 1220-1420,
// sotto solo il fondo. margine: distanza dai bordi destro e sinistro
export const FORMATI = {
  orizzontale: { W: 1920, H: 1080, fondo: 860, capTop: 900, capH: 180, margine: 96 },
  verticale: { W: 1080, H: 1920, fondo: 1180, capTop: 1220, capH: 200, margine: 72 },
};
export const formatoDi = (nome) => FORMATI[nome] || FORMATI.orizzontale;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// dimensione del carattere perché un testo stia in una larghezza, decisa qui e non nel browser (il video deve uscire
// sempre uguale). fattore: larghezza media di un carattere in em (serif ~0.5, mono 0.6)
export function misura(testo, { larghezza, max, min = 28, fattore = 0.5, righe = 1 }) {
  const n = Math.max(1, String(testo).length);
  const px = Math.floor((larghezza * righe) / (n * fattore));
  return Math.max(min, Math.min(max, px));
}

// la parola della voce che fa comparire un pezzo: quella scelta dal piano (dati.quando[chiave]) o, se manca,
// la parola più lunga del testo del pezzo (le parole corte come «the» si trovano ovunque)
const VUOTE = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'your', 'are', 'its', 'per']);
// «3.13-point» si cerca come «3.13» e poi «point»: la voce dice «3.13 points», e la parola intera non si trovava mai (25/12/2026:
// il numero compariva 3 secondi dopo la voce, a scena quasi finita). Il peso resta quello della parola intera, la cifra va prima
const CIFRA_UNITA = /^(\d[\d.]*%?)[-‐‑]([a-z]{2,})$/i;
const candidate = (testo) => String(testo ?? '').split(/[\s/·,]+/)
  .flatMap((w) => { const m = CIFRA_UNITA.exec(w.replace(/[^\w.%‐‑-]/g, '').replace(/\.$/, '')); return m ? [{ w: m[1], n: w.length }, { w: m[2], n: w.length }] : [{ w: w.replace(/[^\w.%-]/g, '').replace(/\.$/, '') }]; })
  .filter(({ w }) => w.length > 1 && !VUOTE.has(w.toLowerCase())).sort((a, b) => (b.n ?? b.w.length) - (a.n ?? a.w.length)).map(({ w }) => w);
export function attacco(dati, chiave, testo) {
  return dati?.quando?.[chiave] || candidate(testo)[0] || '';
}
// l'elenco per parole(dati): solo i pezzi che ci sono. «altre»: le altre parole del pezzo, che monta.mjs prova
// se la voce non dice la prima (il piano scrive «Largest model…» e la voce dice «The biggest model…»)
export const attacchi = (dati, coppie) => coppie.filter(([, testo]) => testo != null && String(testo).trim())
  .map(([chiave, testo]) => ({ chiave, parola: attacco(dati, chiave, testo), altre: candidate(testo) })).filter((x) => x.parola);

// secondi a 3 decimali, per i tempi scritti nel codice della scena
export const s3 = (x) => Math.round(Math.max(0, x) * 1000) / 1000;

const FONT = `@font-face { font-family: "Source Serif 4"; src: url("assets/fonts/Source_Serif_4.ttf") format("truetype"); font-weight: 200 900; font-style: normal; font-display: block; }
    @font-face { font-family: "JetBrains Mono"; src: url("assets/fonts/JetBrains_Mono.ttf") format("truetype"); font-weight: 100 800; font-style: normal; font-display: block; }
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter_700.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: block; }
    @font-face { font-family: "Caveat"; src: url("assets/fonts/Caveat_700.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: block; }`;
// nel tema crema il nome «Source Serif 4» degli stampi punta a Inter: 200-499 → ExtraBold, 500-900 → Black.
// Così i 19 stampi cambiano carattere senza toccarli uno per uno. size-adjust: Inter è più largo del serif (circa 1,2 volte),
// rimpicciolito così occupa la stessa larghezza e le misure degli stampi (misura(), font-size fissi) restano giuste.
export const FONT_CREMA = `@font-face { font-family: "Source Serif 4"; src: url("assets/fonts/Inter_800.woff2") format("woff2"); font-weight: 200 499; font-style: normal; font-display: block; size-adjust: 84%; }
    @font-face { font-family: "Source Serif 4"; src: url("assets/fonts/Inter_900.woff2") format("woff2"); font-weight: 500 900; font-style: normal; font-display: block; size-adjust: 82%; }
    @font-face { font-family: "JetBrains Mono"; src: url("assets/fonts/JetBrains_Mono.ttf") format("truetype"); font-weight: 100 800; font-style: normal; font-display: block; }
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter_700.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: block; }
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter_800.woff2") format("woff2"); font-weight: 800; font-style: normal; font-display: block; }
    @font-face { font-family: "Inter"; src: url("assets/fonts/Inter_900.woff2") format("woff2"); font-weight: 900; font-style: normal; font-display: block; }
    @font-face { font-family: "Caveat"; src: url("assets/fonts/Caveat_700.woff2") format("woff2"); font-weight: 700; font-style: normal; font-display: block; }`;
// i pannelli bianchi degli stampi diventano schede con l'ombra morbida dello stile crema
const conOmbre = (css) => css.replace(/background(?:-color)?:\s*#ffffff\s*;/gi, (m) => `${m} box-shadow: ${OMBRA_CREMA}; border-color: transparent;`);

// Stampi «carta» (12/11/2026, Marco: «Sì, fai gli stampi» dopo la prova dei movimenti del video EarnixLab iO2sNuzaCxU):
// fondo di cartone con grana, oggetti come adesivi di carta (bordo crema e ombra). Colori propri, fissi: la carta resta carta.
export const CARTA = {
  fondo: `radial-gradient(ellipse 70% 60% at 50% 40%, rgba(255,250,235,0.35), rgba(0,0,0,0) 70%), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.27 0 0 0 0 0.15 0 0 0 0.22 0'/></filter><rect width='240' height='240' filter='url(%23n)'/></svg>"), linear-gradient(160deg, #d6c29b, #c4ad82)`,
  bordo: '#fffaf0', foglio: '#fbf7ee', inchiostro: '#1d1d1f', grigio: '#8a8174', riga: '#d8d0c0', filo: '#6b5a3e',
  rosso: '#d6463c', giallo: '#f2b134', verde: '#2e9e6b', blu: '#3b6fd8', rosa: '#e8475f',
  ombra: 'drop-shadow(0 10px 0 rgba(60,40,10,0.18)) drop-shadow(0 18px 24px rgba(60,40,10,0.22))',
};
// coriandoli deterministici per gli stampi carta: elementi e righe di animazione (nessun Math.random nel video)
export function coriandoli(px, n, seme, { raggio = 300 } = {}) {
  let x = seme >>> 0;
  const r = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const colori = [CARTA.rosa, CARTA.giallo, CARTA.verde, CARTA.blu, CARTA.inchiostro];
  const pezzi = Array.from({ length: n }, (_, i) => {
    const a = r() * Math.PI * 2, d = raggio * (0.5 + r() * 0.9);
    return { i, c: colori[i % 5], x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7 - 60, rot: (r() - 0.5) * 540, w: 10 + r() * 10, h: 5 + r() * 6 };
  });
  const html = pezzi.map((p) => `<i class="${px}cf" id="${px}cf${p.i}" style="background:${p.c};width:${p.w.toFixed(1)}px;height:${p.h.toFixed(1)}px"></i>`).join('');
  const anima = (t) => pezzi.map((p) => `tl.fromTo(q("#${px}cf${p.i}"),{x:0,y:0,rotation:0,opacity:0,scale:0.4},{x:${p.x.toFixed(1)},y:${p.y.toFixed(1)},rotation:${p.rot.toFixed(0)},scale:1,opacity:1,duration:0.9,ease:"power3.out"},${t});tl.to(q("#${px}cf${p.i}"),{y:"+=140",opacity:0,duration:0.8,ease:"power1.in"},${s3(t + 0.9)});`).join(' ');
  const css = `.${px}cf { position: absolute; left: 0; top: 0; border-radius: 2px; opacity: 0; }`;
  return { html, anima, css };
}

// Il movimento della crema v4 (27/12/2026, Marco: «un po' più di Apple, movimenti leggermente più lenti e fluidi»), dentro
// ogni scena: le entrate brevi degli stampi (0,3-0,6 s, a volte con rimbalzo) diventano lunghe 0,6-0,9 s e frenano dolcemente.
// SP è una molla smorzata, SM frena senza rimbalzo. attraversa(): la scena si mette a fuoco entrando e si avvicina uscendo.
const MOTO = `      const molla = (z, w) => { const wd = w * Math.sqrt(1 - z * z), f = (t) => 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)), e = f(1); return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : f(t) / e); };
      const SP = molla(0.8, 9), SM = molla(0.97, 8);
      const tlFromTo = tl.fromTo.bind(tl);
      tl.fromTo = function (el, a, b, p) {
        if (typeof b.ease === "string" && /back|expo|power[234]\\.out|power2\\.out/.test(b.ease) && b.duration < 0.8 && !b.onUpdate && ("opacity" in a || "autoAlpha" in a || "scale" in a || "x" in a || "y" in a) && !("scaleX" in a) && !("scaleY" in a)) {
          const d = Math.min(0.9, Math.max(0.6, b.duration * 1.9), Math.max(b.duration, DUR - 0.3 - (typeof p === "number" ? p : 0)));
          b = Object.assign({}, b, { duration: d, ease: /back/.test(b.ease) ? SP : SM });
        }
        return tlFromTo(el, a, b, p);
      };
      const attraversa = (el, prima, ultima) => {
        if (!prima) tlFromTo(el, { scale: 0.92, filter: "blur(9px)" }, { scale: 1, filter: "blur(0px)", duration: Math.min(0.9, DUR - 0.5), ease: SM }, 0);
        if (!ultima) tl.to(el, { scale: 1.07, filter: "blur(8px)", duration: 0.34, ease: "power2.in" }, DUR - 0.34);
      };
`;

// la scena completa: fondo verde con griglia, barra in alto, il corpo dello stampo e la sua animazione.
// id: identificativo della composizione (es. "s3-numeri"); px: prefisso di classi e id dello stampo (es. "s3-");
// css, corpo: dello stampo, con classi e id che iniziano con px; anima: righe JS che usano tl, q(sel), qa(sel), DUR
// fuori: pezzi messi fuori dal palco (che ha data-start): un <video data-start> non può stare dentro un contenitore temporizzato
// (regola di HyperFrames «video_nested_in_timed_element»), quindi le clip dello stampo «immagine» vanno qui (26/10/2026)
export function scena({ id, px, durata, etichetta = '', numero = '', css = '', corpo = '', anima = '', ultima = false, formato = 'orizzontale', fuori = '', carta = false }) {
  const D = s3(durata);
  const { W, H, margine: M } = formatoDi(formato);
  const alto = formato === 'verticale' ? 72 : 56;
  const v4 = TEMA.nome === 'crema';
  const crema = v4 && !carta;
  if (crema) css = conOmbre(css);
  return `<template>
  <style>
    ${crema ? FONT_CREMA : FONT}
    #root { position: absolute; inset: 0; width: ${W}px; height: ${H}px; overflow: hidden; container-type: size; color: ${C.crema}; font-family: "Source Serif 4", Georgia, serif; }
    #${px}fondo { position: absolute; inset: 0; background: ${v4 ? `${ALONE_CREMA}, ${C.fondo}` : carta ? CARTA.fondo : `linear-gradient(to bottom, ${C.fondo} 0%, ${C.fondo} 50%, ${C.pannello} 100%)`}; }
    #${px}palco { position: absolute; inset: 0; }
    .${px}barra { position: absolute; left: ${M}px; right: ${M}px; top: ${alto}px; display: flex; justify-content: space-between; align-items: center;
      font-family: "JetBrains Mono", monospace; font-weight: 500; font-size: 28px; letter-spacing: 0.18em; text-transform: uppercase; color: ${C.crema2}; }
    .${px}riga-barra { position: absolute; left: ${M}px; right: ${M}px; top: ${alto + 52}px; height: 2px; background: ${C.crema2}; opacity: 0.35; transform-origin: left center; }
    .${px}firma { display: inline-flex; align-items: center; gap: 14px; text-transform: none; letter-spacing: 0; }
    .${px}firma svg { width: 40px; height: 40px; display: block; }
    .${px}firma-nome { font-family: "Source Serif 4", Georgia, serif; font-weight: 600; font-size: 32px; letter-spacing: -0.01em; color: ${C.crema}; }
    .${px}firma-arena { color: ${C.marchio}; }
    .${px}canale { font-family: "Inter", sans-serif; font-weight: 700; font-size: 32px; letter-spacing: 0; text-transform: none; color: ${C.nomeCanale || C.crema2}; }
    ${css}
  </style>
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" data-duration="${D}">
    <div id="${px}fondo" class="clip" data-start="0" data-duration="${D}" data-track-index="0">${crema && !ultima ? `<div class="${px}barra" id="${px}canale"><span class="${px}canale">${esc(CANALE)}</span><span></span></div>` : ''}</div>
    <div id="${px}palco" class="clip" data-start="0" data-duration="${D}" data-track-index="1">
      ${crema ? `<div id="${px}barra"></div><div id="${px}riga-barra"></div>` : `<div class="${px}barra" id="${px}barra"><span>${ultima ? esc(etichetta) : `<span class="${px}firma">${LOGO}<span class="${px}firma-nome">FreeLLM<span class="${px}firma-arena">Arena</span></span></span>`}</span><span>${(ultima ? [numero] : [etichetta, numero]).filter(Boolean).map(esc).join(' · ')}</span></div>
      <div class="${px}riga-barra" id="${px}riga-barra"></div>`}
      ${corpo}
    </div>
    ${fuori}
  </div>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
  <script>
    (function () {
      const ID = ${JSON.stringify(id)};
      const DUR = ${D};
      const q = (s) => document.querySelector('[data-composition-id="' + ID + '"] ' + s);
      const qa = (s) => document.querySelectorAll('[data-composition-id="' + ID + '"] ' + s);
      const tl = gsap.timeline({ paused: true });
${v4 ? MOTO : ''}      tl.fromTo(q("#${px}barra"), { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.05);
      tl.fromTo(q("#${px}riga-barra"), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.out" }, 0.1);
      ${anima}
      ${ultima && !v4 ? `tl.to(q("#${px}palco"), { opacity: 0, duration: 0.25, ease: "power2.in" }, DUR - 0.25);` : ''}
      ${v4 ? `attraversa(q("#${px}palco"), ${/^s1-/.test(px)}, ${!!ultima});` : ''}
      window.__timelines = window.__timelines || {};
      window.__timelines[ID] = tl;
    })();
  </script>
</template>
`;
}
