// Chiedere l'iscrizione al canale (Marco, 24/11/2026: iscritti ogni 1.000 visualizzazioni scesi da 3,2 a 2,1, obiettivo
// sopra 5). Vale solo per i video nuovi montati a stampi (script/video-hf/monta.mjs): quelli già pubblicati non si toccano.
//   - video lunghi (orizzontali): subito dopo il risultato della prova, mai all'inizio, una scena di circa 4 secondi con la
//     frase detta dalla voce e scritta sullo schermo;
//   - Short (verticali): negli ultimi 2 secondi la scritta «Full test on the channel. Subscribe», sopra il video finito.
// Il link per iscriversi in prima riga delle descrizioni lo mette n8n al caricamento (n8n/video-youtube.json).
export const FRASE = "We test a new free AI model every day. Subscribe so you don't miss the next one.";
export const SCRITTA_SHORT = ['Full test on the channel.', 'Subscribe'];
export const ETICHETTA = 'Subscribe';
export const DURATA_FISSA = 5;

export const scenaIscrizione = () => ({
  stampo: 'titolo', etichetta: ETICHETTA, voce: FRASE,
  dati: { testo: "Subscribe so you don't miss the next one", evidenza: 'Subscribe', sopra: 'We test a new free AI model every day' },
});

// il «risultato della prova»: l'ultima scena con hardware, risultato, verdetto, punteggio o test nel nome
const RISULTATO = /hardware|result|verdict|score|test|benchmark|speed|how fast/i;

// dove va la scena: dopo il risultato; se non c'è, prima della chiusura (e del suo invito finale); mai prima della scena 2
export function posizione(scene, dopo) {
  // 28/12/2026: nelle guide dei modelli la risposta è all'inizio; la frase va subito dopo la scena indicata dal piano (iscrizioneDopo)
  const j = dopo ? scene.findIndex((s, k) => k > 0 && s.etichetta === dopo) : -1;
  if (j > 0) return j + 1;
  const nome = (s) => `${s.etichetta || ''} ${s.capitolo || ''} ${s.dati?.titolo || ''}`;
  let i = scene.findLastIndex((s, k) => k > 0 && s.stampo !== 'chiusura' && RISULTATO.test(nome(s)));
  if (i >= 0) return i + 1;
  const fine = scene.findIndex((s) => s.stampo === 'chiusura');
  return Math.max(1, fine >= 0 ? fine : scene.length);
}

// il piano con la scena dell'iscrizione: solo video orizzontali, una volta sola, se il piano non dice «senzaIscrizione»
export function conIscrizione(piano) {
  if (!piano || piano.formato === 'verticale' || piano.senzaIscrizione) return piano;
  const scene = piano.scene || [];
  if (scene.length < 2 || scene.some((s) => s.etichetta === ETICHETTA)) return piano;
  const i = posizione(scene, piano.iscrizioneDopo);
  // 30/11/2026: skill and tutorial plans have fixed scene timing; without a duration tempo.mjs saw NaN and every video stopped (from 25/11).
  const scena = piano.tempiFissi === true ? { ...scenaIscrizione(), durata: DURATA_FISSA } : scenaIscrizione();
  return { ...piano, scene: [...scene.slice(0, i), scena, ...scene.slice(i)] };
}

// filtro ffmpeg per gli Short: riquadro viola in basso a sinistra (crema v4, 27/12/2026: accanto a Bit, che prima restava coperto) e due righe di testo negli ultimi 2 secondi (font nella cartella di lavoro)
export function filtroShort(durata, font = 'iscrizione.ttf') {
  const da = Math.max(0, durata - 2).toFixed(2);
  const quando = `enable='gte(t,${da})'`;
  return [
    `drawbox=x=iw*0.055:y=ih*0.765:w=iw*0.58:h=ih*0.125:color=0x6C43F5@0.96:t=fill:${quando}`,
    `drawtext=fontfile=${font}:text='${SCRITTA_SHORT[0]}':fontcolor=0xfaf9f5:fontsize=38:x=w*0.345-text_w/2:y=h*0.785:${quando}`,
    `drawtext=fontfile=${font}:text='${SCRITTA_SHORT[1]}':fontcolor=0xffffff:fontsize=100:x=w*0.345-text_w/2:y=h*0.818:${quando}`,
  ].join(',');
}
