// Stampo «notiziario» (29/11/2026, Marco: «Tutte e tre», dopo l'analisi degli Short quotidiani di ziobuddalabs): la scena
// fissa del riepilogo quotidiano delle notizie (script/notiziario.mjs). Sempre uguale, così si riconosce: a sinistra una
// colonna di tacche (una per notizia, quella corrente in arancio), il numero grande «03» con «/06», la data e il tema,
// il titolo della notizia e la fonte. Il copione lo scrive il codice dalle notizie già controllate, non un modello:
// per questo lo stampo è «soloAMano» (il pianificatore delle notizie non lo può scegliere).
import { C, scena, s3, esc, misura, attacchi } from '../base.mjs';

const MAX_TITOLO = 110;

export default {
  nome: 'notiziario',
  soloAMano: true,
  descrizione: 'one story of the daily news roundup: counter, date, topic, headline and source (filled by code, not by the planner)',
  schema: '{ "numero": 3, "totale": 6, "data": "29 Nov 2026", "tema": "Software, max 18", "titolo": "headline, max 110", "fonte": "MarkTechPost, max 30" }',
  valida(d) {
    const e = [];
    const n = Number(d?.numero), tot = Number(d?.totale);
    if (!Number.isInteger(n) || !Number.isInteger(tot) || n < 1 || tot < 2 || tot > 8 || n > tot) e.push('numero/totale non validi (2-8 notizie)');
    for (const [k, max] of [['data', 16], ['tema', 18], ['titolo', MAX_TITOLO], ['fonte', 30]]) {
      const v = d?.[k] == null ? '' : String(d[k]).trim();
      if (!v) e.push(`${k} mancante`);
      else if (v.length > max) e.push(`${k} oltre ${max} caratteri`);
    }
    return e;
  },
  parole(d) {
    return attacchi(d, [['titolo', d.titolo], ['fonte', d.fonte]]);
  },
  html({ id, px, dati, durata, t, etichetta, numero, formato = 'orizzontale' }) {
    const V = formato === 'verticale';
    const n = Number(dati.numero), tot = Number(dati.totale);
    const due = (x) => String(x).padStart(2, '0');
    const titolo = String(dati.titolo).trim(), fonte = String(dati.fonte).trim();
    const tema = String(dati.tema).trim().toUpperCase(), data = String(dati.data).trim().toUpperCase();
    const M = V ? 72 : 96;
    const xTesto = V ? M + 70 : M + 110;
    const larghezza = (V ? 1080 : 1920) - xTesto - M;
    const righe = V ? 5 : 3;
    const fsT = misura(titolo, { larghezza, max: V ? 76 : 72, min: V ? 44 : 40, fattore: 0.5, righe });
    const yNum = V ? 190 : 150, fsNum = V ? 260 : 220;
    const yTitolo = yNum + fsNum + (V ? 80 : 40);
    const hRail = V ? 900 : 640;
    const passo = hRail / tot;
    const fine = Math.max(0.4, durata - 0.6);
    const tempo = (x) => s3(Math.min(x, fine));
    const tTit = Math.max(0.5, t('titolo', 0.6));
    const tFonte = Math.max(tTit + 0.8, t('fonte', durata * 0.75));

    const tacche = Array.from({ length: tot }, (_, i) => `<i class="${px}tacca${i + 1 === n ? ` ${px}ora` : i + 1 < n ? ` ${px}fatta` : ''}" style="top:${s3(i * passo)}px;height:${s3(passo - 14)}px"></i>`).join('');
    const css = `
    #${px}rail { position: absolute; left: ${M}px; top: ${V ? 190 : 150}px; width: 14px; height: ${hRail}px; }
    .${px}tacca { position: absolute; left: 0; width: 14px; border-radius: 7px; background: ${C.scuro}; display: block; }
    .${px}fatta { background: ${C.accentoScuro}; }
    .${px}ora { background: ${C.accento}; }
    #${px}num { position: absolute; left: ${xTesto}px; top: ${yNum}px; display: flex; align-items: baseline; gap: 18px; font-variant-numeric: tabular-nums; }
    #${px}num b { font-size: ${fsNum}px; line-height: 0.9; font-weight: 600; color: ${C.accento}; letter-spacing: -0.04em; }
    #${px}num span { font-family: "JetBrains Mono", monospace; font-size: ${V ? 56 : 48}px; color: ${C.crema2}; }
    #${px}chip { position: absolute; left: ${xTesto}px; top: ${yNum + fsNum + (V ? 10 : 0)}px; font-family: "JetBrains Mono", monospace; font-size: ${V ? 34 : 30}px; letter-spacing: 0.14em; color: ${C.crema2}; }
    #${px}chip em { font-style: normal; color: ${C.crema}; background: ${C.pannello}; padding: 4px 14px; border-radius: 8px; margin-right: 14px; }
    #${px}titolo { position: absolute; left: ${xTesto}px; top: ${yTitolo}px; width: ${larghezza}px; font-size: ${fsT}px; line-height: 1.12; font-weight: 600; letter-spacing: -0.01em; }
    #${px}fonte { position: absolute; left: ${xTesto}px; top: ${(V ? 1180 : 860) - (V ? 70 : 60)}px; font-family: "JetBrains Mono", monospace; font-size: ${V ? 34 : 30}px; color: ${C.crema2}; }
    #${px}fonte b { color: ${C.crema}; font-weight: 500; }`;
    const corpo = `
      <div id="${px}rail">${tacche}</div>
      <div id="${px}num"><b>${due(n)}</b><span>/${due(tot)}</span></div>
      <div id="${px}chip"><em>${esc(tema)}</em>${esc(data)}</div>
      <div id="${px}titolo">${esc(titolo)}</div>
      <div id="${px}fonte">via <b>${esc(fonte)}</b></div>`;
    const anima = `
      tl.fromTo(qa(".${px}tacca"), { scaleY: 0, transformOrigin: "top center" }, { scaleY: 1, duration: 0.5, ease: "power3.out", stagger: 0.04 }, 0.1);
      tl.fromTo(q("#${px}num"), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "expo.out" }, 0.15);
      tl.fromTo(q("#${px}chip"), { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.5, ease: "power3.out" }, 0.35);
      tl.fromTo(q("#${px}titolo"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, ${tempo(tTit)});
      tl.fromTo(q("#${px}fonte"), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "power2.out" }, ${tempo(tFonte)});`;
    return scena({ id, px, durata, etichetta, numero, css, corpo, anima, formato: V ? 'verticale' : 'orizzontale' });
  },
};
