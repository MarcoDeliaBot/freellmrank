// Che errore ha dato env.AI.run: serve a dire al visitatore la cosa giusta, non sempre «riprova fra un minuto».
// quota: finiti i 10.000 neurons gratis dell'account (4006; nella guida di Cloudflare è 3036)
// spento: modello tolto da Cloudflare (5028)
export function tipoErroreAI(e) {
  const m = String(e?.message || e || '');
  if (/^\D*(4006|3036)\b/.test(m) || /daily free allocation/i.test(m)) return 'quota';
  if (/^\D*5028\b/.test(m) || /was deprecated/i.test(m)) return 'spento';
  return 'altro';
}
// La guida di Cloudflare dice che la quota riparte a mezzanotte UTC. Misurato dal 20 al 24/12/2026: alle 00:40 e alle 04:39 UTC,
// con 0 neurons usati nel giorno nuovo, rispondeva ancora 4006; riparte quando escono i consumi delle 24 ore prima.
// Per questo il messaggio non promette un'ora.
export const QUOTA_FINITA = 'The free AI quota of this site is used up for everyone right now. Try again later today or tomorrow.';
export const MODELLO_SPENTO = 'This model is no longer available to try here.';
