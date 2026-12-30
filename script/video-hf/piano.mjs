// Il piano di un video a stampi (24/10/2026, Marco: video come la prova DeepInfer, fatti ogni giorno da n8n senza Claude).
// Workers AI (gratis, quota del sito, uso «video») legge la notizia già verificata e sceglie stampi, testi e voce.
// Poi il controllo in codice: ogni numero e ogni nome della voce e dello schermo deve stare nella notizia; ogni stampo
// controlla le sue lunghezze. Una scena che non regge si toglie; se il piano non regge, piano di riserva costruito
// in codice con le frasi della notizia lette parola per parola.
// Uso: BOZZE_KEY=… node script/video-hf/piano.mjs <notizia.json> <piano.json>
import fs from 'node:fs';
import path from 'node:path';
import { STAMPI_NOTIZIE as STAMPI } from './stampi/index.mjs';
import { chiediModello, ultimoScrittore } from '../bozze.mjs';
import { numeri } from '../video-post.mjs';
import { nomiDi } from '../notizie.mjs';
import { titoloCorto } from '../brag/titoli-yt.mjs';
import { leggiFissi, conFissi, trovaVietate } from './fissi.mjs';
import { trovaPromessa } from './promessa.mjs';

export const semplice = (t) => String(t || '').replace(/[‐‑‒]/g, '-').replace(/\s*[–—]\s*/g, ', ').replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
const giorno = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const frasi = (t) => semplice(t).split(/(?<=[.!?])\s+(?=[A-Z0-9"])/).filter(Boolean);
const parole = (t) => semplice(t).split(' ').filter(Boolean).length;

// il controllo dei fatti: numeri e nomi propri devono stare nella notizia (come script/brag/notizia.mjs)
export function controllore(n) {
  // la data di pubblicazione vale come fatto (va nella riga «AI news · 24 October 2026»)
  const POST = [n.titolo, n.descr, ...(n.paragrafi || []), ...(n.perche || []), ...(n.fonti || []).map((f) => f.nome), n.pubblicato ? giorno(n.pubblicato) : ''].map(semplice).join('\n');
  const ammessi = numeri(POST);
  const basso = POST.toLowerCase();
  // i nomi si cercano frase per frase: la prima parola di ogni frase ha la maiuscola comunque («Every day.»)
  const mancanti = (t) => [...numeri(t)].filter((x) => !ammessi.has(x)).concat(frasi(t).flatMap((f) => nomiDi(f)).filter((x) => !basso.includes(x.toLowerCase())));
  const regge = (t) => mancanti(t).length === 0;
  return { POST, regge, mancanti };
}
// Il gancio (12/11/2026, Marco: «Aggiungi ganci nei video in modo che la gente ci segua»): i primi 2-3 secondi decidono se
// chi scorre resta. La prima frase della prima scena: breve, concreta, senza preamboli. Restituisce i problemi (vuoto = va bene).
export const APERTURE = ['titolo', 'cartello'];
// dopo un errore di tutti gli scrittori: fermarsi solo se è quota o chiave, non se qualcuno ha risposto con JSON rotto
export const fermaTentativi = (msg) => /\/api\/scrivi 4\d\d/.test(msg) && !/JSON|senza JSON|Unexpected|Expected/i.test(msg);
const PREAMBOLI = /^(today\b|in this video|this video|welcome|hello|hi\b|hey\b|so\b|let's|let us|here is|here's what|we\b|freellmarena\b|in today's|did you know|ever wondered)/i;
// 12/11 sera, prova vera su GitHub: «Meta launches Muse Ember, a low-cost model for AI agent tasks.» passava solo perché c'era
// un nome. Ora serve un numero, «free» o un confronto; e una seconda frase che crei attesa (l'anello aperto).
const CONCRETO = /\d|\b(free|without|instead|beats?|cheaper|faster|slower|smaller|bigger|half|a third|double|twice|only|first|no longer|open[- ]source|open weights|hundreds?|thousands?|millions?|billions?)\b/i;
// seguito: la prima frase della scena 2, che può portare l'anello quando la scena 1 è il cartello (una frase sola)
const ATTESA = /\b(but|why|how|catch|surprise|real story|wait|here's|the twist|turns out)\b/i;
export function gancio(voce, seguito = '') {
  const prima = frasi(voce)[0] || '';
  const e = [];
  if (!prima) return ['prima scena senza voce'];
  if (parole(prima) > 16) e.push(`prima frase di ${parole(prima)} parole (al massimo 16)`);
  if (PREAMBOLI.test(prima)) e.push(`prima frase che parte con un preambolo («${prima.split(' ').slice(0, 3).join(' ')}…»)`);
  if (!CONCRETO.test(prima)) e.push('prima frase senza un numero, «free» o un confronto');
  if (frasi(voce).length < 2 && !ATTESA.test(frasi(seguito)[0] || '')) e.push("manca la seconda frase che crea attesa (l'anello aperto)");
  return e;
}

// tutti i testi dentro «dati» (anche annidati), tranne le parole di attacco
const testi = (v, k = '') => k === 'quando' ? [] : typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap((x) => testi(x)) : v && typeof v === 'object' ? Object.entries(v).flatMap(([kk, x]) => testi(x, kk)) : [];

// riparazioni che non aggiungono niente: liste accorciate al massimo dello stampo, evidenza tolta se non va,
// titolo troppo lungo sostituito dal titolo della notizia accorciato. Restituisce i dati riparati o null
const clona = (x) => JSON.parse(JSON.stringify(x));
function ripara(st, dati, n) {
  if (!st.valida(dati).length) return dati;
  const prove = [];
  const liste = (o, via = []) => Object.entries(o || {}).flatMap(([k, v]) => k === 'quando' ? [] : Array.isArray(v) ? [[...via, k]] : v && typeof v === 'object' ? liste(v, [...via, k]) : []);
  const prendi = (o, via) => via.reduce((x, k) => x?.[k], o);
  for (const max of [5, 4, 3, 2]) {
    const d = clona(dati);
    for (const via of liste(d)) { const a = prendi(d, via.slice(0, -1)); a[via.at(-1)] = a[via.at(-1)].slice(0, max); }
    prove.push(d);
  }
  if (st.nome === 'titolo') prove.push({ ...clona(dati), testo: titoloCorto(semplice(n.titolo)) });
  // togliere le voci troppo lunghe di una lista, una alla volta, finché i problemi calano (la voce le dice comunque)
  let d = clona(dati);
  for (let giro = 0; giro < 4 && st.valida(d).length; giro++) {
    const prima = st.valida(d).length;
    let meglio = null;
    for (const via of liste(d)) {
      const a = prendi(d, via);
      for (let i = 0; i < a.length; i++) {
        const t = clona(d); prendi(t, via).splice(i, 1);
        const e = st.valida(t).length;
        if (e < prima && (!meglio || e < meglio.e)) meglio = { t, e };
      }
    }
    if (!meglio) break;
    d = meglio.t;
  }
  prove.push(d);
  for (const x of [...prove]) { const e = clona(x); delete e.evidenza; prove.push(e); }
  return prove.find((x) => !st.valida(x).length) || null;
}

const titoloDiRiserva = (n) => {
  const tipo = n.tipo === 'guida' ? 'Guide' : 'AI news';
  return { stampo: 'titolo', etichetta: tipo, voce: semplice(n.descr), dati: { testo: titoloCorto(semplice(n.titolo)), sopra: `${tipo} · ${giorno(n.pubblicato)}` } };
};

// fissi: i testi fissi di una guida (fissi.mjs, 14/11/2026); una scena con una frase vietata nella voce o sullo schermo si toglie
// come una con un fatto sbagliato, e il gancio non si controlla: la prima frase la mette il codice, dal file della guida
export function controllaPiano(grezzo, n, fissi = n.tipo === 'guida' ? leggiFissi(n) : null) {
  const { POST, regge, mancanti } = controllore(n);
  const problemi = [];
  const scene = [];
  let tolte = 0; // scene scartate: un piano che ha perso una scena (es. quella sulla licenza) non è completo
  for (const [i, sc] of (Array.isArray(grezzo?.scene) ? grezzo.scene : []).entries()) {
    const st = STAMPI[sc?.stampo];
    const dove = `scena ${i + 1} (${sc?.stampo})`;
    if (!st || sc.stampo === 'chiusura') { problemi.push(`${dove}: stampo non valido`); tolte++; continue; }
    const voce = semplice(sc.voce);
    const grezzi = sc.dati && typeof sc.dati === 'object' ? sc.dati : {};
    // i fatti non si riparano: una scena con un numero o un nome che non sta nella notizia si toglie
    const fatti = [
      ...(parole(voce) < 6 || parole(voce) > 60 ? [`voce di ${parole(voce)} parole (servono 6-60)`] : []),
      ...(regge(voce) ? [] : [`voce con numeri o nomi non nella notizia (${mancanti(voce).join(', ')})`]),
      ...testi(grezzi).filter((t) => !regge(semplice(t))).map((t) => `testo non nella notizia: «${t}» (${mancanti(semplice(t)).join(', ')})`),
      // controlli dei fatti propri dello stampo (29/10/2026, «mappa»: ogni luogo deve stare nella notizia, anche se è una parola sola)
      ...(typeof st.fatti === 'function' ? st.fatti(grezzi, POST) : []),
      // frasi vietate dall'autore della guida (voce e schermo)
      ...(fissi?.vietate?.length ? [...new Set([voce, ...testi(grezzi)].flatMap((t) => trovaVietate(semplice(t), fissi.vietate)))].map((v) => `frase vietata «${v}» nella voce o sullo schermo`) : []),
    ];
    if (fatti.length) { problemi.push(`${dove}: ${fatti.join('; ')}`); tolte++; continue; }
    const dati = ripara(st, grezzi, n);
    if (!dati) { problemi.push(`${dove}: ${st.valida(grezzi).join('; ')}`); tolte++; continue; }
    if (dati !== grezzi) problemi.push(`${dove}: riparata (${st.valida(grezzi).join('; ')})`);
    scene.push({ stampo: sc.stampo, etichetta: semplice(sc.etichetta).slice(0, 24), voce, dati });
  }
  // si apre sempre col titolo: se manca, quello costruito dalla notizia (riassunto letto così com'è)
  // 12/11/2026: anche il «cartello» (stampo carta) può aprire: è fatto apposta per fermare lo scorrimento
  const aggiunto = scene.length > 0 && !APERTURE.includes(scene[0].stampo);
  if (aggiunto) { scene.unshift(titoloDiRiserva(n)); problemi.push('titolo di apertura aggiunto dalla notizia'); }
  const totale = scene.reduce((s, x) => s + parole(x.voce), 0);
  // 26/10/2026: soglia allineata alle regole date al modello (4-6 scene, 110-190 parole); prima bastavano 3 scene e 60 parole
  // e passavano piani da 40 secondi
  const ok = scene.length >= 4 && totale >= 100 && totale <= 230;
  if (!ok) problemi.push(`piano scartato: ${scene.length} scene buone, ${totale} parole (servono almeno 4 scene e 100-230 parole)`);
  // 12/11/2026 (Marco: «Aggiungi ganci nei video… dobbiamo diventare virali»): la prima frase deve agganciare.
  // Un'apertura debole non toglie la scena (i fatti reggono), ma il piano non è completo e il modello riprova.
  const debole = scene.length && !aggiunto && !fissi?.apertura ? gancio(scene[0].voce, scene[1]?.voce) : [];
  if (debole.length) problemi.push(`apertura debole: ${debole.join('; ')}`);
  // 25/12/2026: la promessa dell'apertura deve avere la sua risposta in una scena dopo (promessa.mjs). Due Short su dieci
  // promettevano e non mantenevano. I testi fissi delle guide non si toccano
  const pr = scene.length && !fissi ? trovaPromessa(scene, grezzo) : { promessa: null, problemi: [] };
  problemi.push(...pr.problemi);
  return { ok, completo: ok && tolte === 0 && !debole.length && !pr.problemi.length, promessa: pr.promessa, tolte, scene, problemi, totale };
}

// riserva: titolo con il riassunto, poi una scena per paragrafo con la voce che legge il paragrafo; a schermo i punti
// solo se il paragrafo ha almeno 2 frasi intere brevi (mai frasi tagliate: cambierebbero il senso), se no il nome della parte
export function pianoDiRiserva(n) {
  const guida = n.tipo === 'guida';
  const scene = [titoloDiRiserva(n)];
  const blocchi = (n.paragrafi || []).slice(0, 3).map((p, i) => ({ p, titolo: (n.titoliSezioni || [])[i] || (guida ? 'Step by step' : i === 0 ? 'What happened' : 'The details') }));
  if ((n.perche || []).length) blocchi.push({ p: n.perche.join(' '), titolo: 'Why it matters' });
  for (const { p, titolo } of blocchi) {
    const pezzi = frasi(p).map((x) => x.replace(/\.$/, '').trim()).filter((x) => x.length >= 12 && x.length <= 60);
    const dati = { titolo, punti: pezzi.slice(0, 4) };
    if (pezzi.length >= 2 && STAMPI.punti && !STAMPI.punti.valida(dati).length) scene.push({ stampo: 'punti', etichetta: titolo, voce: semplice(p), dati });
    else scene.push({ stampo: 'titolo', etichetta: titolo, voce: semplice(p), dati: { testo: titolo, sopra: guida ? 'Guide' : 'AI news' } });
  }
  return scene;
}

// il blocco del prompt per i testi fissi di una guida: vuoto se la guida non ne ha (il prompt resta com'era)
const bloccoFissi = (f) => (!f ? '' : `
FIXED TEXTS from the author of this guide. The code checks them and adds any you leave out. Never rewrite, shorten or contradict them:
${f.apertura ? `- The narration of scene 1 starts with exactly this sentence (it is the hook, so the hook rules above do not apply to it): "${f.apertura}" Then add one short sentence that opens the loop. Scene 1 is a "titolo" scene.\n` : ''}${f.obbligatorie.length ? `- The narration says these sentences word for word, in any scene: ${f.obbligatorie.map((x) => `"${x}"`).join(' ')}\n` : ''}${f.vietate.length ? `- Never write these phrases, in the narration or on screen, not even inside a longer sentence: ${f.vietate.map((x) => `"${x}"`).join(', ')}.\n` : ''}`);

const quasiBuono = (x) => x.scene.length >= 3 && x.totale >= 45;

export async function pianoPer(n, { chiedi = chiediModello } = {}) {
  const fissi = n.tipo === 'guida' ? leggiFissi(n) : null;
  const elenco = Object.values(STAMPI).filter((s) => s.nome !== 'chiusura').map((s) => `- "${s.nome}": ${s.descrizione}\n  dati: ${s.schema}`).join('\n');
  const problemi = [], grezzi = [];
  let migliore = null;
  const domanda = [
      { role: 'system', content: `You plan a 60-90 second YouTube ${n.tipo === 'guida' ? 'guide' : 'news'} video for FreeLLMArena, built from ready-made animated scenes ("stampi").
Use ONLY facts, numbers and names from ARTICLE. Never add a number, name, date or claim that is not in ARTICLE. Write ranks, names and places exactly as ARTICLE does: "first", not "#1" or "1st"; "South Korea", not "SK"; never shorten a name. Performance claims are the company's own: say "X reports" or "according to X". No hype words, no emojis, no questions to the viewer.
Available stampi:
${elenco}
Rules:
- 4 to 6 scenes. The first scene is "titolo" (its "sopra" is ${n.tipo === 'guida' ? '"Guide · ' : '"AI news · '}${giorno(n.pubblicato)}" exactly) or, when ARTICLE has one striking number or one short striking word, "cartello". Do NOT add a closing scene (it is added automatically).
- THE HOOK. Viewers decide in 2 seconds whether to keep watching. The first sentence of scene 1 is the hook: at most 12 words, the most surprising concrete fact of ARTICLE first (a number, a name, "free", a comparison), stated plainly. Never start with "Today", "In this video", "Welcome", "Hi", "So", "Let's", "Here's", "We" or the channel name. Good: "Google just made 1,000 answers cost one cent." Bad: "Today we look at a new API from Google."
- THE OPEN LOOP. Scene 1 ends with one short sentence (at most 10 words) that promises something a LATER scene really delivers, using only ARTICLE facts, e.g. "But the price is the real story." Say what is coming (the price, the limit, the license, the score), not a vague tease, and do not give the answer away: "But the quality loss is tiny." is wrong, "But what does it cost in quality?" is right. Then deliver it later, with the concrete fact: "risposta" must add a number, a name, a price or a limit that the promise does not say. Never promise what ARTICLE does not contain. Copy that sentence, word for word, into "promessa"; copy into "risposta" the exact words of a LATER scene's "voce" (at least 3 words, inside one sentence) that give the answer. One promise only.
- Keep every scene moving: no scene repeats what an earlier scene already said.
- PROOF FIRST. Prefer scenes that show evidence: "barre" (2 to 4 values with the same unit), "punteggio" (X of Y), "prezzi" (prices), "duello" (a product answering a named rival), "schema" (how it works, step by step). When ARTICLE states a limit, a catch or what is not included, give it its own scene ("punti" titled "Limits", or the "nota" of "prezzi"): never hide it, never invent one.
- Use "numero", "numeri", "lista", "confronto", "punteggio", "prezzi", "duello", "schema" or "mappa" only when ARTICLE really has that kind of content ("mappa": ARTICLE names the cities or countries); otherwise "punti".
- "voce" is what the narrator says during the scene: 1 to 3 short spoken sentences (6 to 45 words, never more than 50), plain English, numbers written as digits. All scenes together: 110 to 190 words.
- Everything shown on screen ("dati") must also be said in that scene's "voce", in the same order. Show about one on-screen item for every 12 to 15 spoken words: a long voice needs more items, or split it into two scenes.
- "quando" (optional, inside dati): for each piece, the exact word of "voce" at which it should appear, e.g. {"etichetta": "day"}.
- "etichetta": a 1-3 word label for the scene, shown small at the top (e.g. "The number", "What's inside").
Return JSON: {"promessa": "...", "risposta": "...", "scene": [{"stampo": "...", "etichetta": "...", "voce": "...", "dati": {...}}]}${bloccoFissi(fissi)}` },
      { role: 'user', content: `ARTICLE:\nTitle: ${semplice(n.titolo)}\nDate: ${giorno(n.pubblicato)}\nSummary: ${semplice(n.descr)}\n${(n.paragrafi || []).map((p, i) => `Paragraph ${i + 1}: ${semplice(p)}`).join('\n')}\nWhy it matters: ${(n.perche || []).map(semplice).join(' ')}\nSources: ${(n.fonti || []).map((f) => f.nome).join(', ')}` },
  ];
  // ogni tentativo riceve i problemi del precedente. 26/10/2026: 5 tentativi invece di 3, ora che c'è Groq come riserva
  // (con il solo tetto di Workers AI i tentativi erano pochi e i piani finivano scartati)
  for (let tentativo = 1; tentativo <= 5 && !migliore?.completo; tentativo++) {
    try {
      const grezzo = await chiedi(domanda, { json: true, max: 1800, scopo: 'video', giro: tentativo - 1 });
      grezzi.push(grezzo);
      const c = controllaPiano(grezzo, n, fissi);
      problemi.push(...c.problemi.map((p) => `tentativo ${tentativo}: ${p}`));
      // il migliore: completo, poi accettabile, poi con meno scene perse, poi più parole
      // 30/12/2026: un piano non accettabile si misura da quanto ne resta, non da quanto si è tolto. Il 24/12 (Rustyard) un piano
      // con 1 scena e nessuna tolta ha battuto due piani con 3 scene e 87-100 parole: è uscito il video di riserva
      const voto = (x) => [x.completo ? 1 : 0, x.ok ? 1 : 0, quasiBuono(x) ? 1 : 0, x.ok ? -x.tolte : x.scene.length, x.promessa ? 1 : 0, x.totale];
      const meglio = (a, b) => { const va = voto(a), vb = voto(b); for (let i = 0; i < va.length; i++) if (va[i] !== vb[i]) return va[i] > vb[i]; return false; };
      if (!migliore || meglio(c, migliore)) migliore = c;
      // resta solo l'ultimo giro di correzioni: con tutti i precedenti la domanda superava gli 8.000 token al minuto di Groq
      if (!c.completo) domanda.splice(2, domanda.length - 2, { role: 'assistant', content: JSON.stringify(grezzo) }, { role: 'user', content: `Problems found by the checker:\n- ${c.problemi.join('\n- ')}\nFix them and return the whole JSON again. Remember: 4 to 6 scenes, 110 to 190 words in total, respect every max length and item count, only facts from ARTICLE.` });
    } catch (e) {
      problemi.push(`tentativo ${tentativo}: nessun modello ha risposto (${e.message})`);
      // quota finita o chiave sbagliata: inutile riprovare; JSON rotto: si riprova. 12/11/2026: col 429 di Workers e il JSON
      // rotto di Groq nello stesso messaggio si usciva al secondo tentativo (piano di riserva): ora si esce solo se nessuno
      // scrittore ha dato una risposta da correggere
      if (fermaTentativi(e.message)) break;
    }
  }
  // un piano quasi buono (almeno 3 scene e 45 parole, tutte controllate) è meglio della riserva, che mostra solo i titoli
  const ok = !!migliore?.ok || (!!migliore && quasiBuono(migliore));
  if (ok && !migliore.ok) problemi.push(`piano del modello quasi buono usato lo stesso (${migliore.scene.length} scene, ${migliore.totale} parole)`);
  let scene = ok ? migliore.scene : pianoDiRiserva(n);
  // 14/11/2026: l'apertura e le frasi di trasparenza della guida le mette il codice, anche nel piano di riserva
  if (fissi) {
    const r = conFissi(scene, { apertura: semplice(fissi.apertura), obbligatorie: fissi.obbligatorie.map(semplice), tutte: [...fissi.obbligatorie, ...fissi.obbligatorieBreve].map(semplice) });
    scene = r.scene;
    if (fissi.apertura || r.inserite.length) problemi.push(`testi fissi: ${fissi.apertura ? 'apertura della guida messa in testa' : 'apertura del modello'}${r.inserite.length ? `; frasi aggiunte dal codice perché il piano non le aveva: ${r.inserite.map((x) => `«${x}»`).join(' ')}` : ''}`);
  }
  const copertina = Math.max(0, scene.findIndex((s) => s.stampo === 'numero' || s.stampo === 'numeri'));
  return { notizia: n.nome, riserva: !ok, problemi, copertina, ...(fissi ? { fissi } : {}), ...(ok && migliore.promessa ? { promessa: migliore.promessa } : {}), scene: [...scene, { stampo: 'chiusura', etichetta: 'FreeLLMArena' }], grezzi };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const [fileNotizia, out] = process.argv.slice(2);
  const piano = await pianoPer(JSON.parse(fs.readFileSync(fileNotizia, 'utf8')));
  fs.writeFileSync(out, JSON.stringify(piano, null, 1));
  if (piano.problemi.length) console.log(`Problemi del piano:\n- ${piano.problemi.join('\n- ')}`);
  console.log(`Piano ${piano.riserva ? 'DI RISERVA' : `scritto da ${ultimoScrittore || "?"}`}: ${piano.scene.map((s) => s.stampo).join(' → ')}`);
}
