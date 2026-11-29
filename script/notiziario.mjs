// Riepilogo quotidiano delle notizie (29/11/2026, Marco: «Tutte e tre», dopo l'analisi del sistema di ziobuddalabs: un
// riepilogo al giorno alla stessa ora, con lo stesso testo per l'articolo e per lo Short).
// Prende le notizie già pubblicate e già controllate (contenuti/notizie, script/notizie.mjs: ogni numero e ogni nome stanno
// nelle fonti) degli ultimi 2 giorni che non sono ancora finite in un riepilogo, ne sceglie fino a 6 e scrive, SENZA modelli:
//   contenuti/blog/ai-news-<data>.md       l'articolo gemello: per ogni notizia titolo, riassunto, link al nostro post e alla fonte
//   contenuti/notiziario.json             le notizie già usate (così domani non si ripetono)
//   video/brag/piano-notiziario.json      il piano dello Short verticale (stampo fisso «notiziario»), per registra.sh
//   video/brag/info-notiziario.json       titolo, descrizione e tag dello Short
// Con meno di 3 notizie nuove non scrive niente (esce con 0 e lo dice). Uso: node script/notiziario.mjs [--data AAAA-MM-GG] [--prova]
//   --prova: non scrive in contenuti/, solo i file del video (per provare lo Short in locale)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const PROVA = process.argv.includes('--prova');
const oggi = arg('--data') || new Date().toISOString().slice(0, 10);
const MAX = 6, MIN = 3, GIORNI = 2;
const DIR_N = path.join(RADICE, 'contenuti', 'notizie');
const FILE_USATE = path.join(RADICE, 'contenuti', 'notiziario.json');
const OUT = path.join(RADICE, 'video', 'brag');

const usate = fs.existsSync(FILE_USATE) ? JSON.parse(fs.readFileSync(FILE_USATE, 'utf8')) : { giorni: {} };
const giaUsate = new Set(Object.values(usate.giorni).flat());
const slug = `ai-news-${oggi}`;
if (usate.giorni[oggi] && !PROVA) { console.log(`Riepilogo del ${oggi} già fatto`); process.exit(0); }

const dal = new Date(Date.parse(oggi + 'T00:00:00Z') - GIORNI * 864e5).toISOString().slice(0, 10);
const tutte = fs.readdirSync(DIR_N).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR_N, f), 'utf8')))
  .filter((n) => n.nome && n.titolo && n.descr && n.pubblicato >= dal && n.pubblicato <= oggi && !giaUsate.has(n.nome));
// prima le storie riprese da più fonti, poi quelle con una fonte ufficiale, poi quelle sui modelli aperti e gratis (il nostro tema)
const GRATIS = /\b(open[- ]?(source|weights?)|free|local(ly)?|on[- ]device|GitHub|Hugging Face|Apache|MIT license)\b/i;
const punti = (n) => (n.fonti?.length || 0) + (n.fonti?.some((f) => f.ufficiale) ? 1 : 0) + (GRATIS.test(`${n.titolo} ${n.descr}`) ? 1 : 0);
// una sola notizia per prodotto (29/11: «datasette-charts 0.3a0» e «0.4a0» nello stesso riepilogo); i grandi laboratori possono
// averne più d'una, perché sono storie diverse
const LAB = /^(openai|anthropic|google|meta|microsoft|nvidia|deepseek|qwen|alibaba|mistral|amazon|apple|xai|hugging)$/i;
const chiave = (n) => String(n.titolo).trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9-]/g, '');
const scelte = [];
for (const n of tutte.sort((a, b) => punti(b) - punti(a) || b.pubblicato.localeCompare(a.pubblicato) || a.nome.localeCompare(b.nome))) {
  if (scelte.length >= MAX) break;
  if (!LAB.test(chiave(n)) && scelte.some((x) => chiave(x) === chiave(n))) continue;
  scelte.push(n);
}
if (scelte.length < MIN) { console.log(`Solo ${scelte.length} notizie nuove dal ${dal}: niente riepilogo oggi`); process.exit(0); }

const giornoLungo = new Date(oggi + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const giornoCorto = new Date(oggi + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fonteDi = (n) => n.fonti?.find((f) => f.ufficiale) || n.fonti?.[0];
const URL = `https://freellmarena.com/blog/${slug}`;
const md = (s) => String(s).replace(/([\[\]])/g, '\\$1');
const N = scelte.length;
const NUMERI = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];

// ---------- l'articolo gemello ----------
const corpo = [
  `${N} AI stories from the last ${GIORNI} days, picked from our news feed: each one is written from its sources and checked by our code, so every number and name below comes from them. Follow the links for the full story.`,
  ...scelte.map((n, i) => {
    const f = fonteDi(n);
    return `## ${i + 1}. ${md(n.titolo)}\n\n${md(n.descr)}\n\n[Full story on FreeLLMArena](/blog/news-${n.nome})${f ? ` · Source: [${md(f.nome)}](${f.url})${f.ufficiale ? ' (official)' : ''}` : ''}`;
  }),
  `## Every day at the same time\n\nA new roundup comes out every morning, with a Short on [our YouTube channel](https://www.youtube.com/@FreeLLMArena). All the news is on [the blog](/blog/).`,
  `<small>Written automatically from our news posts, which are written from their sources and checked by our code. Spotted a mistake? [Report it](/report?from=/blog/${slug}).</small>`,
].join('\n\n');
const titolo = `AI News Today, ${giornoLungo}: ${N} Stories`;
const primi = scelte.slice(0, 3).map((n) => n.titolo.split(/[:;,]/)[0].trim());
let descr = `Today's AI news in one page: ${primi.join('; ')} and more, each with its source.`;
if (descr.length > 155) descr = `${descr.slice(0, 152).replace(/[\s;,]+\S*$/, '')}...`;
const articolo = `---\ntitolo: ${titolo}\ndescr: ${descr}\ndata: ${oggi}\ntema: AI news\n---\n\n${corpo}\n`;

// ---------- lo Short ----------
const apertura = `${N} AI news stories for ${giornoLungo}, in one minute.`;
const scene = [
  { stampo: 'titolo', etichetta: 'AI news', voce: apertura, dati: { testo: 'AI news today', evidenza: 'today', sopra: `${N} stories · ${giornoCorto}` } },
  ...scelte.map((n, i) => ({
    stampo: 'notiziario', etichetta: 'AI news', numero: `${i + 1}/${N}`,
    voce: `Number ${NUMERI[i]}. ${n.descr}`,
    dati: { numero: i + 1, totale: N, data: giornoCorto, tema: String(n.tema || 'AI').slice(0, 18), titolo: n.titolo.length > 110 ? `${n.titolo.slice(0, 107).replace(/\s+\S*$/, '')}...` : n.titolo, fonte: String(fonteDi(n)?.nome || 'FreeLLMArena').slice(0, 30), quando: { titolo: NUMERI[i] } },
  })),
  { stampo: 'chiusura', etichetta: 'FreeLLMArena', dati: { invito: 'bio' } },
];
const piano = { formato: 'verticale', musica: 'vivace', copertina: 0, scene };
const nomeVideo = `breve-notiziario-${oggi}`;
// titolo: la data e la prima notizia, tagliata a una parola intera e senza parole vuote in fondo («…to flag new»)
const giornoTitolo = new Date(oggi + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
let titoloYT = `AI News Today (${giornoTitolo}): ${primi[0]}`;
if (titoloYT.length > 80) {
  titoloYT = titoloYT.slice(0, 80).replace(/\s+\S*$/, '');
  while (/\s(to|a|an|the|of|for|and|with|in|on|new|by|as|at|its)$/i.test(titoloYT)) titoloYT = titoloYT.replace(/\s+\S+$/, '');
}
const info = {
  nome: nomeVideo, titolo: `${titoloYT} #Shorts`, lingua: 'en', copertina: 0,
  descrizione: `${apertura}\n${scelte.map((n, i) => `${i + 1}. ${n.titolo}`).join('\n')}\n\nAll the links and sources: ${URL}\n💬 Which story matters most to you? Tell us in the comments.`,
  tag: ['AI news', 'AI news today', 'free AI', 'open source AI', 'LLM', 'artificial intelligence', 'Shorts'],
  condividi: `${titolo} ${URL}`,
  notizie: scelte.map((n) => n.nome),
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'piano-notiziario.json'), JSON.stringify(piano, null, 1));
fs.writeFileSync(path.join(OUT, 'info-notiziario.json'), JSON.stringify(info, null, 1));
if (!PROVA) {
  fs.writeFileSync(path.join(RADICE, 'contenuti', 'blog', `${slug}.md`), articolo);
  usate.giorni[oggi] = scelte.map((n) => n.nome);
  // si tengono gli ultimi 30 giorni
  for (const g of Object.keys(usate.giorni).sort().slice(0, -30)) delete usate.giorni[g];
  fs.writeFileSync(FILE_USATE, JSON.stringify(usate, null, 1) + '\n');
}
console.log(JSON.stringify({ data: oggi, articolo: PROVA ? '(prova)' : `contenuti/blog/${slug}.md`, short: nomeVideo, notizie: scelte.map((n) => `${punti(n)} ${n.titolo}`) }, null, 1));
