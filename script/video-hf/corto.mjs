// Short di circa 20 secondi (Marco, 4/12/2026: «fai anche gli Short da 20 secondi»; proposta dai video sulla crescita del 30/11).
// Prima gli Short duravano 28-50 s. La voce dei nostri Short va a circa 2,2 parole al secondo (misurato sul parlato di
// nuovo-molmo3-8b, breve-minimax-…, breve-humanizer-…): 20 s sono circa 44 parole, chiusura compresa.
// Regole:
//   - la prima scena resta sempre e intera: ha il gancio (e, nelle guide, l'apertura e le frasi obbligatorie dei testi fissi);
//   - la chiusura resta sempre;
//   - fra le altre si tiene sempre la più forte (prima nell'ordine di FORZA), poi le altre più forti finché si sta nel budget;
//   - l'ordine delle scene tenute resta quello del piano;
//   - la scena che mantiene la promessa dell'apertura (promessa.mjs, 25/12/2026) resta sempre e va per ultima, prima della chiusura.
import chiusura from './stampi/chiusura.mjs';
import { contiene } from './promessa.mjs';

export const MAX_PAROLE_SHORT = 44;
// 23/12/2026 (Marco: «SI»): gli Short delle notizie e delle guide vanno a 35-45 s, così ci stanno 3-4 prove invece di una.
// 76 parole: con 82 la prova vera del 23/12 durava 46,9 s. Gli altri Short (modello, scheda video, settimana) restano a 44.
export const MAX_PAROLE_NOTIZIA = 76;
// le scene con i dati prima di tutto: un grafico o un numero ferma lo scorrimento più di un titolo
export const FORZA = ['barre', 'duello', 'punteggio', 'numeri', 'prezzi', 'numero', 'confronto', 'schema', 'mappa', 'immagine', 'griglia', 'nome', 'punti', 'lista', 'titolo'];

export const parole = (t) => String(t || '').split(/\s+/).filter(Boolean).length;
const voceDi = (s) => (s.stampo === 'chiusura' ? chiusura.voceFissa(s.dati || {}, 'verticale') : s.voce || '');

// 5/12/2026: gli Short delle notizie del 4-5/12 duravano 31-50 s (56-91 parole): la prima scena e la scena più forte
// restavano intere anche oltre il budget. Ora, se si sfora, la voce si taglia a frasi intere: prima quella della scena forte,
// poi quella della prima scena (almeno una frase ciascuna). Con «intatte» (guide con testi fissi) le voci non si toccano.
const frasi = (t) => String(t || '').split(/(?<=[.!?])\s+/).filter(Boolean);
// fino: una frase che deve restare (la risposta alla promessa): il taglio non arriva mai prima di lei
function taglia(scena, budget, fino = '') {
  const f = frasi(scena.voce);
  if (f.length <= 1 || parole(scena.voce) <= budget) return scena;
  let voce = f[0], da = 1;
  while (fino && da < f.length && !contiene(voce, fino)) voce = `${voce} ${f[da++]}`;
  for (const x of f.slice(da)) { if (parole(`${voce} ${x}`) > budget) break; voce = `${voce} ${x}`; }
  return { ...scena, voce };
}

// tieni: scene che restano comunque (la pagina della fonte, che è la prova)
// risposta: le parole che mantengono la promessa dell'apertura; la scena che le dice resta e va per ultima
export function accorcia(scene, max = MAX_PAROLE_SHORT, { intatte = false, tieni = () => false, risposta = '' } = {}) {
  const finale = risposta ? scene.findLast((s, i) => i > 0 && s.stampo !== 'chiusura' && contiene(s.voce, risposta)) : null;
  const r = scelte(scene, max, tieni, finale);
  if (intatte) return r;
  const tot = (xs) => xs.reduce((n, s) => n + parole(voceDi(s)), 0);
  const corpo = r.filter((s) => s.stampo !== 'chiusura');
  if (corpo.length < 2 || tot(r) <= max) return r;
  const forza = (s) => { const i = FORZA.indexOf(s.stampo); return i < 0 ? FORZA.length : i; };
  const ordine = corpo.slice(1).map((s, i) => ({ s, i: i + 1 })).sort((a, b) => forza(a.s) - forza(b.s) || a.i - b.i);
  const out = [...r];
  for (const k of [...ordine.map((x) => x.i), 0]) {
    const sfora = tot(out) - max;
    if (sfora <= 0) break;
    out[k] = taglia(out[k], parole(out[k].voce) - sfora, r[k] === finale ? risposta : '');
  }
  return out;
}

function scelte(scene, max, tieni, finale) {
  const fine = scene.filter((s) => s.stampo === 'chiusura');
  const corpo = scene.filter((s) => s.stampo !== 'chiusura');
  if (corpo.length <= 1) return scene;
  const [prima, ...altre] = corpo;
  let usate = parole(voceDi(prima)) + fine.reduce((n, s) => n + parole(voceDi(s)), 0);
  const forza = (s) => { const i = FORZA.indexOf(s.stampo); return i < 0 ? FORZA.length : i; };
  // a parità di stampo vince quella che viene prima nel piano
  const candidate = altre.map((s, i) => ({ s, i })).sort((a, b) => forza(a.s) - forza(b.s) || a.i - b.i);
  const tenute = new Set();
  for (const { s, i } of candidate) if (s === finale || tieni(s)) { tenute.add(i); usate += parole(voceDi(s)); }
  const libere = candidate.filter(({ i }) => !tenute.has(i));
  for (const [k, { s, i }] of libere.entries()) {
    const n = parole(voceDi(s));
    // la più forte entra anche oltre il budget; se c'è la scena che mantiene la promessa, è lei la prova che non può mancare
    if ((k === 0 && !finale) || usate + n <= max) { tenute.add(i); usate += n; }
  }
  return [prima, ...altre.filter((s, i) => tenute.has(i) && s !== finale), ...(finale ? [finale] : []), ...fine];
}
