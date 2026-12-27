// Monta un video a stampi (24/10/2026) dal suo piano: voce per scena, tempi parola per parola, scene HyperFrames,
// sottotitoli, montaggio in MP4 (1920x1080, o 1080x1920 per gli Short con piano.formato «verticale»; 30 fps), file .srt e copertina .jpg. Gratis, gira sul computer.
// Il piano lo scrive script/video-hf/piano.mjs: { scene: [{ stampo, voce, dati, etichetta }], copertina }
// Uso: node script/video-hf/monta.mjs <piano.json> <cartella>   → <cartella>/video.mp4, video.srt, copertina.jpg, tempi.json
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { STAMPI } from './stampi/index.mjs';
import { parla, ascolta, allinea, quando, hf } from './voce.mjs';
import { gruppi, composizione, srt } from './sottotitoli.mjs';
import { composizione as bitCheParla } from './bit.mjs';
import { aperture } from './bocca.mjs';
import { C, formatoDi, usaTema, temaDi } from './base.mjs';
import { fitWindow } from './tempo.mjs';
import { conIscrizione, filtroShort } from './iscrizione.mjs';
import { vuoti } from './vuoto.mjs';
import { aggancia, primaProva } from './aggancia.mjs';
import { GRANDI } from './grandi-v4.mjs';
import { composizione as flash, eventi } from './flash.mjs';

const QUI = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const CODA = 0.45; // secondi di respiro dopo la voce di ogni scena
const ANTICIPO = 0.12; // un elemento compare un attimo prima che la voce lo nomini

// il piano riparato dopo un tratto vuoto, o null se non c'è più niente da provare
export function ripara(piano, scene, tratti) {
  const giro = piano.riparazioni || 0;
  // i tutorial hanno tempi fissi e un loro controllo: solo l'avviso
  if (giro >= 2 || piano.tempiFissi) return null;
  const colpite = scene.map((s, i) => [i, tratti.reduce((n, x) => n + Math.max(0, Math.min(x.a, s.inizio + s.durata) - Math.max(x.da, s.inizio)), 0)])
    .filter(([, n]) => n > 0.5).map(([i]) => i);
  if (!colpite.length) return null;
  const nuove = colpite.filter((i) => !piano.scene[i].subitoTutto);
  if (nuove.length) return { fatto: `pezzi subito nella scena ${nuove.map((i) => i + 1).join(', ')}`, piano: { ...piano, riparazioni: giro + 1, scene: piano.scene.map((s, i) => (nuove.includes(i) ? { ...s, subitoTutto: true } : s)) } };
  // nelle guide coi testi fissi una scena tolta porterebbe via una frase obbligatoria
  if (piano.senzaTagli) return null;
  // ancora vuota: si toglie, mai l'apertura né la chiusura, e solo se restano almeno 2 scene di contenuto
  const via = colpite.filter((i) => i > 0 && piano.scene[i].stampo !== 'chiusura');
  const resto = piano.scene.filter((_, i) => !via.includes(i));
  if (!via.length || resto.filter((s) => s.stampo !== 'chiusura').length < 2) return null;
  return { fatto: `tolta la scena ${via.map((i) => i + 1).join(', ')}`, piano: { ...piano, riparazioni: giro + 1, copertina: 0, scene: resto } };
}

export async function monta(piano, dir) {
  // 24/11/2026: nei video lunghi la scena che chiede l'iscrizione, dopo il risultato della prova (iscrizione.mjs)
  piano = conIscrizione(piano);
  const formato = piano.formato === 'verticale' ? 'verticale' : 'orizzontale';
  const F = formatoDi(formato);
  // 13/12/2026: gli Short hanno il tema crema (base.mjs); prima di qualunque scena, perché gli stampi leggono C
  const tema = usaTema(temaDi(piano));
  console.log(`tema: ${tema}`);
  const d = (...p) => path.join(dir, ...p);
  for (const c of ['assets/voice', 'assets/fonts', 'compositions/frames', 'lavoro']) fs.mkdirSync(d(c), { recursive: true });
  for (const f of ['Source_Serif_4.ttf', 'JetBrains_Mono.ttf', 'Inter_700.woff2', 'Inter_800.woff2', 'Inter_900.woff2', 'Caveat_700.woff2']) fs.copyFileSync(path.join(QUI, 'fonti', f), d('assets/fonts', f));
  // immagini e clip delle scene «immagine» (26/10/2026): il piano dà il percorso del file, lo stampo usa assets/media/<nome>
  for (const sc of piano.scene) {
    // anche le immagini della «griglia» (5/11/2026)
    const tutti = [sc.dati?.media, ...(Array.isArray(sc.dati?.immagini) ? sc.dati.immagini.map((x) => x?.media) : [])];
    for (const m of tutti) {
      if (typeof m !== 'string' || !m) continue;
      if (!fs.existsSync(m)) throw new Error(`File della scena immagine non trovato: ${m}`);
      fs.mkdirSync(d('assets/media'), { recursive: true });
      fs.copyFileSync(m, d('assets/media', path.basename(m)));
    }
  }

  // 1. voce e tempi, scena per scena
  let inizio = 0;
  const scene = piano.scene.map((sc, i) => {
    const st = STAMPI[sc.stampo];
    if (!st) throw new Error(`Stampo sconosciuto: ${sc.stampo}`);
    const testo = typeof st.voceFissa === 'function' ? st.voceFissa(sc.dati || {}, formato) : st.voceFissa || sc.voce;
    const n = String(i + 1).padStart(2, '0');
    const wav = d('assets/voice', `${n}.wav`);
    let durVoce = parla(testo, wav);
    // Optional editorial timing contract (skills/tutorials): fit the voice to its
    // window, then hold the finished slide. Existing news plans are unchanged.
    const fit=fitWindow(piano,sc,durVoce);
    const {fixed,target,speed,sustained}=fit;
    if (fixed != null) {
      // Teaching Shorts sustain narration in every beat. Fit real speech to
      // 92% of the scene, in either direction, without padding it with silence.
      if (speed > 1 || (sustained && speed < 1)) {
        if(speed<.5)throw new Error(`Narration is too short for its teaching window (${speed.toFixed(2)}x)`);
        const fitted = wav.replace(/\.wav$/, '-fit.wav');
        const r = spawnSync('ffmpeg', ['-v','error','-y','-i',wav,'-af',`atempo=${speed.toFixed(6)}`,fitted]);
        if (r.status !== 0) throw new Error('Could not fit narration to its scene');
        fs.renameSync(fitted,wav); durVoce = target;
      }
    }
    const parole = allinea(testo, ascolta(wav, d('lavoro', `t${n}`)), durVoce);
    const durata = fixed ?? +Math.max(4, durVoce + CODA).toFixed(3);
    // bocca di Bit dal volume vero della voce (bocca.mjs), mai oltre la fine dell'audio
    const bocca = aperture(wav).filter(([a]) => a < durVoce).map(([a, b]) => [a, Math.min(b, durVoce)]);
    const out = { ...sc, n, testo, wav: `assets/voice/${n}.wav`, durVoce, durata, timingFit:fit, inizio: +inizio.toFixed(3), parole, bocca };
    inizio += durata;
    return out;
  });
  const totale = +inizio.toFixed(3);

  // 2. le scene: ogni elemento compare quando la voce lo nomina (se la parola non si trova, al tempo di riserva)
  const mancate = [];
  for (const [i, sc] of scene.entries()) {
    const st = STAMPI[sc.stampo];
    // ogni pezzo alla sua parola, il titolo sempre subito (aggancia.mjs)
    const { istanti, ordine, mancate: senza } = aggancia(st.parole(sc.dati || {}, formato), (p, dopo) => quando(sc.parole, p, dopo), ANTICIPO);
    // scena da riparare (sotto): la voce non comanda più, i pezzi compaiono tutti nella prima parte della scena
    if (sc.subitoTutto) ordine.forEach((k, i) => { istanti[k] = 0.15 + (i * Math.min(sc.durVoce * 0.4, 0.8 * ordine.length)) / Math.max(1, ordine.length); });
    mancate.push(...senza.map((p) => `${sc.n} ${sc.stampo}: «${p}»`));
    // i pezzi senza aggancio si distribuiscono fra quelli agganciati (prima prova vera, 24/10: col tempo di riserva dello
    // stampo alcune scene restavano mezze vuote per secondi), dall'inizio della voce fino a poco prima della sua fine
    for (let k = 0; k < ordine.length;) {
      if (ordine[k] in istanti) { k++; continue; }
      let m = k; while (m < ordine.length && !(ordine[m] in istanti)) m++;
      const a = k > 0 ? istanti[ordine[k - 1]] : 0.3;
      let b = m < ordine.length ? istanti[ordine[m]] : sc.durVoce * 0.85;
      if (b < a + 0.5 * (m - k + 1)) b = Math.min(sc.durVoce * 0.95, a + 0.5 * (m - k + 1));
      for (let j = k; j < m; j++) istanti[ordine[j]] = k === 0 && j === 0 ? a : a + ((b - a) * (j - k + 1)) / (m - k + 1);
      k = m;
    }
    // 23/12/2026: negli Short crema una scena non comincia vuota. Se la prima parola da mostrare arriva tardi nella voce, il
    // primo pezzo compare subito; gli stampi con «subito» hanno già il titolo o la scheda sullo schermo dall'inizio
    if (tema === 'crema' && !st.subito && ordine.length) {
      const primo = ordine.reduce((a, b) => (istanti[b] < istanti[a] ? b : a));
      if (istanti[primo] > 0.6) istanti[primo] = 0.25;
    }
    // «barre» no: nomi e binari ci sono già, e una barra non si riempie prima che la voce dica il numero
    if (tema === 'crema' && sc.stampo !== 'barre') Object.assign(istanti, primaProva(istanti, ordine));
    const t = (chiave, riserva) => Math.min(sc.durata - 0.6, istanti[chiave] ?? riserva);
    const id = `s${i + 1}-${sc.stampo}`;
    // bitParla: Bit è in scena per tutto il video (bit.mjs), quindi la chiusura non mette il suo
    // crema v4: gli stampi più usati hanno il disegno a grandezza piena negli Short (grandi-v4.mjs)
    const disegna = tema === 'crema' && formato === 'verticale' && GRANDI[sc.stampo] ? GRANDI[sc.stampo] : (a) => st.html(a);
    sc.istanti = Object.fromEntries(ordine.map((k) => [k, istanti[k]]));
    const html = disegna({ prima: i === 0, id, px: `s${i + 1}-`, dati: sc.dati || {}, durata: sc.durata, t, etichetta: sc.etichetta || '', formato, numero: `${sc.n} / ${String(scene.length).padStart(2, '0')}`, bitParla: true });
    sc.file = `compositions/frames/${sc.n}-${sc.stampo}.html`;
    sc.id = id;
    fs.writeFileSync(d(sc.file), html);
  }
  if (mancate.length) console.log(`Parole di attacco non trovate nella voce (pezzi distribuiti fra quelli agganciati): ${mancate.join(' · ')}`);

  // 3. sottotitoli e indice
  const tutte = scene.flatMap((sc) => sc.parole.map((w) => ({ text: w.text, start: +(w.start + sc.inizio).toFixed(3), end: +(w.end + sc.inizio).toFixed(3) })));
  const maxParole = tema === 'crema' && !piano.teaching ? 3 : undefined;
  let g = gruppi(tutte, maxParole);
  if(piano.teaching){
    // The SRT and burned-in captions have the same held intervals. Never carry
    // a previous scene's final caption into the following beat.
    g=[];
    for(const sc of scene){
      const local=gruppi(sc.parole.map(w=>({...w,start:w.start+sc.inizio,end:w.end+sc.inizio})));
      for(const [i,group] of local.entries()){
        group.start=i?group.start:sc.inizio;
        group.end=i+1<local.length?local[i+1].start:sc.inizio+sc.durata-.02;
      }
      g.push(...local);
    }
  }
  fs.writeFileSync(d('compositions/captions.html'), composizione(g, totale, formato,{teaching:piano.teaching}));
  fs.writeFileSync(d('video.srt'), srt(g));
  fs.writeFileSync(d('compositions/bit.html'), bitCheParla(scene, totale, formato));
  // musica di sottofondo (24/10/2026 sera, Marco: rimetterla): generata qui da musica.py, più presente negli Short,
  // bassa nei video lunghi; piano.musica = 'calma' | 'vivace' | 'nessuna'. Se Python o numpy mancano, video senza musica
  // crema v4: negli Short niente musica, ci sono i suoni dei movimenti; nei lunghi resta bassa
  const stile = tema === 'crema' && formato === 'verticale' ? 'nessuna' : piano.musica || (formato === 'verticale' ? 'vivace' : 'calma');
  let musica = false;
  if (stile !== 'nessuna') {
    fs.writeFileSync(d('lavoro/musica.json'), JSON.stringify({ durata: totale, stile, livello: formato === 'verticale' ? 'presente' : 'basso',
      voce: scene.map((sc) => [sc.inizio, sc.inizio + sc.durVoce]), scene: scene.map((sc) => sc.inizio) }));
    const m = spawnSync(process.env.HYPERFRAMES_PYTHON || 'python', [path.join(QUI, 'musica.py'), d('lavoro/musica.json'), d('assets/musica.wav')], { encoding: 'utf8', timeout: 300000 });
    musica = m.status === 0 && fs.existsSync(d('assets/musica.wav'));
    console.log(musica ? m.stdout.trim() : `Musica non creata (video senza musica): ${(m.stderr || m.error?.message || '').slice(-400)}`);
  }
  // 27/12/2026, crema v4: i sottotitoli tornano, 1-3 parole per volta (nella v2 non c'erano); piano.sottotitoli: false li toglie.
  // Nei tutorial Short di 20 secondi il testo del passo arriva più in basso: lì restano spenti, come prima
  const conSottotitoli = tema !== 'crema' || (piano.sottotitoli !== false && !(piano.teaching && formato === 'verticale'));
  // flash a ogni cambio di scena e un suono per ogni movimento; se Python o numpy mancano, video senza suoni
  const v4 = tema === 'crema';
  let suoni = false;
  if (v4) {
    fs.writeFileSync(d('compositions/flash.html'), flash(scene.slice(1).map((sc) => sc.inizio), totale, formato));
    fs.writeFileSync(d('lavoro/suoni.json'), JSON.stringify({ durata: totale, eventi: eventi(scene), voci: scene.map((sc) => ({ file: d(sc.wav), da: sc.inizio })) }));
    const s = spawnSync(process.env.HYPERFRAMES_PYTHON || 'python', [path.join(QUI, 'suoni.py'), d('lavoro/suoni.json'), d('assets/suoni.wav')], { encoding: 'utf8', timeout: 300000 });
    suoni = s.status === 0 && fs.existsSync(d('assets/suoni.wav'));
    console.log(suoni ? s.stdout.trim() : `::warning::Suoni non creati: ${(s.stderr || s.error?.message || '').slice(-400)}`);
  }
  fs.writeFileSync(d('index.html'), indice(scene, totale, F, musica, conSottotitoli, v4, suoni));
  // etichetta, capitolo e titolo della scena: per i capitoli di YouTube nella descrizione (26/10/2026, script/brag/capitoli-yt.mjs)
  fs.writeFileSync(d('tempi.json'), JSON.stringify({ totale, scene: scene.map(({ n, stampo, inizio: a, durata, durVoce, timingFit, parole, testo, etichetta, capitolo, dati }) => ({ n, stampo, inizio: a, durata, durVoce, timingFit, voiceStart:parole[0]?.start, voiceEnd:parole.at(-1)?.end, testo, etichetta, capitolo, titolo: dati?.titolo })) }, null, 1));

  // 4. controllo e montaggio
  const controllo = hf(['lint'], { cwd: dir });
  if (/[1-9]\d* error\(s\)/.test(controllo)) throw new Error(`Il controllo HyperFrames ha trovato errori:\n${controllo.slice(-3000)}`);
  // 60 fotogrammi al secondo negli Short crema: il movimento è più fluido (i tutorial restano a 30, come il loro controllo)
  hf(['render', '-o', 'video.mp4', '--fps', tema === 'crema' && formato === 'verticale' && !piano.teaching ? '60' : '30', '--quality', 'delivery', '--quiet'], { cwd: dir, timeout: 1800000 });
  if (!fs.existsSync(d('video.mp4'))) throw new Error('Montaggio non riuscito: video.mp4 mancante');
  // crema v4: volume da Short (-15 LUFS), senza rifare le immagini; se non riesce resta il volume di prima
  if (v4) {
    const m = /I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', d('video.mp4'), '-vn', '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stderr || '');
    const su = m ? Math.max(-6, Math.min(9, -15 - Number(m[1]))) : 0;
    if (Math.abs(su) > 0.5) {
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', d('video.mp4'), '-c:v', 'copy', '-af', `volume=${su.toFixed(1)}dB,alimiter=limit=0.82:level=false`, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', d('video-volume.mp4')]);
      if (r.status === 0) fs.renameSync(d('video-volume.mp4'), d('video.mp4')); else console.log(`Volume non cambiato: ${r.stderr}`);
    }
  }
  // 24/11/2026: negli Short la scritta «Full test on the channel. Subscribe» negli ultimi 2 secondi (iscrizione.mjs)
  // 23/12/2026: con la chiusura crema l'invito è disegnato nella scena (pulsante SUBSCRIBE): la fascia scura copriva Bit
  const invitoInScena = tema === 'crema' && scene.at(-1)?.stampo === 'chiusura';
  if (formato === 'verticale' && !piano.senzaIscrizione && !invitoInScena) {
    fs.copyFileSync(path.join(QUI, 'fonti', 'JetBrains_Mono.ttf'), d('iscrizione.ttf'));
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', 'video.mp4', '-vf', filtroShort(totale), '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', 'video-iscrizione.mp4'], { cwd: dir });
    if (r.status !== 0) throw new Error(`Scritta dell'iscrizione non aggiunta: ${r.stderr}`);
    fs.renameSync(d('video-iscrizione.mp4'), d('video.mp4'));
    fs.rmSync(d('iscrizione.ttf'), { force: true });
  }

  // 23/12/2026: i tratti vuoti si riparano da soli (Marco: «deve fare da solo»), al massimo due volte: prima i pezzi della scena
  // compaiono subito, poi la scena si toglie se ne restano abbastanza. Se resta un vuoto c'è l'avviso e il video esce comunque
  if (tema === 'crema') {
    try {
      const v = vuoti(d('video.mp4'));
      const nuovo = v.length ? ripara(piano, scene, v) : null;
      if (nuovo) {
        console.log(`Schermo vuoto (${v.map((x) => `${x.da}-${x.a} s`).join(', ')}): ${nuovo.fatto}, video rifatto`);
        return monta(nuovo.piano, dir);
      }
      console.log(v.length ? `::warning::Schermo vuoto nello Short: ${v.map((x) => `${x.da}-${x.a} s`).join(', ')}` : 'Schermo: nessun tratto vuoto');
    } catch (e) { console.log(`Controllo dello schermo vuoto saltato: ${e.message}`); }
  }

  // 5. copertina: la scena scelta dal piano, quando è completa
  const sc = scene[Math.min(scene.length - 1, Math.max(0, piano.copertina ?? 0))];
  const at = (sc.inizio + sc.durata - 0.3).toFixed(2);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', at, '-i', d('video.mp4'), '-frames:v', '1', '-vf', formato === 'verticale' ? 'scale=720:1280' : 'scale=1280:720', '-q:v', '3', d('copertina.jpg')]);
  if (r.status !== 0) throw new Error(`Copertina non creata: ${r.stderr}`);
  fs.rmSync(d('lavoro'), { recursive: true, force: true });
  return { totale, scene: scene.length, mancate };
}

function indice(scene, totale, { W, H }, musica = false, conSottotitoli = true, v4 = false, suoni = false) {
  const pezzi = scene.map((sc) => `
      <div id="el-${sc.id}" class="scene" data-composition-id="${sc.id}" data-composition-src="${sc.file}" data-start="${sc.inizio}" data-duration="${sc.durata}" data-track-index="1"></div>
      <audio id="el-${sc.id}-voce" src="${sc.wav}" data-start="${sc.inizio}" data-duration="${sc.durVoce.toFixed(3)}" data-track-index="10" data-volume="1"></audio>`).join('')
    + (musica ? `
      <audio id="el-musica" src="assets/musica.wav" data-start="0" data-duration="${totale}" data-track-index="11" data-volume="1"></audio>` : '')
    + (suoni ? `
      <audio id="el-suoni" src="assets/suoni.wav" data-start="0" data-duration="${totale}" data-track-index="12" data-volume="1"></audio>` : '');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.fondo}; }
      .scene { position: absolute; inset: 0; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totale}" data-width="${W}" data-height="${H}">${pezzi}${conSottotitoli ? `
      <div id="el-captions" class="scene" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totale}" data-track-index="2" data-track-kind="captions"></div>` : ''}
      <div id="el-bit" class="scene" data-composition-id="bit" data-composition-src="compositions/bit.html" data-start="0" data-duration="${totale}" data-track-index="3"></div>${v4 ? `
      <div id="el-flash" class="scene" data-composition-id="flash" data-composition-src="compositions/flash.html" data-start="0" data-duration="${totale}" data-track-index="4"></div>` : ''}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [filePiano, cartella] = process.argv.slice(2);
  const r = await monta(JSON.parse(fs.readFileSync(filePiano, 'utf8')), path.resolve(cartella));
  console.log('ok', r);
}
