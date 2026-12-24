// /arena/leaderboard: chiede la classifica di tutti i voti e mostra anche quella personale.
import { tabella, mostraMia } from './arena-mia.mjs';
import { t, indirizzo } from './testi.mjs';

const NOMI = JSON.parse(document.getElementById('arena-nomi').textContent);
// modelli che non si possono più provare: compaiono solo se hanno già dei voti
const SPENTI = JSON.parse(document.getElementById('arena-spenti')?.textContent || '[]');
const $ = (id) => document.getElementById(id);
mostraMia(NOMI);

fetch('/api/arena/ranking').then((r) => r.json()).then((d) => {
  $('al-voti').textContent = d.voti;
  const sopra = d.modelli.filter((m) => m.voti >= d.soglia);
  const sotto = d.modelli.filter((m) => m.voti < d.soglia);
  // anche i modelli dell'arena che non hanno ancora nessun voto
  for (const id of Object.keys(NOMI)) if (!SPENTI.includes(id) && !d.modelli.some((m) => m.id === id)) sotto.push({ id, punteggio: 1000, ic: null, voti: 0, vinte: 0, perse: 0, pari: 0 });
  $('al-classifica').innerHTML = sopra.length
    ? `<div class="tw">${tabella(sopra, NOMI)}</div>`
    : `<p class="small muted">${t('nessunoSoglia', { n: d.soglia, link: indirizzo('/arena.html') })}</p>`;
  $('al-raccolta').innerHTML = `<div class="tw">${tabella(sotto.sort((a, b) => b.voti - a.voti), NOMI)}</div>`;
}).catch(() => { $('al-classifica').innerHTML = `<p class="small muted">${t('votiNonCaricati')}</p>`; });
