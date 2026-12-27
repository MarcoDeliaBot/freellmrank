# Stampi dei video — contratto

Decisione di Marco, 24/10/2026: i video delle notizie nello stile della prova DeepInfer
(`video/videos/deepinfer-explained/`, solo in locale) devono essere fatti ogni giorno da n8n sui computer di
GitHub, senza Claude, gratis. Uno **stampo** è una scena HyperFrames disegnata e animata una volta per tutte; il
**piano** del video (scritto da Workers AI e controllato in codice, `piano.mjs`) sceglie gli stampi e riempie i
buchi; `monta.mjs` fa voce, tempi, sottotitoli e MP4.

## Un modulo stampo: `stampi/<nome>.mjs`

```js
import { C, scena, s3, esc, misura, attacchi } from '../base.mjs';
export default {
  nome: 'numero',                     // = nome del file
  descrizione: '...',                 // una riga in inglese per il modello che scrive il piano: quando usarlo
  schema: '{ "valore": "...", ... }', // i campi di «dati», in inglese, con i limiti di lunghezza: va nel prompt
  valida(dati) { return [/* problemi in italiano; vuoto = va bene */]; },
  parole(dati) { return attacchi(dati, [['chiave', testoDelPezzo], ...]); }, // NELL'ORDINE in cui la voce li nomina
  html({ id, px, dati, durata, t, etichetta, numero }) { return scena({ id, px, durata, etichetta, numero, css, corpo, anima }); },
};
```

- `t(chiave, riserva)`: secondi (dall'inizio della scena) in cui la voce nomina il pezzo; se la parola non si trova,
  `riserva`. Ogni pezzo deve avere una riserva sensata (pezzi distribuiti sulla durata, mai tutti all'inizio).
- `px`: prefisso obbligatorio di **ogni** classe e id dello stampo (es. `s3-`); due scene dello stesso stampo stanno
  nello stesso video. In JS si cerca solo con `q('#'+...)` / `qa('.'+...)` dati da `scena()`.
- `valida()` deve rifiutare tutto ciò che romperebbe l'impaginazione (testi troppo lunghi, numero di voci fuori dai
  limiti, valori non numerici dove serve un numero). Il piano scartato torna a una scena di riserva: meglio scartare.
- `fatti(dati, notizia)` (facoltativo, 29/10/2026): problemi di fatto propri dello stampo, controllati da `piano.mjs` sul testo
  della notizia. Serve perché il controllo generale dei nomi salta i testi di una parola sola (es. «Hangzhou»).
- `dati.quando`: oggetto facoltativo `{ chiave: "parola della voce" }` scritto dal piano; `attacchi()` lo usa.

## Regole di disegno (dalla prova DeepInfer e da faceless-explainer)

- Colori solo da `C`. Dal 4/11/2026 sono i chiari di Claude dello Short Top 10 (prima: fondo verde scuro): fondo crema
  `fondo` che sfuma verso `pannello` in basso, pannelli `pannello`/`scuro`, testo `crema` quasi nero e `crema2` grigio,
  UN accento arancio `accento`; `marchio` è il verde del logo, solo per logo e «Arena». Per le scritte piccole meglio
  `crema2`: l'arancio piccolo sul crema si legge male. Niente rosso, niente gradienti viola/blu, niente ombre.
- Caratteri: «Source Serif 4» per titoli e numeri (`font-variant-numeric: tabular-nums` sulle cifre), «JetBrains Mono»
  per etichette, nomi tecnici, versioni. **Nessun testo sotto 28 px.** Dimensioni dei testi variabili decise con
  `misura()` (nel codice, mai nel browser).
- Tutto il contenuto sopra y = 860 (sotto ci sono i sottotitoli). Barra in alto già messa da `scena()` (y 56–110):
  a sinistra il logo con «FreeLLMArena», a destra etichetta e numero della scena (nella chiusura solo etichetta e numero).
- L'elemento principale occupa il 40–60% dello schermo: niente scene vuote con un gruppetto al centro.
- Movimento: entrate con `tl.fromTo` e curve lunghe (`power3.out`, `expo.out` per arrivi veloci); niente rimbalzi
  (`back`, `bounce`, `elastic`), niente `repeat`/`yoyo`, niente `Math.random`/`Date.now`, niente transizioni CSS,
  niente zoom o panoramiche lente sotto la scena. Ogni pezzo entra **quando la voce lo nomina** (`t(...)`); al tempo 0
  c'è solo ciò che la voce dice all'inizio. Finite le entrate, la scena sta ferma.
- Uscita: nessuna (solo la `chiusura` ha `ultima: true`).

## Gli stampi

| nome | quando | dati |
|---|---|---|
| `titolo` | apertura di ogni notizia | `{ "testo": "headline, max 60 chars", "evidenza": "2-3 words of testo to highlight", "sopra": "e.g. AI news · 24 October 2026, max 40" }` |
| `numero` | un numero che colpisce | `{ "valore": "155", "unita": "T", "etichetta": "tokens / day, max 24", "dettaglio": "on one cluster, max 24", "fonte": "DeepSeek reports, max 28", "timbro": "Open source, max 16" }` (dettaglio, fonte, timbro facoltativi) |
| `nome` | presentare un prodotto o modello | `{ "nome": "DeepInfer, max 18", "evidenza": "Infer (end of nome to color)", "sopra": "by DeepSeek, max 30", "etichette": ["max 34 chars", "... up to 3"] }` |
| `numeri` | 2 o 3 numeri insieme | `{ "titolo": "DeepSeek reports, max 32", "voci": [{ "valore": "96", "unita": "%", "etichetta": "max 26", "grafico": "barra|anello|linea|nessuno" }] }` (2–3 voci; `anello` solo con unita «%») |
| `lista` | cosa contiene / cosa serve | `{ "pannello": "deepinfer /, max 22", "blocchi": [{ "nome": "FlashMLA, max 14", "tipo": "kernel, max 12" }], "titoloLista": "To build, max 22", "righe": ["Linux", "GCC 13", "max 22 each, 1-5"], "alternative": [{ "testo": "CUDA 13", "nota": "NVIDIA" }] }` (blocchi 0–3, alternative 0–2) |
| `confronto` | due colonne: aperto/chiuso, prima/dopo, A/B | `{ "sinistra": { "titolo": "Open, max 16", "voci": ["max 28 each, 1-4"] }, "destra": { "titolo": "Closed", "voci": [...], "chiuso": true }, "conclusione": "max 70, optional", "evidenza": "words of conclusione to color" }` |
| `punti` | 2–4 punti chiave, notizie senza numeri | `{ "titolo": "What changed, max 32", "punti": ["max 60 chars each, 2-4"] }` |
| `mappa` | dove succede: sede di un laboratorio, lancio in un paese, data center (29/10/2026) | `{ "titolo": "Where it comes from, max 32", "luoghi": [{ "luogo": "un nome dell'elenco LUOGHI di stampi/mappa.mjs (o US, UK, EU, Bengaluru…)", "nome": "DeepSeek, max 18, facoltativo" }] (1–5), "rotte": false }` (con `rotte` archi dal primo luogo agli altri; spilli troppo vicini o etichette senza posto = scena scartata) |
| `chiusura` | sempre l'ultima | nessun dato, voce fissa |
| `cartello` | apertura «carta»: cartello di stop + parola o numero a tessere + coriandoli | `{ "segnale": "WAIT, max 8", "parola": "1,000, 2-6 chars, no spaces", "striscia": "questions in one go, max 26" }` |
| `scontrino` | scontrino che si stampa, 2-4 voci, totale cerchiato a mano | `{ "sopra": "max 24", "titolo": "max 22", "righe": ["max 22, 2-4"], "totale": { "nome": "max 10", "valore": "max 6" }, "nota": "max 16, optional" }` |
| `cartellino` | prezzo appeso che dondola + timbro | `{ "prezzo": "$0.10, max 7, with a digit", "sotto": "max 22", "timbro": "FREE, max 8", "timbroSopra": "max 10, optional" }` |
| `percorso` | sentiero tratteggiato con 2-5 tappe | `{ "titolo": "max 32", "tappe": ["max 10 each, 2-5"] }` |

## Stampi «carta» (12/11/2026)

Marco ha chiesto gli stampi coi movimenti del video EarnixLab iO2sNuzaCxU (cartello, scontrino, cartellino, percorso).
Usano `scena({ ..., carta: true })`: fondo di cartone con grana e colori fissi `CARTA` di `base.mjs` (non `C`), caratteri
«Inter» 700 per gli adesivi e «Caveat» per le note a mano (in `fonti/`). Eccezioni volute alle regole di sopra, solo per
questi stampi: entrate con rimbalzo (`back.out`), dondolio del cartellino, scatti della stampante (`steps`). Restano vietati
`repeat`/`yoyo` e `Math.random`: i coriandoli vengono da `coriandoli()` di `base.mjs`, con un seme fisso.

## Formato verticale (Short di YouTube) — dal 24/10/2026 sera

Marco: «li vorrei tutti così», anche gli Short. Ogni stampo deve funzionare in **due formati**:
`html({ ..., formato })` riceve `formato` = `'orizzontale'` (1920×1080, quello di sopra) o `'verticale'` (1080×1920).
`formatoDi(formato)` in `base.mjs` dà `{ W, H, fondo, capTop, capH, margine }`; passare `formato` a `scena()`.

Regole del verticale:
- Contenuto fra y = 150 (sotto la barra) e y = **1180**; sotto ci sono i sottotitoli (1220–1420) e poi i pulsanti di
  YouTube: niente contenuto sotto 1180. Margini laterali 72 px.
- Impaginazione **impilata**, mai affiancata: le colonne diventano righe, le schede una sotto l'altra, griglie 1×N.
- Testi più grandi e righe più corte: un telefono legge male sotto i 40 px; minimo assoluto 32 px.
- L'elemento principale occupa la parte alta-centrale (centro a circa y = 650).
- `valida(dati)` vale per entrambi i formati: se una cosa non entra in verticale (es. troppe voci), `valida` la rifiuta
  oppure lo stampo la impagina in modo che entri. Mai testo tagliato.
- Stessi movimenti, stessi tempi `t(...)`.

## Lo stampo `barre`

Per classifiche, memoria e velocità (video della settimana, dei modelli, delle schede video):
`{ "titolo": "max 40", "sotto": "riga piccola facoltativa, max 50", "voci": [{ "nome": "max 28", "valore": 1491, "testo": "testo mostrato a destra, es. 1491 o 6 GB o 49 tok/s, max 12", "nota": "facoltativa, max 34", "segno": "si|no|" }] (2-10 voci), "riferimento": { "nome": "max 28", "valore": 1532, "testo": "max 12" } (facoltativo: linea tratteggiata, es. il miglior modello a pagamento), "scala": { "da": 1400 } (facoltativo: dove parte l'asse; senza, da 0), "evidenza": 0 }`
Le barre crescono una dopo l'altra (lunghezza proporzionale a `valore` sulla scala), la voce `evidenza` (indice) in
accento, le altre in pannello; `segno` mostra ✓ o ✕ accanto al nome. Parole di attacco: titolo, poi ogni voce nell'ordine.

## Testi fissi delle guide (14/11/2026)

Una guida (`contenuti/video-guide/*.json`, lanciata dal workflow con `inputs.guide`) può avere il campo facoltativo `fissi`. Titolo, prima
frase e frasi di trasparenza vengono allora dal file della guida: il codice le mette nel video e le controlla, il modello non le riscrive.
Senza `fissi` (notizie, skill, tutorial, le altre guide) non cambia niente. Perché: nella corsa 43579848323 il modello aveva scritto
«FreeDuet runs eleven AI assistants locally for free» (titolo e apertura), non aveva mai pronunciato «made by the same author as FreeLLMArena»
e nello Short mancava che serve un abbonamento Claude a pagamento.

```json
"fissi": {
 "titolo": "titolo del video lungo, usato così com'è; lo Short ha lo stesso + « #Shorts» (al massimo 92 caratteri)",
 "apertura": "la prima frase pronunciata, nel video lungo e nello Short (una frase sola)",
 "obbligatorie": ["frasi da pronunciare parola per parola nel video lungo, una frase l'una"],
 "obbligatorieBreve": ["lo stesso per lo Short; se manca vale «obbligatorie»"],
 "rigaDescrizione": "una riga che deve stare nella descrizione di YouTube, del video lungo e dello Short",
 "vietate": ["frasi che non devono comparire in titolo, descrizione e voce; maiuscole e minuscole non contano"]
}
```

Dove entrano (tutti i campi sono facoltativi, ma un campo con un errore di battitura ferma la guida):

| campo | chi lo applica | come |
|---|---|---|
| `titolo` | `brag/titoli-yt.mjs` `metaYoutube` | vince sul titolo del modello; lo Short è `titolo + " #Shorts"` (`brag/notizia.mjs`) |
| `rigaDescrizione` | `metaYoutube` e lo Short in `brag/notizia.mjs` | seconda riga della descrizione, subito sotto la prima frase (i capitoli di YouTube vengono dopo) |
| `apertura` | `piano.mjs` e `breve.mjs`, con `conFissi` di `fissi.mjs` | sostituisce la prima frase della prima scena; vale anche nel piano di riserva; il controllo del gancio non si fa (la frase è fissa) |
| `obbligatorie` / `obbligatorieBreve` | `conFissi` | il modello le riceve nel prompt; quelle che nel piano non ci sono le mette il codice subito dopo l'apertura; lo Short ha la sua lista |
| `vietate` | `piano.mjs` (`controllaPiano`), `metaYoutube`, `notizia.mjs` | una scena con la frase nella voce o sullo schermo si toglie e il modello riprova; titolo, domanda, apertura e tag proposti dal modello con la frase si scartano |

Il controllo finale (`node script/video-hf/fissi.mjs <guida.json> <lungo|breve> <info.json> <video.srt>`, nel workflow dopo lo Short e prima di ogni
`gh release create`) legge i file veri che vanno in release: titolo e descrizione del `.json`, parlato del `.srt`. Esce con 1, con un messaggio in
italiano per ogni problema, se il titolo non è quello fisso, la riga manca dalla descrizione, il parlato non comincia con l'apertura, una frase
obbligatoria non è pronunciata o una frase vietata compare in titolo, descrizione o parlato. Allora la corsa si ferma e di quella guida non esce
nessun video (nemmeno in `prova`). Le frasi si confrontano per parole intere, senza badare a maiuscole e punteggiatura: una frase obbligatoria può
stare dentro una frase più lunga («…paid Claude subscription; there is no API key»), ma le sue parole devono esserci tutte, in quell'ordine.
La chiusura fissa del canale («Follow FreeLLMArena for free AI news every day») non conta fra le frasi vietate: promuove il canale, non la guida.

Attenzione: il `scene[].voce` del `.json` di un video (`notizia.mjs`) è il copione della vecchia registrazione (`registra.py`, riserva dello
Short), non quello pronunciato. Ciò che si sente è il `voce` del piano (`piano.mjs`) e il `.srt` ne ha lo stesso testo.

## Provare uno stampo

```bash
export PATH="/c/Users/Marco/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.0.2-full_build/bin:$PATH"
export HYPERFRAMES_PYTHON="C:\Users\Marco\AppData\Local\Programs\Python\Python311\python.exe"
node script/video-hf/monta.mjs <piano.json> <cartella-nuova>
```

Piano di prova: `{ "scene": [{ "stampo": "numero", "etichetta": "The number", "voce": "...", "dati": { ... } }], "copertina": 0 }`.
Per il verticale aggiungere `"formato": "verticale"` al piano.
Poi guardare i fotogrammi (ffmpeg `-ss <t> -frames:v 1`) a metà e alla fine di ogni entrata.

## Tema «crema» degli Short (13/12/2026)

Marco: «Sì, adotta lo stile crema negli Short», dopo l'analisi dello Short YouTube N2gGOdaR3E4 (schede di interfaccia
disegnate in codice, colori pieni, carattere grassissimo). `monta.mjs` chiama `usaTema(temaDi(piano))` prima delle scene:
ogni piano `formato: "verticale"` è crema, salvo `tema: "classico"`; i video orizzontali restano classici.

- Colori `CREMA` di `base.mjs` (misurati sui pixel): fondo `#F6F6EF` piatto, testo `#171717`, accento verde `#05917E`
  (noi), `rivale` arancio `#DF7D54`, `giallo` `#F6CE58`, pannelli bianchi `#FFFFFF`. `usaTema` riscrive `C`, quindi gli
  stampi non cambiano: un pannello `background: #ffffff` prende da solo l'ombra morbida `OMBRA_CREMA`.
- Caratteri: nel tema crema «Source Serif 4» punta a Inter 800 (pesi 200-499) e Inter 900 (500-900), con `size-adjust`
  per occupare la stessa larghezza del serif: `misura()` e le dimensioni fisse degli stampi restano giuste.
- Gli stampi «carta» tengono gli adesivi ma prendono il fondo crema.
- Sottotitoli: pillola bianca senza bordo con ombra, Inter 800, parola detta in verde (niente riquadro colorato).
- Uno stampo nuovo che vuole un colore del rivale usa `TEMA.nome === 'crema' ? C.rivale : <colore classico>`.

### Crema v2 «documento con le prove» (20/12/2026)

Marco: lo Short YouTube azhlrhqlZfw (stesso canale) è «1000 volte meglio». Analisi in `C:\Users\Marco\prove\rev-short-azhl\`,
ricetta completa nella skill `stile-crema-short`. Cosa cambia qui:

- `CREMA`: fondo `#F6F1EA`, verde `#0A906B`, rivale arancio `#D68246`, secondo rivale `blu` `#537BB6`, binari `scuro` `#E5E3D7`,
  rosso `#C9433A`; nuovi `verdeChiaro`, `rivaleChiaro`, `bluChiaro` (fondi delle schede) e `nomeCanale`.
- In alto a sinistra solo il nome del canale `CANALE` (`@FreeLLMArena`, Inter 700 32 px, grigio), fermo fra una scena e l'altra
  (sta nel fondo della scena, non si dissolve). Niente logo, etichetta e numero della scena.
- Ogni scena entra ed esce in dissolvenza di 0,3 s (cambio sezione dell'originale): nessun taglio netto.
- **Niente sottotitoli sullo schermo**: la voce porta il testo, lo schermo le prove. Il `.srt` si scrive lo stesso (YouTube,
  `fissi.mjs`). `piano.sottotitoli: true` li rimette.
- Bit resta (è il personaggio del canale).
- Barre grandi e fonte evidenziata: fatte con la v3 (sotto). Ancora da fare: schede grandi con contatore, terminale.

### Crema v3 (23/12/2026)

Marco: «SI» all'analisi dello Short YouTube -Tfa4dU_3qM (stesso autore). Vale per gli Short, salvo dove detto.

- **Mai schermo vuoto.** Il titolo o il primo pezzo è sullo schermo dall'inizio della scena. `monta.mjs` porta a 0,25 s il primo pezzo
  se la sua parola arriva dopo 0,6 s; uno stampo che ha già un titolo o una scheda dall'inizio dichiara `subito: true`.
  `vuoto.mjs` guarda i fotogrammi del video finito e scrive `::warning::Schermo vuoto nello Short` oltre 1 s (avviso, non blocco).
  Perché: il 23/12 lo Short di Isaac Sim ha tenuto circa 3 secondi di fondo con il solo Bit.
- **Durata:** Short di notizie 35-45 s (`MAX_PAROLE_NOTIZIA` = 76 parole, `corto.mjs`). Gli altri restano a 44 parole. `breve.mjs` passa
  tutte le scene; `accorcia()` tiene apertura, pagina della fonte (`tieni`) e le prove più forti nell'ordine `FORZA`. Le guide con testi
  fissi restano come prima.
- **Promessa mantenuta (25/12/2026, Marco: «Sì, applicale»):** il piano porta `promessa` { frase, risposta }, copiate parola per parola
  dalle voci e controllate da `promessa.mjs`. Nello Short la frase si dice sopra la pagina della fonte (al posto di «Here is the
  official page.») e la scena con la risposta va per ultima, prima della chiusura: non si toglie e non si taglia prima della risposta.
  La risposta deve aggiungere un fatto (una cifra o almeno due parole piene) che la promessa non dice. La foto con la frase generica
  («And this is the picture that comes with it.») non entra nello Short se c'è già la pagina della fonte.
  Senza promessa la pagina annuncia la scena dopo («Now look at the numbers.»). Una sola attesa per Short. Il video lungo non cambia.
- **Chiusura:** al massimo 8 parole; «Link in bio» è scritto, non detto. Il pulsante SUBSCRIBE sta nella scena: la fascia scura di
  `iscrizione.mjs` resta solo per gli Short che non finiscono con `chiusura` (copriva Bit).
- **Fonte come prova:** `foto-pagina.py` trova le righe del titolo della pagina; `immagine` mette la pillola «SOURCE · NOME» e passa
  l'evidenziatore. In `dati`: `pillola` (max 34), `evidenze` [{ x, y, w, h, colore: "verde|blu" }] in frazioni 0-1 della foto.
- **Spazio:** senza sottotitoli il contenuto dei nuovi stampi arriva a y 1390 (Bit comincia a 1440).
- **Barre grandi:** `barre` nello Short con al massimo 4 voci, senza riferimento, scala o segni. Con le percentuali la barra piena è 100%.

Stampi nuovi (nei due formati; la colonna comune da 860 px è in `tavola.mjs`):

| nome | quando | dati |
|---|---|---|
| `punteggio` | X su Y (benchmark vinti, compiti riusciti) | `{ "titolo": "max 26", "fatti": "40", "totale": "50", "conclusione": "max 34", "fonte": "max 34, facoltativa" }`; fatti e totale sono TESTI, così il controllo dei fatti li vede |
| `schema` | come funziona, 2-4 pezzi in ordine | `{ "titolo": "max 26", "nodi": [{ "nome": "max 22", "nota": "max 38, facoltativa" }] }` |
| `prezzi` | 1-4 prezzi | `{ "titolo": "max 26", "righe": [{ "nome": "max 18", "prezzo": "max 9, cifra o Free", "unita": "max 14", "spento": false }], "nota": "max 60: cosa non è compreso" }` |
| `duello` | un prodotto risponde a un rivale | `{ "prima": { "nome": "max 20", "sopra": "max 30" }, "dopo": { ... }, "distanza": "48 hours later, max 22" }` |

Il pezzo con chiave `titolo` compare sempre entro 0,6 s (`aggancia.mjs`), nei due formati: uno stampo non deve far aspettare il titolo alla
voce. Il 23/12 la corsa di prova 51326443999 aveva 9 s vuoti per questo, segnalati da `vuoto.mjs`.

### Il video si ripara da solo (23/12/2026)

Marco: «deve fare da solo». Dentro la corsa, senza chiavi nuove e senza approvazioni:
- **schermo vuoto** (Short): `monta.mjs` rifà il video coi pezzi della scena subito (`subitoTutto`); se resta vuota toglie la scena. Massimo due volte;
- **piano debole o JSON rotto**: `bozze.mjs` passa a Qwen 3.8 27B e gpt-oss-20b (gratuiti, stessa GROQ_KEY, quota per modello), solo con scopo
  `video`; a ogni tentativo comincia dallo scrittore successivo.

Negli Short crema la prima prova di ogni scena compare entro 1,2 s (`primaProva` in `aggancia.mjs`), tranne in `barre`: titolo o scheda da soli
per 3-4 secondi sembrano un errore, e `vuoto.mjs` non li vede.

### Crema v4 (27/12/2026): lo stile di tutti i video

Marco: «usa questo stile ovunque, comunica a tutti quanti che bisogna utilizzare questo stile, questo movimento». Prova approvata in
`C:\Users\Marco\prove\crema-v4-rifatto\`, ricetta nella skill `stile-crema-short`. Dove una regola qui sopra dice altro, vale questa.

- **Ovunque:** `temaDi` dà crema a Short e video lunghi; `tema: "classico"` lo spegne.
- **Colori:** fondo `#FAF9F5` con alone viola (`ALONE_CREMA`), un solo viola `#6C43F5` per la cosa importante, schede bianche con ombra viola.
- **Grandezza:** negli Short la cosa importante occupa 960 px su 1080. `grandi-v4.mjs` ridisegna titolo, punti, lista, numeri, numero,
  confronto e chiusura con gli stessi dati e gli stessi controlli; gli stampi con `tavola.mjs` si ingrandiscono da soli. Contenuto y 176-1262.
- **Movimento:** `base.mjs` (MOTO) porta le entrate brevi a 0,6-0,9 s con le curve `SP` (molla) e `SM` (frena). La scena si mette a fuoco
  entrando e si avvicina uscendo. Uno stampo nuovo può scrivere `ease: SM` o `ease: SP`, ma solo se si disegna nella crema.
- **Flash:** `flash.mjs`, a ogni cambio di scena, sopra tutto.
- **Suoni:** `suoni.py`, uno per movimento (`eventi()` in `flash.mjs`). Negli Short niente musica; nei lunghi resta bassa.
- **Sottotitoli:** 1-3 parole in un'etichetta scura; il numero resta con la sua unità. Spenti nei tutorial Short.
- **Fluidità e volume:** Short a 60 fotogrammi al secondo (tutorial 30), volume finale -15 LUFS.
- Dentro `style="…"` i nomi dei caratteri vanno con gli apici semplici.
