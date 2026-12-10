// Pagina /uncensored-models (10/12/2026): filtro per memoria della scheda video e per tipo, ricerca, tasto «Copy».
// Senza JS si vedono tutte le schede.
const carte = [...document.querySelectorAll('.unc-carta')];
const conta = document.getElementById('radar-conta');
const tastiScheda = [...document.querySelectorAll('.radar-filtri button[data-scheda]')];
const tastiTipo = [...document.querySelectorAll('.radar-filtri button[data-ragiona]')];
const cerca = document.querySelector('.radar-cerca');
const tastiModo = [...document.querySelectorAll('.radar-filtri button[data-modo]')];
// modo «solo» (10/12/2026, Marco): solo i modelli che richiedono proprio la scheda scelta, non quelli che entrano anche in una più piccola
const filtro = { scheda: '', ragiona: '', modo: '' };

const aggiorna = () => {
  for (const b of tastiScheda) {
    if (!b.dataset.scheda) continue;
    const n = filtro.modo === 'solo' ? b.dataset.solo : b.dataset.tutti;
    const el = b.querySelector('.unc-n'); if (el) el.textContent = n;
    b.style.display = filtro.modo === 'solo' && n === '0' ? 'none' : ''; // scheda senza modelli propri (oggi 32 GB): niente tasto vuoto
  }
  if (filtro.scheda && tastiScheda.find((b) => b.dataset.scheda === filtro.scheda)?.style.display === 'none') tastiScheda[0].click();
  const q = (cerca?.value || '').trim().toLowerCase();
  const max = Number(filtro.scheda);
  let n = 0;
  for (const c of carte) {
    const s = Number(c.dataset.scheda);
    const min = Number(c.dataset.min || c.dataset.scheda); // MoE: gira anche su schede più piccole con esperti in RAM
    const ok = (!filtro.scheda || (c.dataset.scheda !== '' && (filtro.modo === 'solo' ? s === max : min <= max))) && (!filtro.ragiona || c.dataset.ragiona === filtro.ragiona) && (!q || c.dataset.testo.includes(q));
    c.style.display = ok ? '' : 'none';
    if (ok) n++;
  }
  if (conta) conta.textContent = `${n} ${n === 1 ? 'model' : 'models'} shown`;
};
const gruppo = (tasti, campo) => tasti.forEach((b) => b.addEventListener('click', () => {
  filtro[campo] = b.dataset[campo];
  tasti.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  aggiorna();
}));
gruppo(tastiScheda, 'scheda');
gruppo(tastiTipo, 'ragiona');
gruppo(tastiModo, 'modo');
cerca?.addEventListener('input', aggiorna);

document.addEventListener('click', async (e) => {
  const b = e.target.closest('.copia');
  if (!b) return;
  try {
    await navigator.clipboard.writeText(b.dataset.copia);
    b.textContent = 'Copied';
  } catch {
    b.textContent = 'Select and copy';
  }
  setTimeout(() => { b.textContent = 'Copy'; }, 1500);
});
