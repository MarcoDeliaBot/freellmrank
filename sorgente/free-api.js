// Pagina /free-ai-api (6/12/2026): filtri per accesso e tipo di gratis, ricerca, tasto «Copy» degli indirizzi.
// Senza JS si vedono tutte le schede.
const schede = [...document.querySelectorAll('.radar-api')];
const conta = document.getElementById('radar-conta');
const tastiAccesso = [...document.querySelectorAll('.radar-filtri button[data-accesso]')];
const tastiGratis = [...document.querySelectorAll('.radar-filtri button[data-gratis]')];
const cerca = document.querySelector('.radar-cerca');
const filtro = { accesso: '', gratis: '' };

const aggiorna = () => {
  const q = (cerca?.value || '').trim().toLowerCase();
  let n = 0;
  for (const s of schede) {
    const ok = (!filtro.accesso || s.dataset.accesso === filtro.accesso) && (!filtro.gratis || s.dataset.gratis === filtro.gratis) && (!q || s.dataset.testo.includes(q));
    s.style.display = ok ? '' : 'none';
    if (ok) n++;
  }
  if (conta) conta.textContent = `${n} ${n === 1 ? 'API' : 'APIs'} shown`;
};
const gruppo = (tasti, campo) => tasti.forEach((b) => b.addEventListener('click', () => {
  filtro[campo] = b.dataset[campo];
  tasti.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  aggiorna();
}));
gruppo(tastiAccesso, 'accesso');
gruppo(tastiGratis, 'gratis');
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
