// Titolo YouTube di un video di skill: «nome: cosa fa». Ordine di Marco del 5/12/2026: i titoli fatti solo di
// «nome: Agent Skill» non dicono niente a chi cerca. Modulo senza dipendenze, così lo usano sia script/skill/video.mjs
// (che fa il video) sia script/video-hf/controlla-release.mjs (che ricontrolla ogni release prima che n8n la carichi).

// «When the user wants to write or judge ad creative, or asks which ad…» → «Write or judge ad creative».
// Molte skill di marketing descrivono QUANDO usarle invece di COSA fanno: la parte dopo «wants» è il cosa.
export function cosaFa(descr) {
  const prima = String(descr || '').split(/(?<=[.!?])\s+/)[0].replace(/[.!?]+$/, '').replace(/\s+/g, ' ').trim();
  const quando = prima.match(/^(?:When|Use (?:this(?: skill)? )?when) (?:the |a |your )?(?:user|you) (?:wants?|needs?|asks?)(?: to)? (.+)$/i);
  let cosa = quando ? quando[1].split(/,? or (?:asks|wants|needs)\b|:\s| \(|; /)[0].replace(/,\s*$/, '').trim() : prima;
  // «Router for all Remotion skills» (13/12/2026): una skill che smista alle altre è un indice
  const router = cosa.match(/^Router for (?:the )?(.+)$/i);
  if (router) cosa = `Index of ${router[1]}`;
  // «GATEWAY — load FIRST before composing any HyperFrames animation or video» (28/12/2026): says when to load it, not what it is
  const guida = cosa.match(/^(?:[A-Z]+\s*[—–-]\s*)?(?:load|read|use) (?:this )?first before \w+ing (?:any |a |an |the |every )?(.+)$/i);
  if (guida) cosa = `Guide to ${guida[1]}`;
  if (/^(?:When |Use (?:this|when|it)|You |Your |This skill)/i.test(cosa)) return '';
  return cosa ? cosa[0].toUpperCase() + cosa.slice(1) : '';
}

export function titoliSkill(card) {
  if (card.tipo !== 'skill') return [card.titolo, card.name];
  const cosa = cosaFa(card.descr);
  const buona = cosa && cosa.toLowerCase() !== String(card.name).toLowerCase();
  // una versione più corta, a parola intera, quando la frase intera non sta in 60 caratteri
  const parole = cosa.split(' '), corta = [];
  for (const w of parole) { if (`${card.name}: ${[...corta, w].join(' ')}`.length > 60) break; corta.push(w); }
  while (corta.length && /^(?:a|an|the|of|to|in|on|for|and|or|with|by|from|using|instead|into|across|via|than|that|which|such|as|any|every|each|all|your|their|its|this|these|is|are|before|after|when|while|if|-|–)$/i.test(corta.at(-1))) corta.pop();
  // solo a una pausa naturale: dopo una virgola o prima di una parola che apre una parte nuova («or», «with», «for»…)
  const dopo = parole[corta.length] || '';
  const pausa = /[,;:]$/.test(corta.at(-1) || '') || /^(?:or|and|with|for|to|in|on|from|using|via|-|–)$/i.test(dopo);
  const taglio = corta.length >= 2 && corta.length < parole.length && pausa ? [`${card.name}: ${corta.join(' ').replace(/[,;:]$/, '')}`] : [];
  // ultima scelta prima di «nome: Agent Skill»: la frase tagliata a parola intera anche senza pausa (almeno 2 parole)
  // se dentro c'è una virgola si taglia lì («Installs Elements, reusable video» → «Installs Elements»)
  const virgola = corta.findIndex((w, i) => i >= 1 && /,$/.test(w));
  const pezzo = virgola >= 1 ? corta.slice(0, virgola + 1) : corta;
  const aParola = pezzo.length >= 2 && corta.length < parole.length ? [`${card.name}: ${pezzo.join(' ').replace(/[,;:]$/, '')}`] : [];
  return [...(buona ? [`${card.name}: ${cosa} | Agent Skill`, `${card.name}: ${cosa}`, ...taglio, ...aParola] : []), card.titolo, card.name];
}

// «referrals: Agent Skill», «referrals: Agent Skill #Shorts»: il titolo che non dice cosa fa la skill
export const titoloVuoto = (t) => /^[^:]{1,80}:\s*Agent Skills?(?:\s*#Shorts?)?\s*$/i.test(String(t || '').trim());
