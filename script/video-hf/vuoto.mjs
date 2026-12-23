// Il controllo dello schermo vuoto (23/12/2026). Lo Short di Isaac Sim uscito quel giorno teneva 3 secondi di fondo crema con
// il solo Bit: la prima parola da mostrare arrivava tardi nella voce. Qui si guardano i fotogrammi veri del video finito,
// 5 al secondo, nella zona del contenuto (sotto il nome del canale, sopra Bit), e si elencano i tratti senza niente.
// Uso: node script/video-hf/vuoto.mjs <video.mp4>
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const MAX_VUOTO = 1.0; // secondi ammessi: il cambio di scena (dissolvenza che esce più quella che entra) sta sotto
const PASSO = 5, LW = 54, LH = 96; // fotogrammi al secondo e lato dei fotogrammi piccoli (1080x1920 diviso 20)

// quanti punti della zona si staccano dal fondo (il colore più comune); sotto lo 0,6% lo schermo è vuoto
export function pieno(f, w = LW, da = 8, a = 60) {
  const conta = new Map();
  for (let i = da * w; i < a * w; i++) conta.set(f[i], (conta.get(f[i]) || 0) + 1);
  const fondo = [...conta].sort((x, y) => y[1] - x[1])[0][0];
  let n = 0;
  for (let i = da * w; i < a * w; i++) if (Math.abs(f[i] - fondo) > 12) n++;
  return n / ((a - da) * w) > 0.006;
}

export function tratti(pieni, passo = PASSO, max = MAX_VUOTO) {
  const out = [];
  for (let i = 0; i < pieni.length;) {
    if (pieni[i]) { i++; continue; }
    let k = i; while (k < pieni.length && !pieni[k]) k++;
    if ((k - i) / passo > max) out.push({ da: +(i / passo).toFixed(1), a: +(k / passo).toFixed(1) });
    i = k;
  }
  return out;
}

export function vuoti(video) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=${PASSO},scale=${LW}:${LH}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`fotogrammi non letti: ${r.stderr}`);
  const n = LW * LH, pieni = [];
  for (let i = 0; i + n <= r.stdout.length; i += n) pieni.push(pieno(r.stdout.subarray(i, i + n)));
  return tratti(pieni);
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const v = vuoti(process.argv[2]);
  console.log(v.length ? `Schermo vuoto: ${v.map((x) => `${x.da}-${x.a} s`).join(', ')}` : 'Nessun tratto vuoto');
  process.exit(v.length ? 1 : 0);
}
