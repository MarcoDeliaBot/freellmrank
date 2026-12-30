// Niente pubblicità di siti e generatori per adulti nelle notizie automatiche (31/12/2026, sì di Marco).
// Fra il 19 e il 27/12 «GitHub trending» ha portato cinque repository per adulti, tre dei quali mandavano allo stesso
// sito: diventati articoli, e tre anche video e Short. Su 799 notizie passate il blocco ferma solo quelle cinque.
// Vale solo per progetti e modelli (GitHub, Hugging Face) e per i siti già visti: i giornali che parlano di leggi, cause o
// scelte dei laboratori su questi temi restano notizie. Un modello di testo «uncensored» resta: abbiamo una pagina apposta.
const SITI = /\b(aicompaniondesk|dchai\.in)\b/i;
const PROGETTO = /^https?:\/\/(www\.)?(github\.com|huggingface\.co)\//i;
const TERMINI = [
  /\bnsfw\b/i,
  /\b(porn\w*|hentai|xxx|erotic\w*|sexting|sexual roleplay)\b/i,
  /\b(nudes?|nudity|nudif\w*|undress\w*|deepnude)\b/i,
  /\bai[- ](girlfriends?|boyfriends?|waifus?)\b/i,
  /(\b18\s?\+|\badults?[- ]only\b|\bfor adults\b)/i,
  /\badult[- ](content|images?|videos?|photos?|api|chat\w*|ai|companions?|generators?|entertainment)\b/i,
  /\b(uncensored|unfiltered)\b.{0,40}\b(image|photo|picture|video|companion|art)s?\b/i,
];
// uno strumento che riconosce o filtra questi contenuti è un'altra cosa
const DIFESA = /\b(detect\w*|classif\w*|filter(s|ing)?|moderat\w*|safety|guard\w*|block(s|er|ing)|benchmark)\b/i;
const piano = (s) => String(s || '').replace(/[‐-―−]/g, '-').replace(/[-_/]+/g, (m) => (m.includes('/') ? ' / ' : '-'));
const quanti = (t) => TERMINI.filter((r) => r.test(t)).length;

// voce: { titolo, sommario, link, testo? }. Titolo e riassunto: basta un termine. Testo della pagina: ne servono 3 diversi,
// perché una scheda seria può scrivere «not for NSFW use» una volta. Restituisce il motivo, oppure null
export function perAdulti({ titolo, sommario, link, url, testo }) {
  const indirizzo = String(link || url || '');
  const testa = piano(`${titolo || ''} . ${sommario || ''} . ${indirizzo.replace(/^https?:\/\/[^/]+/, '')}`);
  if (SITI.test(`${testa} ${indirizzo} ${testo || ''}`)) return 'sito per adulti già visto';
  if (!PROGETTO.test(indirizzo) || DIFESA.test(testa)) return null;
  if (quanti(testa)) return 'titolo o descrizione per adulti';
  return testo && quanti(piano(testo)) >= 3 ? 'pagina per adulti' : null;
}
