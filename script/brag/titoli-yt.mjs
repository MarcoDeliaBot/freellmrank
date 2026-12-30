// Titolo, descrizione e tag di YouTube per i video delle notizie e delle guide (Marco, 24/10/2026: «adotta solo i nuovi
// titoli, descrizioni e tag nel generatore automatico», dopo la prova con la skill youtube-seo sul video di DeepInfer).
// Regole youtube-seo: titolo sotto i 60 caratteri con il nome principale davanti (prima: il titolo del post, 83 caratteri,
// tagliato sul telefono); prima frase della descrizione sotto i 160 caratteri con i nomi cercati; tag con i nomi della notizia
// (prima: «AI news», «free AI» e i nomi delle fonti, senza il laboratorio né il prodotto).
// Workers AI propone; passa solo ciò che regge al controllo dei fatti (ogni numero e ogni nome stanno nel post).
// Senza proposta valida si torna a testi costruiti in codice dal post.
// 14/11/2026: una guida può avere «fissi» (script/video-hf/fissi.mjs): il titolo del file vince su quello del modello, la riga
// di trasparenza va subito sotto la prima frase della descrizione, e ogni proposta del modello con una frase vietata si scarta.

import { trovaVietate } from '../video-hf/fissi.mjs';
import { chiaroPerTraduzione, rifinisci } from './controllo-yt.mjs';

const MAX_TITOLO = 60;
const MAX_APERTURA = 160;
const MAX_TAG = 450; // YouTube accetta 500 caratteri di tag in tutto

// 5/12/2026: i trattini che non vanno a capo (U+2010/U+2011) scritti dal modello diventano trattini normali: in 5 titoli su 40
// («61‑billion‑parameter») chi cerca «61-billion» non trovava la stessa parola
const pulito = (t) => String(t || '').replace(/[\u2010\u2011]/g, '-').replace(/\s+/g, ' ').trim();

const VERBI = /\s(?:achieves?|launche?s?|releases?|adds?|brings?|gets?|makes?|reache?s?|cuts?|introduces?|unveils?|lets?|uses?|gains?|enables?|offers?|using|is|are)$/i;

// il titolo del post accorciato: prima della prima virgola se basta, se no a parola intera
export function titoloCorto(titolo) {
  const t = pulito(titolo);
  if (t.length <= MAX_TITOLO) return t;
  const virgola = t.split(/,\s/)[0];
  if (virgola.length >= 20 && virgola.length <= MAX_TITOLO) return virgola;
  const w = t.split(' ');
  let s = '';
  for (const x of w) { if ((s + ' ' + x).trim().length > MAX_TITOLO) break; s = (s + ' ' + x).trim(); }
  // 30/12/2026: due titoli usciti a metà frase («…plugin framework for», «…Agent Teams Achieve»)
  s = rifinisci(s);
  while (s.split(' ').length > 3 && VERBI.test(s)) s = rifinisci(s.replace(/\s\S+$/, ''));
  return s;
}

// n: la notizia; ai.yt: { titolo, apertura, tag } proposti da Workers AI; regge(t): il controllo dei fatti del generatore;
// punti: i punti sullo schermo già controllati; nomi: i nomi propri del titolo del post
export function metaYoutube({ n, yt = {}, regge: reggeFatti, punti = [], nomi = [], url, righeFonti, guida = false, fissi = null }) {
  const tolti = [];
  const regge = fissi?.vietate?.length ? (t) => reggeFatti(t) && !trovaVietate(t, fissi.vietate).length : reggeFatti;
  const prova = (t, max) => {
    const s = pulito(t);
    if (!s) return '';
    if (s.length > max || !regge(s)) { tolti.push(s); return ''; }
    return s;
  };
  const titolo = fissi?.titolo || prova(yt.titolo, MAX_TITOLO) || titoloCorto(n.titolo);
  // 13/11/2026 (missione di Marco «diventare virali e seguiti»): una domanda per i commenti, in descrizione e nel commento fissato
  // 13/11 sera: nei primi video la domanda era sempre quella di riserva, senza sapere perché: ora quella scartata va nel registro
  const propria = domandaValida(yt.domanda, regge);
  if (!propria) tolti.push(`domanda: ${pulito(yt.domanda) || '(il modello non l\'ha scritta)'}`);
  const domanda = propria || domandaDiRiserva(nomi, guida, n.titolo);
  const apertura = prova(yt.apertura, MAX_APERTURA) || pulito(n.descr);
  const elenco = [...new Set(punti.map(pulito).filter((p) => p && p !== apertura))].slice(0, 6);
  const descrizione = [
    fissi?.rigaDescrizione ? `${apertura}\n${fissi.rigaDescrizione}` : apertura,
    `💬 ${domanda} Tell us in the comments.`,
    elenco.length ? `${guida ? 'In this guide' : 'Key facts'}:\n${elenco.map((p) => `- ${p}`).join('\n')}` : '',
    `Full story: ${url}`,
    `Sources:\n${righeFonti}`,
    'AI news every day and every free AI model, compared: https://freellmarena.com',
  ].filter(Boolean).map(chiaroPerTraduzione).join('\n\n');
  // tag: i nomi della notizia, poi quelli proposti che reggono, poi i generici; senza doppioni, entro 450 caratteri
  const proposti = (Array.isArray(yt.tag) ? yt.tag : []).map(pulito).filter((x) => x && x.length <= 40 && !/[#<>]/.test(x) && regge(x));
  const generici = guida ? ['local LLM', 'run AI locally', 'free AI', 'open source AI'] : ['AI news', 'free AI', 'open source AI', 'LLM'];
  const tag = [];
  let lung = 0;
  for (const x of [...nomi, ...proposti, ...generici]) {
    if (tag.some((y) => y.toLowerCase() === x.toLowerCase())) continue;
    if (lung + x.length + 1 > MAX_TAG) break;
    tag.push(x); lung += x.length + 1;
  }
  // 5/12/2026: parole della copertina (script/video-hf/miniatura.mjs sceglie la prima senza parole del titolo): quella del
  // modello se regge, poi un numero dei punti già controllati
  const propostaCopertina = pulito(yt.miniatura);
  const miniatura = [
    ...(propostaCopertina && propostaCopertina.split(' ').length <= 3 && regge(propostaCopertina) ? [propostaCopertina] : []),
    ...elenco.map((p) => (p.match(/\$?\d[\d.,]*\s?(?:%|x|×|[KMBT]\b|GB|MB|billion|million|seconds|tokens?)?/i) || [''])[0].trim()).filter((x) => /\d/.test(x) && x.length >= 2),
  ];
  return { titolo, descrizione, tag: tag.slice(0, 15), apertura, tolti, domanda, miniatura };
}

// la domanda per i commenti: una domanda vera (finisce con «?»), corta, senza numeri (un numero non controllabile in una domanda
// sembra un fatto), con i soli nomi della notizia
export function domandaValida(d, regge = () => true) {
  const s = pulito(d);
  if (!s || s.length > 90 || !s.endsWith('?') || /[0-9]/.test(s) || !regge(s)) return '';
  return s;
}
// 5/12/2026: la riserva prendeva l'ultima parola maiuscola del titolo e su YouTube uscirono «Would you use Face?»
// (Hugging Face), «…Code?» (Claude Code), «…Translate?» (Gemini 4 Live Translate). Ora i nomi si leggono interi dal titolo
// (parole maiuscole o con cifre una dopo l'altra) e vince il prodotto: prima un nome con una cifra (Qwen4-35B-A3B, MiniMax M4),
// poi l'ultimo che non è solo un laboratorio o una piattaforma (Hugging Face, GitHub), poi il primo.
const PIATTAFORME = /^(Hugging Face|GitHub|arXiv|Google|Meta|Microsoft|Amazon|Apple|NVIDIA|Alibaba|Tencent|ByteDance|OpenAI|Anthropic|DeepMind|Mistral AI)$/i;
const PAROLE_VUOTE = /^(The|A|An|How|Why|What|New|This|Its|Our|Your|And|With|For|On|In|Of|To|By|At|From)$/;
export function nomiInteri(titolo) {
  const pezzo = String.raw`(?:[A-Z][\w.\-]*[A-Za-z0-9]|[A-Z]|[a-z][a-z.\-]*\d[\w.\-]*|\d[\w.\-]*)`;
  const catene = [...String(titolo || '').matchAll(new RegExp(String.raw`\b${pezzo}(?:\s+${pezzo})*`, 'g'))].map((m) => m[0]);
  return catene.map((c) => c.split(/\s+/).filter((w, i, a) => !(PAROLE_VUOTE.test(w) && (i === 0 || i === a.length - 1))).join(' '))
    .map((c) => c.replace(/\s+\d[\w.\-]*$/, (x) => (/[A-Za-z]/.test(x) ? x : '')).trim())
    .filter((c) => c.length >= 3 && /[A-Za-z]/.test(c[0]));
}
export function prodottoDelTitolo(titolo, nomi = []) {
  const interi = nomiInteri(titolo);
  const lista = interi.length ? interi : nomi;
  return lista.find((x) => /\d/.test(x)) || [...lista].reverse().find((x) => !PIATTAFORME.test(x)) || lista[0] || '';
}
export const domandaDiRiserva = (nomi = [], guida = false, titolo = '') => {
  if (guida) return 'Which tool should we try next?';
  const p = prodottoDelTitolo(titolo, nomi);
  return p ? `Would you use ${p}? Why or why not?` : 'Would you use this? Why or why not?';
};

// la parte da chiedere a Workers AI, dentro il JSON che il generatore già chiede
export const RICHIESTA_YT = `"yt": {"titolo": "YouTube title, max 60 characters, starting with the main name (lab, product or model) people would search for, then the most surprising concrete fact from ARTICLE (a number, free, or a comparison such as cheaper or faster); plain words, no clickbait, no emojis, no ALL CAPS", "apertura": "first sentence of the YouTube description, max 155 characters, with the main names", "tag": ["8 to 12 YouTube search tags: the names in ARTICLE and short topic phrases"], "miniatura": "thumbnail text, 1 to 3 words, NOT using any word of the title, a concrete fact or number from ARTICLE, e.g. 6 GB memory", "domanda": "one short question that invites viewers to comment with their opinion or experience, max 80 characters, ending with ?, no numbers, only names from ARTICLE, e.g. Would you switch to Muse Ember for agent tasks?"}`;
