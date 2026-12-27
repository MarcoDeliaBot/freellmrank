// Source-backed teaching slide: centered content and a visible code/fact panel.
import { C, TEMA, OMBRA_CREMA, scena, formatoDi, esc, s3, attacchi } from '../base.mjs';
import { riempi, spezza } from '../grandi-v4.mjs';
export default {
  nome:'passo',soloSkillTutorial:true,
  descrizione:'Centered teaching card, exact code example or large opening question',
  schema:'{"titolo":"max 72","testo":"max 220","comando":"optional max 620","elementi":["up to 3 exact facts"],"apertura":false}',
  valida(d) {
    const e=[];
    for(const [k,max,required] of [['titolo',72,true],['testo',220,false],['comando',620,false]])
      if((required&&!d?.[k])||(d?.[k]!=null&&(typeof d[k]!=='string'||d[k].length>max)))e.push(`${k}: missing or exceeds ${max}`);
    if(d?.elementi&&(!Array.isArray(d.elementi)||d.elementi.length>3||d.elementi.some(s=>typeof s!=='string'||s.length>180)))e.push('invalid visual facts');
    if(!d?.apertura&&!d?.comando&&!d?.elementi?.length&&!d?.link)e.push('visual code or fact panel required');
    return e;
  },
  parole(d){return attacchi(d,[['titolo',d.titolo],['testo',d.testo],['comando',d.comando],...(d.elementi||[]).map((s,i)=>[`e${i}`,s])]);},
  html(a) {
    if(TEMA.nome==='crema')return crema(a);
    const {id,px,dati:d,durata,t,etichetta,numero,formato='orizzontale'}=a;
    const F=formatoDi(formato),v=formato==='verticale',opening=d.apertura;
    const size=v?54:34;
    const css=`#${px}slide{position:absolute;left:${F.margine}px;right:${F.margine}px;top:${v?205:155}px;height:${v?1410:685}px;display:${v||d.link?'flex':'grid'};${v||d.link?'flex-direction:column;justify-content:center;':'grid-template-columns:42% 1fr;align-items:stretch;'}gap:${v?34:40}px;}
      #${px}intro{display:flex;flex-direction:column;justify-content:center;gap:${v?34:32}px;}
      #${px}titolo{font-size:${opening?(v?116:108):(v?82:76)}px;font-weight:600;line-height:1.06;overflow-wrap:anywhere;}
      #${px}testo{font:400 ${v?46:40}px/1.22 'Source Serif 4',Georgia,serif;color:${C.crema2};}
      #${px}risultato{padding:${v?42:32}px;border:2px solid ${C.crema2};background:${C.pannello};font:500 ${v?50:42}px/1.24 'Source Serif 4',Georgia,serif;min-height:${v?390:290}px;display:flex;align-items:center;}
      #${px}comando{font:500 ${size}px/1.3 'JetBrains Mono',monospace;white-space:break-spaces;overflow-wrap:anywhere;word-break:break-word;tab-size:2;padding:${v?42:28}px;border:2px solid ${C.accento};border-radius:6px;background:${C.scuro};color:${C.crema};min-height:${v?680:0}px;display:flex;align-items:center;}
      #${px}link{font:500 ${v?54:74}px/1.35 'JetBrains Mono',monospace;overflow-wrap:anywhere;padding:${v?52:60}px;border:2px solid ${C.accento};background:${C.scuro};min-height:${v?1150:570}px;display:flex;align-items:center;}`;
    const result=d.risultato?`<div id="${px}risultato" data-visual>${esc(d.risultato)}</div>`:'';
    const intro=`<div id="${px}intro"><div id="${px}titolo">${esc(d.titolo)}</div>${d.testo&&!d.link?`<div id="${px}testo">${esc(d.testo)}</div>`:''}${!v?result:''}</div>`;
    const facts=(d.elementi||[]).map((value,i)=>`<blockquote id="${px}e${i}" data-visual style="padding:${v?48:42}px;border:2px solid ${C.accento};background:${C.scuro};min-height:${v?1100:600}px;display:flex;align-items:center;font:400 ${v?58:48}px/1.3 'Source Serif 4',Georgia,serif">${esc(value)}</blockquote>`).join('');
    const corpo=`<div id="${px}slide" data-content-area>${intro}${d.link?`<div id="${px}link" data-visual>${esc(d.testo)}</div>`:''}${d.comando?`<pre id="${px}comando" data-visual>${esc(d.comando)}</pre>`:''}${facts}${v?result:''}</div>`;
    const keys=['titolo',...(!d.link&&d.testo?['testo']:[]),...(d.comando?['comando']:[]),...(d.risultato?['risultato']:[]),...(d.link?['link']:[]),...(d.elementi||[]).map((_,i)=>`e${i}`)];
    const anima=keys.map((k,i)=>`tl.fromTo(q('#${px}${k}'),{opacity:0,y:20},{opacity:1,y:0,duration:.3,ease:'power3.out'},${s3(Math.min(i*.1,.3))});`).join('\n');
    const header=`.${px}barra{gap:36px;letter-spacing:.08em;font-size:${v?26:28}px}.${px}barra > span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 160px);flex:1}.${px}barra > span:last-child{white-space:nowrap;flex:none}`;
    return scena({id,px,durata,etichetta,numero,css:header+css,corpo,anima,formato});
  },
};

// Crema v4 (27/12/2026): same fields, ids and safe area, but the text fills white cards at the largest size that fits.
// Before, a 58 px sentence sat in a 1100 px tall panel. The gate of the lessons (script/skill/fotogrammi.py) still applies.
function crema({id,px,dati:d,durata,etichetta,numero,formato='orizzontale'}) {
  const F=formatoDi(formato),v=formato==='verticale',W=v?960:F.W-2*F.margine,destra=v||d.link?W:Math.round(W*.58)-44,sinistra=v||d.link?W:W-destra-44;
  const fatti=d.elementi||[],n=Math.max(1,fatti.length+(d.comando?1:0)+(v&&d.risultato?1:0)),pad=v?54:46;
  const tit=riempi(d.titolo,{larghezza:sinistra,altezza:v?(d.apertura?420:270):(d.link?120:330),max:d.apertura?(v?190:150):(v?128:112),min:v?(d.apertura?104:64):56,riga:1.05});
  const area=v?(d.testo&&!d.link?800:920):(d.link?480:660),alto=Math.floor((area-(n-1)*28)/n);
  const grande=(testo)=>riempi(testo,{larghezza:destra-2*pad,altezza:alto-2*pad,max:v?136:104,min:v?46:34,riga:1.14});
  const codice=(testo)=>spezza(testo,{larghezza:destra-2*pad,altezza:alto-2*pad,max:v?104:84,min:v?44:26});
  const kl=d.link?codice(d.testo):null,kc=d.comando?codice(d.comando):null;
  const card=`background:#FFFFFF;border:3px solid #E0D9FC;border-radius:50px;box-shadow:${OMBRA_CREMA};padding:${pad-3}px;min-height:${alto}px;display:flex;align-items:center;`;
  const N="font-family:'Inter',sans-serif;font-weight:900;letter-spacing:-0.03em;",M="font-family:'JetBrains Mono',monospace;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;";
  const css=`#${px}slide{position:absolute;left:${(F.W-W)/2}px;width:${W}px;top:${v?176:140}px;height:${v?1240:690}px;display:flex;${v||d.link?'flex-direction:column;justify-content:center;gap:'+(v?40:34)+'px;':'gap:44px;align-items:center;'}}
    #${px}intro{display:flex;flex-direction:column;gap:28px;${v||d.link?'':`width:${sinistra}px;flex:none;`}}
    #${px}titolo{${N}font-size:${tit}px;line-height:1.05;overflow-wrap:anywhere;color:${d.apertura?C.accento:C.crema};${v?'text-align:center;':''}}
    #${px}testo{font-family:'Inter',sans-serif;font-weight:800;letter-spacing:-0.02em;font-size:${v?56:44}px;line-height:1.16;color:${C.crema2};${v?'text-align:center;':''}}
    #${px}fatti{display:flex;flex-direction:column;gap:28px;width:${destra}px;flex:none;}
    .${px}c{${card}}
    #${px}risultato{${card}${v?'':'min-height:0;'}background:${C.verdeChiaro};font-family:'Inter',sans-serif;font-weight:800;letter-spacing:-0.02em;line-height:1.16;font-size:${v?riempi(d.risultato||'x',{larghezza:destra-2*pad,altezza:alto-2*pad,max:90,min:46}):44}px;color:${C.crema};}`;
  const risultato=d.risultato?`<div id="${px}risultato" data-visual>${esc(d.risultato)}</div>`:'';
  const intro=`<div id="${px}intro"><div id="${px}titolo">${esc(d.titolo)}</div>${d.testo&&!d.link?`<div id="${px}testo">${esc(d.testo)}</div>`:''}${!v?risultato:''}</div>`;
  const pezzi=[...(d.link?[`<div class="${px}c" id="${px}link" data-visual style="${M}font-size:${kl.px}px;line-height:1.32;color:${C.accento}">${esc(kl.testo)}</div>`]:[]),
    ...(d.comando?[`<pre class="${px}c" id="${px}comando" data-visual style="${M}font-size:${kc.px}px;line-height:1.32;color:${C.accento}">${esc(kc.testo)}</pre>`]:[]),
    ...fatti.map((x,i)=>`<blockquote class="${px}c" id="${px}e${i}" data-visual style="${N}font-size:${grande(x)}px;line-height:1.14;color:${C.crema}">${esc(x)}</blockquote>`),...(v&&risultato?[risultato]:[])];
  const corpo=`<div id="${px}slide" data-content-area>${intro}${pezzi.length?`<div id="${px}fatti">${pezzi.join('')}</div>`:''}</div>`;
  const chiavi=['titolo',...(!d.link&&d.testo?['testo']:[]),...(d.link?['link']:[]),...(d.comando?['comando']:[]),...fatti.map((_,i)=>`e${i}`),...(d.risultato?['risultato']:[])];
  const anima=chiavi.map((k,i)=>`tl.fromTo(q('#${px}${k}'),{opacity:${i?0:.25},y:${i?90:30}},{opacity:1,y:0,duration:.8,ease:SM},${s3(Math.min(i*.16,.5))});`).join('\n')
    +chiavi.slice(1).filter((k)=>k!=='testo').map((k,i)=>`tl.to(q('#${px}${k}'),{borderColor:'${C.accento}',duration:.4,ease:'sine.out'},${s3(Math.min(.8+i*.3,Math.max(.8,durata-1.4)))});`).join('\n');
  return scena({id,px,durata,etichetta,numero,css,corpo,anima,formato});
}
