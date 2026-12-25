// La promessa dell'apertura e la sua risposta (25/12/2026, Marco: «Sì, applicale»).
// Fra gli ultimi 10 Short delle notizie, 2 aprivano una curiosità e non la chiudevano: lo Short sceglie le scene per forza
// dello stampo e non sapeva quale dava la risposta. Ora chi scrive il piano copia la frase che promette e le parole che
// rispondono; qui si controlla che ci siano davvero nelle voci. Se la risposta sia quella giusta lo può dire solo chi legge.
const norma = (t) => String(t || '').toLowerCase().replace(/[‘’]/g, "'").replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
const nuda = (t) => norma(t).replace(/[.!?…]+$/, '');
const frasi = (t) => String(t || '').split(/(?<=[.!?])\s+(?=[A-Z0-9"])/).filter(Boolean);
const parole = (t) => norma(t).split(' ').filter(Boolean).length;

export const MAX_PAROLE_PROMESSA = 14;
// la frase delle foto senza niente da dire (media-fonte.mjs): nello Short, se c'è già la pagina della fonte, la scena non entra
export const VOCE_FIGURA = 'And this is the picture that comes with it.';
// 25/12/2026, prima prova: promessa «But the quality loss is tiny.», risposta «the quality loss is tiny». La risposta deve
// aggiungere qualcosa: almeno due parole piene, o una cifra, che nella promessa non ci sono
const VUOTE = new Set('a an the and or but so of to in on at by for with from as is are was were be been it its this that these those very really just also only still now here there not no than then'.split(' '));
const piene = (t) => norma(t).split(/[^\p{L}\p{N}.%$€]+/u).map((x) => x.replace(/^\.+|\.+$/g, '')).filter((x) => x && !VUOTE.has(x));
export const aggiunge = (risposta, frase) => {
  const gia = new Set(piene(frase)), nuove = new Set(piene(risposta).filter((x) => !gia.has(x)));
  return nuove.size >= 2 || [...nuove].some((x) => /\d/.test(x));
};
// il testo contiene quelle parole, intere (non «10» dentro «100»)
export const contiene = (testo, pezzo) => {
  const p = nuda(pezzo).split(' ').filter(Boolean);
  return p.length > 0 && ` ${norma(testo).replace(/[.,;:!?]+(?=\s|$)/g, '')} `.includes(` ${p.map((x) => x.replace(/[.,;:!?]+$/, '')).join(' ')} `);
};
const dove = (scene, frase) => scene.findIndex((s) => frasi(s.voce).some((f) => nuda(f) === nuda(frase)));

// grezzo: la risposta del modello. Restituisce { promessa: { frase, risposta } | null, problemi }
export function trovaPromessa(scene, grezzo) {
  const no = (p) => ({ promessa: null, problemi: [`promessa: ${p}`] });
  const testo = (x) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim() : '');
  const frase = testo(grezzo?.promessa), risposta = testo(grezzo?.risposta);
  if (!frase || !risposta) return no('mancano "promessa" o "risposta"');
  if (parole(frase) > MAX_PAROLE_PROMESSA) return no(`frase di ${parole(frase)} parole (al massimo ${MAX_PAROLE_PROMESSA})`);
  if (parole(risposta) < 3) return no('"risposta" troppo corta (almeno 3 parole)');
  if (!aggiunge(risposta, frase)) return no(`«${risposta}» repeats the promise: "risposta" must add the concrete fact (a number, a name, a price, a limit)`);
  const i = dove(scene, frase);
  if (i < 0 || i > 1) return no(`«${frase}» non è una frase della scena 1 (o dell'inizio della scena 2)`);
  if (!scene.some((s, k) => k > i && contiene(s.voce, risposta))) return no(`«${risposta}» non è nella voce di una scena dopo la promessa`);
  // parole vere della voce, non quelle ricopiate dal modello
  return { promessa: { frase: frasi(scene[i].voce).find((f) => nuda(f) === nuda(frase)), risposta }, problemi: [] };
}

// La frase che promette passa sulla scena della pagina. null se non si può: niente promessa, niente pagina, o la frase è
// tutta la voce della sua scena (che resterebbe muta)
export function spostaPromessa(scene, promessa, eDellaPagina) {
  if (!promessa || !scene.some(eDellaPagina)) return null;
  const i = dove(scene, promessa.frase);
  if (i < 0 || eDellaPagina(scene[i])) return null;
  const resto = frasi(scene[i].voce).filter((f) => nuda(f) !== nuda(promessa.frase));
  if (!resto.length) return null;
  return scene.map((s, k) => (k === i ? { ...s, voce: resto.join(' ') } : eDellaPagina(s) ? { ...s, voce: promessa.frase } : s));
}

const ANNUNCI = {
  barre: 'Now look at the numbers.', numeri: 'Now look at the numbers.', numero: 'Now look at the number.', punteggio: 'Now look at the score.',
  prezzi: 'Now look at the price.', duello: 'Now see how it compares.', confronto: 'Now see how it compares.', schema: 'Now see how it works.', mappa: 'Now see where.',
};
// senza promessa: la pagina annuncia la prima prova che viene dopo
export function fraseAttesa(dopo) {
  return ANNUNCI[dopo.find((s) => !s.media)?.stampo] || 'Now look at the details.';
}
