// Short di circa 20 secondi (Marco, 4/12/2026: «fai anche gli Short da 20 secondi»; proposta dai video sulla crescita del 30/11).
// Prima gli Short duravano 28-50 s. La voce dei nostri Short va a circa 2,2 parole al secondo (misurato sul parlato di
// nuovo-molmo3-8b, breve-minimax-…, breve-humanizer-…): 20 s sono circa 44 parole, chiusura compresa.
// Regole:
//   - la prima scena resta sempre e intera: ha il gancio (e, nelle guide, l'apertura e le frasi obbligatorie dei testi fissi);
//   - la chiusura resta sempre;
//   - fra le altre si tiene sempre la più forte (prima nell'ordine di FORZA), poi le altre più forti finché si sta nel budget;
//   - l'ordine delle scene tenute resta quello del piano.
import chiusura from './stampi/chiusura.mjs';

export const MAX_PAROLE_SHORT = 44;
// le scene con i dati prima di tutto: un grafico o un numero ferma lo scorrimento più di un titolo
export const FORZA = ['barre', 'numeri', 'numero', 'confronto', 'mappa', 'immagine', 'griglia', 'nome', 'punti', 'lista', 'titolo'];

export const parole = (t) => String(t || '').split(/\s+/).filter(Boolean).length;
const voceDi = (s) => (s.stampo === 'chiusura' ? chiusura.voceFissa(s.dati || {}, 'verticale') : s.voce || '');

export function accorcia(scene, max = MAX_PAROLE_SHORT) {
  const fine = scene.filter((s) => s.stampo === 'chiusura');
  const corpo = scene.filter((s) => s.stampo !== 'chiusura');
  if (corpo.length <= 1) return scene;
  const [prima, ...altre] = corpo;
  let usate = parole(voceDi(prima)) + fine.reduce((n, s) => n + parole(voceDi(s)), 0);
  const forza = (s) => { const i = FORZA.indexOf(s.stampo); return i < 0 ? FORZA.length : i; };
  // a parità di stampo vince quella che viene prima nel piano
  const candidate = altre.map((s, i) => ({ s, i })).sort((a, b) => forza(a.s) - forza(b.s) || a.i - b.i);
  const tenute = new Set();
  for (const [k, { s, i }] of candidate.entries()) {
    const n = parole(voceDi(s));
    if (k === 0 || usate + n <= max) { tenute.add(i); usate += n; }
  }
  return [prima, ...altre.filter((_, i) => tenute.has(i)), ...fine];
}
