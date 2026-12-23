// Aggancia i pezzi di una scena alle parole della voce (da monta.mjs, 23/12/2026, per poterlo provare).
// lista: [{ chiave, parola, altre }] nell'ordine dello schermo; trova(parola, dopo): secondo in cui la voce la dice, o null.
// Il titolo di una scena non aspetta mai la voce: il 23/12 «Why it matters» aspettava «matters», detto in fondo (o mai), e
// teneva fermi i punti sotto: 9 secondi di schermo vuoto. Se la sua parola arriva tardi il titolo compare subito, e le
// parole dei pezzi dopo si cercano dall'inizio della scena.
export const TITOLO_ENTRO = 0.6;

export function aggancia(lista, trova, anticipo = 0.12) {
  const istanti = {}, ordine = [], mancate = [];
  let dopo = 0;
  for (const { chiave, parola, altre = [] } of lista) {
    ordine.push(chiave);
    let t = trova(parola, dopo) ?? trova(parola, 0);
    for (const p of altre.filter((x) => x !== parola)) { if (t != null) break; t = trova(p, dopo); }
    if (chiave === 'titolo' && (t == null || t > TITOLO_ENTRO)) {
      if (t == null) mancate.push(parola);
      istanti[chiave] = 0.15;
      continue;
    }
    if (t == null) { mancate.push(parola); continue; }
    istanti[chiave] = Math.max(0, t - anticipo);
    dopo = t;
  }
  return { istanti, ordine, mancate };
}
