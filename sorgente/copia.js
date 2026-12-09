// Tasto «Copy» delle pagine guida (9/12/2026): copia il comando del riquadro; se il browser non lo permette, lo seleziona.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.guida button[data-copy-from]');
  if (!b) return;
  const da = document.getElementById(b.getAttribute('data-copy-from'));
  if (!da) return;
  const etichetta = b.dataset.etichetta || (b.dataset.etichetta = b.textContent);
  const fine = (ok) => { b.textContent = ok ? 'Copied' : 'Selected'; setTimeout(() => { b.textContent = etichetta; }, 1800); };
  const seleziona = () => {
    try { const r = document.createRange(); r.selectNodeContents(da); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch { /* niente */ }
    fine(false);
  };
  try {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(da.textContent).then(() => fine(true), seleziona);
    else seleziona();
  } catch { seleziona(); }
});
