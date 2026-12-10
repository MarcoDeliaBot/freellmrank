// Pagina /uncensored-models (10/12/2026): filtro per memoria della scheda video e per tipo, ricerca, tasto «Copy».
// Senza JS si vedono tutte le schede.
const carte = [...document.querySelectorAll('.unc-carta')];
const conta = document.getElementById('radar-conta');
const tastiScheda = [...document.querySelectorAll('.radar-filtri button[data-scheda]')];
const tastiTipo = [...document.querySelectorAll('.radar-filtri button[data-ragiona]')];
const cerca = document.querySelector('.radar-cerca');
const filtro = { scheda: '', ragiona: '' };

const aggiorna = () => {
  const q = (cerca?.value || '').trim().toLowerCase();
  const max = Number(filtro.scheda);
  let n = 0;
  for (const c of carte) {
    const s = Number(c.dataset.scheda);
    const ok = (!filtro.scheda || (c.dataset.scheda !== '' && s <= max)) && (!filtro.ragiona || c.dataset.ragiona === filtro.ragiona) && (!q || c.dataset.testo.includes(q));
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
