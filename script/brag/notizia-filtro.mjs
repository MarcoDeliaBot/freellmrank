// Quali notizie diventano video (Marco, 24/11/2026). Dati del canale: le notizie sulle aziende (soldi raccolti, borsa,
// dirigenti, accordi) fanno 1-4 visualizzazioni, i video sui modelli aperti 90-919. Una notizia sulle aziende senza un
// modello o uno strumento da usare gratis resta sul sito come articolo, ma non diventa più un video.
// Il resto (modelli, strumenti, ricerca, hardware) restava come prima: dal 5/12/2026 vedi diventaVideo.

// notizia «sulle aziende»: tema Business o Policy, oppure parole di soldi, borsa, dirigenti, accordi nel titolo
const AZIENDA = /\b(rais(es|ed|ing)|funding|fundrais\w*|valuation|valued at|series [a-f]|seed round|ipo|initial public offering|stock|shares|share price|nasdaq|nyse|investors?|investment|invests?|acquir\w*|acquisition|merger|merges?|buys?|deal|partnership|partners with|teams up|agreement|contract|ceo|cfo|cto|chief \w+ officer|executive|appoint\w*|hires?|steps down|resign\w*|reinstat\w*|lawsuit|sues|antitrust|revenue|arr|earnings|profit|layoffs?|showcases?)\b/i;
// qualcosa da usare gratis: «free», pesi o codice aperti, Hugging Face, GitHub
// 5/12/2026: anche col trattino che non va a capo (U+2011) dei titoli scritti dal modello: «open‑weight» non passava
const USABILE = /\b(free|open[-\u2010\u2011 ]source[sd]?|open[-\u2010\u2011 ]weights?|open models?|hugging ?face|github|apache[-\u2010\u2011 ]2|mit licen[sc]e|downloadable|run (it )?locally)\b/i;
const FONTE_USABILE = /(huggingface\.co|github\.com)\//i;

export const aziendale = (n) => /^(business|policy)$/i.test(String(n.tema || '')) || AZIENDA.test(String(n.titolo || ''));
// solo titolo e descrizione: nei paragrafi «GitHub» o «free» compaiono anche per caso («Linear hits $100M ARR»)
export const usabile = (n) => USABILE.test(`${n.titolo || ''} ${n.descr || ''}`) || (n.fonti || []).some((f) => FONTE_USABILE.test(String(f.url || '')));
// 5/12/2026 (Marco: «correggili»): il 4-5/12 uscirono come video notizie senza niente di gratis da usare (Gemini 4 Live
// Translate, MiniMax M4 a pagamento, Meta MemRSI solo ricerca): 1-4 visualizzazioni e pubblico sbagliato. La nostra posizione è
// «AI gratis, provata davvero» (skill video-virali, punto 3): ora diventa video solo una notizia con qualcosa da usare gratis.
// Le altre restano articoli sul sito. Misura sulle notizie dal 28/11 al 5/12: da 54 a 41 video possibili.
// 10/12/2026: «video»: false nella notizia = solo articolo (es. la morte dell'autore di Heretic: niente video su un lutto)
export const diventaVideo = (n) => n.video !== false && usabile(n);
