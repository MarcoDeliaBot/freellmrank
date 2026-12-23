// JSON rotto dei modelli gratuiti (23/12/2026): nelle corse dei video del 21 e del 23/12 molti tentativi finivano con «Expected ',' or ']'
// after array element», cioè una parentesi di troppo o una dimenticata, e il piano andava alla riserva. Qui si provano le due
// riparazioni possibili sulle sole parentesi e virgole: il testo dentro le stringhe non si tocca mai, e i fatti li controlla
// comunque piano.mjs. Se nessuna riparazione dà JSON valido si lancia l'errore di partenza.
const CHIUDE = { '{': '}', '[': ']' };

// modo 'togli': una chiusura che non combacia si salta; modo 'chiudi': prima di lei si chiude ciò che era rimasto aperto
function bilancia(testo, modo) {
  const pila = [];
  let out = '', inStringa = false, fuga = false;
  for (const ch of testo) {
    if (inStringa) {
      out += ch;
      if (fuga) fuga = false; else if (ch === '\\') fuga = true; else if (ch === '"') inStringa = false;
      continue;
    }
    if (ch === '"') { inStringa = true; out += ch; continue; }
    if (ch === '{' || ch === '[') { pila.push(ch); out += ch; continue; }
    if (ch === '}' || ch === ']') {
      if (pila.length && CHIUDE[pila.at(-1)] === ch) { pila.pop(); out += ch; continue; }
      if (modo === 'togli' || !pila.some((x) => CHIUDE[x] === ch)) continue;
      while (CHIUDE[pila.at(-1)] !== ch) out += CHIUDE[pila.pop()];
      pila.pop(); out += ch;
      continue;
    }
    out += ch;
  }
  if (inStringa) return null; // risposta tagliata a metà di una frase: non si completa
  while (pila.length) out += CHIUDE[pila.pop()];
  return out;
}
// virgole di troppo prima di una chiusura, o mancanti fra due oggetti di una lista (solo fuori dalle stringhe)
const virgole = (t) => t.split(/("(?:[^"\\]|\\.)*")/).map((x, i) => (i % 2 ? x : x.replace(/,(\s*[}\]])/g, '$1').replace(/}(\s*){/g, '},$1{'))).join('');

export function leggiJson(testo) {
  try { return JSON.parse(testo); } catch (errore) {
    for (const modo of ['togli', 'chiudi']) {
      const b = bilancia(testo, modo);
      if (b == null) break;
      for (const x of [b, virgole(b)]) { try { return JSON.parse(x); } catch { /* la prossima */ } }
    }
    throw errore;
  }
}
