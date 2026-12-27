// Il flash della crema v4 (27/12/2026): un lampo color tramonto a ogni cambio di scena, dallo stile dello Short ogeNvyL6VzU
// scelto da Marco. Sale in 0,3 s, copre il taglio, si spegne in 0,5 s. Sta sopra tutto, per tutta la durata del video.
// Qui anche i momenti dei suoni (suoni.py): ogni movimento importante ha il suo rumore.
import { formatoDi } from './base.mjs';
import { tocco } from './grandi-v4.mjs';

export function composizione(tagli, durata, formato = 'verticale') {
  const { W, H } = formatoDi(formato), D = Math.round(W * 1.3), cy = Math.round(H * 0.56);
  return `<template id="flash-template" data-composition-id="flash" data-width="${W}" data-height="${H}">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
<style>
  #flash-root { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  #flash-tinta { position: absolute; inset: 0; opacity: 0; background: linear-gradient(180deg,#5f4590 0%,#a8508f 24%,#e2657a 42%,#f58a5a 58%,#f2a45c 68%,#c0607f 84%,#7a4486 100%); }
  #flash-sole { position: absolute; left: ${Math.round((W - D) / 2)}px; top: ${cy - Math.round(D / 2)}px; width: ${D}px; height: ${D}px; opacity: 0; background: radial-gradient(closest-side,#FFFBE0 0,#FFEFA0 20%,rgba(255,214,110,.95) 36%,rgba(255,170,80,.55) 58%,rgba(255,130,80,0) 100%); }
  #flash-raggio { position: absolute; left: -60px; top: ${cy - 17}px; width: ${W + 120}px; height: 34px; border-radius: 50%; opacity: 0; background: radial-gradient(closest-side,#ffffff,rgba(255,240,170,.9) 40%,rgba(255,220,130,0)); }
</style>
<div id="flash-root" data-composition-id="flash" data-timeline-locked data-start="0" data-duration="${durata}" data-width="${W}" data-height="${H}">
  <div id="flash-tinta"></div><div id="flash-sole"></div><div id="flash-raggio"></div>
</div>
<script>
  (function () {
    var q = function (i) { return document.getElementById("flash-" + i); };
    var tl = gsap.timeline({ paused: true });
    ${JSON.stringify(tagli)}.forEach(function (T) {
      tl.fromTo(q("sole"), { scale: 0.16, y: 150, opacity: 0 }, { scale: 0.85, y: 0, opacity: 1, duration: 0.34, ease: "power2.in", immediateRender: false }, T - 0.34);
      tl.to(q("sole"), { scale: 1.35, opacity: 0, duration: 0.55, ease: "power2.out" }, T + 0.005);
      tl.fromTo(q("tinta"), { opacity: 0 }, { opacity: 0.93, duration: 0.28, ease: "power2.in", immediateRender: false }, T - 0.28);
      tl.to(q("tinta"), { opacity: 0, duration: 0.5, ease: "power2.out" }, T + 0.015);
      tl.fromTo(q("raggio"), { scaleX: 0.05, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.24, ease: "power2.in", immediateRender: false }, T - 0.24);
      tl.to(q("raggio"), { scaleX: 1.2, opacity: 0, duration: 0.4, ease: "power2.out" }, T + 0.01);
    });
    tl.to({}, { duration: ${durata} }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines["flash"] = tl;
  })();
</script>
</template>
`;
}

const RUMORE = { titolo: 'pop', punti: 'card', lista: 'card', numeri: 'rise', numero: 'rise', barre: 'rise', confronto: 'card', duello: 'card', schema: 'draw', diagramma: 'draw', mappa: 'draw', percorso: 'pop', punteggio: 'tick', prezzi: 'card', scontrino: 'tick', immagine: 'card', griglia: 'card', cartellino: 'pop', cartello: 'pop', nome: 'pop', passo: 'card' };
// scene: [{ stampo, inizio, durata, dati, istanti }] → [{ k: rumore, t: secondi, g: forza }]
export function eventi(scene) {
  const out = [], E = (k, t, g = 1) => out.push({ k, t: +Math.max(0, t).toFixed(3), g });
  scene.forEach((sc, i) => {
    if (i) E('flash', sc.inizio);
    if (sc.stampo === 'chiusura') { E('pop', sc.inizio + 0.3, 0.8); const T = sc.inizio + tocco(sc.durata); E('click', T); E('ding', T + 0.08, 0.9); return; }
    let prima = -1;
    for (const [k, t] of Object.entries(sc.istanti || {}).sort((a, b) => a[1] - b[1])) {
      if (!(t >= 0) || t - prima < 0.16 || t > sc.durata - 0.5) continue;
      E(k === 'titolo' && sc.stampo !== 'titolo' ? 'pop' : k === 'evidenza' ? 'mark' : RUMORE[sc.stampo] || 'tick', sc.inizio + t, prima < 0 ? 0.7 : 0.9); prima = t;
    }
    if (sc.stampo === 'immagine') (sc.dati?.evidenze || []).forEach((_, j) => E('mark', sc.inizio + 0.9 + j * 0.42, 0.9));
  });
  return out.sort((a, b) => a.t - b.t);
}
