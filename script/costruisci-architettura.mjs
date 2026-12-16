// Legge config.json di ogni repository in dati/pesi.json e ricava ciò che serve al simulatore:
// strati, memoria del contesto (KV cache) per token, parametri attivi (MoE), contesto massimo.
// Scrive dati/architettura.json: { "<repo>": { ... } }. Rilegge solo i repository nuovi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pesi = JSON.parse(fs.readFileSync(path.join(RADICE, 'dati', 'pesi.json'), 'utf8'));
const fileOut = path.join(RADICE, 'dati', 'architettura.json');
const out = fs.existsSync(fileOut) ? JSON.parse(fs.readFileSync(fileOut, 'utf8')) : {};

// 16/12/2026: analizza() è passata in sorgente/architettura.mjs, così la usa anche il browser
// (controllo di un modello qualsiasi di Hugging Face nel simulatore).
import { analizza } from '../sorgente/architettura.mjs';
export { analizza };

let nuovi = 0, falliti = [];
// modelli votati da Arena + modelli piccoli (script/costruisci-piccoli.mjs)
const filePiccoli = path.join(RADICE, 'dati', 'piccoli.json');
const piccoli = fs.existsSync(filePiccoli) ? JSON.parse(fs.readFileSync(filePiccoli, 'utf8')) : [];
const totali = new Map();
for (const p of Object.values(pesi)) totali.set(p.repo, p.parametri);
for (const p of piccoli) if (!totali.has(p.repo)) totali.set(p.repo, p.parametri);
const fileNuovi = path.join(RADICE, 'dati', 'nuovi.json');
const modelliNuovi = fs.existsSync(fileNuovi) ? JSON.parse(fs.readFileSync(fileNuovi, 'utf8')) : [];
for (const p of modelliNuovi) if (p.repo && !totali.has(p.repo)) totali.set(p.repo, p.parametri);
const repos = [...totali.keys()];
for (const repo of repos) {
  if (out[repo] && !process.argv.includes('--rifai')) continue; // --rifai: ricalcola anche quelli già fatti
  const totale = totali.get(repo);
  try {
    let r = await fetch(`https://huggingface.co/${repo}/resolve/main/config.json`);
    // repository con licenza da accettare: la copia pubblica di Unsloth ha la stessa configurazione
    if (r.status === 401 || r.status === 403) r = await fetch(`https://huggingface.co/unsloth/${repo.split('/')[1]}/resolve/main/config.json`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const a = analizza(await r.json(), totale, repo);
    if (!a) throw new Error('config senza dati di attenzione');
    out[repo] = a;
    nuovi++;
  } catch (e) { falliti.push(`${repo}: ${e.message}`); }
}
fs.writeFileSync(fileOut, JSON.stringify(out, null, 1));
console.log(`repository: ${repos.length}, con architettura: ${Object.keys(out).length}, nuovi: ${nuovi}`);
for (const [r, a] of Object.entries(out)) {
  const kv32k = (a.kvPerStrato * (a.pieni * 32768 + a.finestra * Math.min(32768, a.larghezzaFinestra || 32768))) / 1e9;
  console.log(`${r} | ${a.tipo} strati ${a.strati} pieni ${a.pieni} fin ${a.finestra} | KV 32k ${kv32k.toFixed(1)} GB | attivi ${(a.attivi / 1e9).toFixed(1)}B${a.moe ? ' MoE' : ''}`);
}
if (falliti.length) console.log('\nFALLITI:\n' + falliti.join('\n'));
