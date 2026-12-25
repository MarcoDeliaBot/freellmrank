// Piano dello Short di una notizia o di una guida (24/10/2026 sera, Marco: «li vorrei tutti così»): verticale, preso dal
// piano del video lungo già controllato. Apertura col titolo, la scena con il dato più forte (un numero se c'è),
// chiusura che rimanda al video lungo sul canale. Stesse voci, quindi stessi fatti: niente Workers AI.
// Uso: node script/video-hf/breve.mjs <piano del video lungo> <piano dello Short>
import fs from 'node:fs';
import path from 'node:path';
import { conFissi } from './fissi.mjs';
import { accorcia, MAX_PAROLE_NOTIZIA } from './corto.mjs';
import { contiene, spostaPromessa, fraseAttesa, VOCE_FIGURA } from './promessa.mjs';

export function pianoBreve(lungo) {
  const scene = lungo.scene.filter((s) => s.stampo !== 'chiusura');
  if (!scene.length) return null;
  const apertura = scene[0];
  const altre = scene.slice(1);
  // 5/11/2026: le scene con le immagini vere della fonte (media-fonte.mjs) vanno anche nello Short: la pagina dopo
  // l'apertura (nella foto stretta, come sul telefono), le immagini dopo la scena forte
  const media = altre.filter((s) => s.media);
  const verticale = (s) => (s.dati?.mediaVerticale
    ? { ...s, dati: { ...s.dati, media: s.dati.mediaVerticale, rapporto: s.dati.rapportoVerticale } }
    : s.stampo === 'immagine' ? { ...s, dati: { ...s.dati, cornice: Math.min(Number(s.dati.rapporto) || 1.78, 1.3) } }
    // nello Short la griglia tiene 2 immagini, una sopra l'altra: con 4 erano piccole e mezza pagina restava vuota
    : s.stampo === 'griglia' ? { ...s, dati: { ...s.dati, immagini: s.dati.immagini.slice(0, 2) } } : s);
  // 23/12/2026: 35-45 s. Tutte le scene del piano, nel loro ordine (con al massimo 2 scene di immagini): accorcia() tiene
  // l'apertura, la pagina della fonte e le prove più forti finché ci stanno. Un titolo in mezzo al video non è una prova
  // 25/12/2026: la foto con la frase generica non porta fatti e spezza l'attesa; con la pagina della fonte non serve
  const conPagina = media.some((s) => s.dati?.mediaVerticale);
  const scelteMedia = media.filter((s) => !conPagina || s.voce !== VOCE_FIGURA).slice(0, 2);
  // 25/12/2026 (Marco: «Sì, applicale»): la scena che mantiene la promessa dell'apertura c'è sempre, anche se è un titolo
  const promessa = lungo.fissi ? null : lungo.promessa;
  const mantiene = (s) => !!promessa && !s.media && contiene(s.voce, promessa.risposta);
  const prove = altre.filter((s) => !s.media && (s.stampo !== 'titolo' || mantiene(s)));
  let contenuto = [apertura, ...altre.filter((s) => scelteMedia.includes(s) || (!s.media && (s.stampo !== 'titolo' || mantiene(s) || !prove.length))).map((s) => (s.media ? verticale(s) : s))];
  const pagina = media.find((s) => s.dati?.mediaVerticale);
  // 14/11/2026: se il piano lungo porta i testi fissi di una guida (piano.fissi, scritti da piano.mjs), lo Short comincia con
  // l'apertura fissa e dice le frasi obbligatorie dello Short: se la scena scelta non le ha, il codice le mette dopo l'apertura.
  // Le frasi che erano solo del video lungo si tolgono dalla prima scena.
  const f = lungo.fissi;
  // la guida con i testi fissi resta com'era: apertura, una scena forte e le frasi obbligatorie, senza tagli
  if (f) contenuto = accorcia([apertura, ...prove], 1, { intatte: true });
  if (f) contenuto = conFissi(contenuto, { apertura: f.apertura, obbligatorie: f.obbligatorieBreve, tutte: [...f.obbligatorie, ...f.obbligatorieBreve] }).scene;
  // la promessa si dice sopra la pagina della fonte, al posto di «Here is the official page.»
  const eDellaPagina = (s) => !!pagina && s.media === true && s.dati?.media === pagina.dati.mediaVerticale;
  const spostata = f ? null : spostaPromessa(contenuto, promessa, eDellaPagina);
  if (spostata) contenuto = spostata;
  const finali = accorcia([...contenuto, { stampo: 'chiusura', etichetta: 'FreeLLMArena', dati: { invito: 'canale' } }], f ? undefined : MAX_PAROLE_NOTIZIA, { intatte: !!f, tieni: eDellaPagina, risposta: promessa?.risposta || '' });
  return {
    formato: 'verticale',
    copertina: 0,
    ...(f ? { senzaTagli: true } : {}),
    notizia: lungo.notizia,
    // 23/12/2026: 35-45 secondi (corto.mjs): gancio, pagina della fonte, le prove più forti, chiusura (dal 4/12 erano 20)
    // 5/12/2026: se si sfora, le voci si tagliano a frasi intere; non nelle guide con testi fissi
    // senza promessa la pagina annuncia la scena che viene dopo: vero per costruzione, e non sempre la stessa frase
    scene: spostata || f ? finali : finali.map((s, i) => (eDellaPagina(s) ? { ...s, voce: fraseAttesa(finali.slice(i + 1)) } : s)),
  };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [da, a] = process.argv.slice(2);
  const p = pianoBreve(JSON.parse(fs.readFileSync(da, 'utf8')));
  if (!p) { console.error('Piano del video lungo vuoto: nessuno Short'); process.exit(1); }
  fs.writeFileSync(a, JSON.stringify(p, null, 1));
  console.log(`Short: ${p.scene.map((s) => s.stampo).join(' → ')}`);
}
