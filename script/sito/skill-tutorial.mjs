import fs from 'node:fs';
import { marked } from 'marked';
import path from 'node:path';
import { RADICE, SITO, pagina, esc, fmtData } from './comune.mjs';
import { videoDelPost } from './blog.mjs';
import { validateCard, DISCLAIMER, SECURITY_TEXT } from '../skill/verifica.mjs';
import { read } from '../skill/fonti.mjs';
import { rank } from '../skill/raccogli.mjs';
import { lessonFor, textIssues } from '../skill/copione.mjs';
import { prepareArchive, assertRegistry, pageURL, currentPosition, load } from '../skill/archivio.mjs';
import { statusLine, rankingHistory, categoryLink, archiveIndexSections, archivePages } from './skill-archivio.mjs';

const href = c => `/${c.tipo === 'skill' ? 'skills' : 'tutorials'}/${c.slug}.html`;
const p = t => `<p>${esc(t)}</p>`;
const section = (title, body) => `<section class="cat-guida"><div class="cat-testa"><h2>${esc(title)}</h2></div>${body}</section>`;
const list = (items, numbers=false) => items.map((c,i)=>`<article class="cat-scheda"><h3>${numbers?`<span class="cat-conta">${c.rankingPosition??i+1}</span> `:''}<a href="${href(c)}">${esc(c.titolo)}</a></h3>${p(c.descr)}${numbers?metrics(c):`<p class="small muted">${fmtData(c.date)}</p>`}</article>`).join('');

function metrics(c) {
  const m = c.metrics;
  if (!m) return '';
  const g = m.growth7d;
  const values = [['GitHub stars',m.stars], ['Star growth over seven days',g ? `${g.value >= 0 ? '+' : ''}${g.value} (${g.from} to ${g.to})` : 'Not available: seven-day history is still being collected'],
    ['skills.sh total installs',m.installs ?? 'Not exposed for this skill'],['skills.sh installs in 24 hours',m.installs24h ?? 'Not exposed for this skill'],['License',m.license || 'Not identified by GitHub'],['Last commit',m.lastCommit]];
  return `<p>Observed on <time datetime="${esc(m.date)}">${fmtData(m.date)}</time>. GitHub counts apply to the repository; skills.sh counts apply to this skill.</p><dl>${values.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
}
function security(c) {
  if (!c.security) return p('Commands were checked against official documentation. This guide does not include a repository security certification.')+(c.officialInstaller?p('Warning: the official installer downloads and executes a script. Review it before running.'): '');
  const warnings=c.security.warnings||[];
  return `<div class="g-sicurezza">${p(`Checked on ${c.security.date}, at commit ${c.commit}. ${c.security.files} files inspected in installation scope: ${c.security.scope||c.skillPath}.`)}${p(SECURITY_TEXT)}${warnings.length?`<h3>Warnings</h3><ul>${warnings.map(w=>`<li>${esc(w.reason)} — <a href="https://github.com/${esc(c.repository)}/blob/${c.commit}/${esc(w.file)}#L${w.line}">${esc(w.file)}:${w.line}</a></li>`).join('')}</ul>`:p('No blocking pattern or documentation warning was found in this installation scope.')}<p><strong>${esc(DISCLAIMER)}</strong></p></div>`;
}
export function pagineSkillTutorial(dati, blog) {
  const context=prepareArchive(),{catalogue}=context;
  const skills = context.cards.filter(c=>c.tipo==='skill'&&!c.retirement), tutorials = context.cards.filter(c=>c.tipo==='tutorial'&&!c.retirement);
  for (const c of context.cards) {
    const skill = c.tipo === 'skill';
    if(c.retirement) {
      const reasons={security:'The skill no longer passes the security check.',repository:'The repository is unavailable or archived.',license:'The license no longer permits republication.'};
      pagina({file:pageURL(c).slice(1),titolo:c.titolo,descr:'This guide has been withdrawn and remains available at its permanent URL.',attiva:skill?'/skills.html':'/tutorials.html',dati,blog,noindex:true,
        corpo:`<article class="articolo skill-tutorial"><aside class="skill-withdrawn" role="note"><p><strong>Withdrawn on ${esc(c.retirement.date)}: ${esc(reasons[c.retirement.reason]||c.retirement.reason)}</strong></p></aside><header class="art-testa"><h1>${esc(c.titolo)}</h1>${skill?statusLine(c,context):''}</header>${section('Withdrawal details','<p>This permanent page records the withdrawal. Installation instructions and embedded videos are unavailable.</p>'+categoryLink(c,context))}</article>`});
      continue;
    }
    const errors = validateCard(c);
    if (errors.length) throw Error(`${c.slug}: ${errors.join('; ')}`);
    if (!c.videoVerified) throw Error(`${c.slug}: video gate not completed`);
    const lesson=lessonFor(c),tool=!skill&&!c.skillSource;
    const teaching=lesson.long.filter(s=>s.role==='step');
    const seenCode=new Set();
    const verification=lesson.long.find(s=>s.role==='verify');
    const publicText=[lesson.description,lesson.prerequisites,lesson.check,lesson.next,lesson.limits,...teaching.flatMap(s=>[s.title,s.text].filter(Boolean))];
    const wording=publicText.flatMap(t=>textIssues(t,{tool}));
    if(wording.length)throw Error(`${c.slug}: page wording gate: ${wording.join('; ')}`);
    // 9/12/2026: grafica e ordine della «pagina-risposta» (skill reply-as-page), voluti da Marco:
    // in alto «In short», poi i passi numerati con un tasto Copy per ogni comando, poi i dettagli, in fondo fonti e cosa non è verificato.
    let nBlock=0;
    const block=t=>{if(!t||seenCode.has(t))return '';seenCode.add(t);const id=`cmd-${++nBlock}`;return `<div class="block"><pre id="${id}" translate="no">${esc(t)}</pre><button type="button" data-copy-from="${id}">Copy</button></div>`;};
    const gsec=(id,title,body,intro='')=>`<section class="g-sez" id="${id}" aria-labelledby="t-${id}"><header><h2 id="t-${id}">${esc(title)}</h2>${intro?`<p class="intro">${esc(intro)}</p>`:''}</header>${body}</section>`;
    const metricsNow=c.metrics?(currentPosition(c,catalogue,context.history)!==null?catalogue.skills.find(s=>s.repository===c.repository&&s.skillPath===c.skillPath)?.metrics:null)||c.archiveMetrics||c.metrics:null;
    const warned=!!(c.security?.warnings?.length||(!c.security&&c.officialInstaller));
    const stepsHtml=`<ol class="steps">${teaching.map(s=>`<li><div class="g-passo"><h3>${esc(s.title)}</h3>${p(s.text||s.elements?.join(' ')||s.voice)}${block(s.code)}${s.result?`<p class="note"><strong>You should see:</strong> ${esc(s.result)}</p>`:''}</div></li>`).join('')}</ol>`;
    const checkCode=block(verification?.code);
    const items=[['good','Next step',lesson.next],['urgent','Limit',lesson.limits],...(c.hardware?[['idle','Hardware',`${c.hardware.note} ${c.hardware.parameters?`The site records ${c.hardware.parameters} parameters on ${c.hardware.date}; this is not a measured RAM requirement.`:'No measured RAM requirement is available.'}`]]:[])];
    const body = [
      `<section class="summary" aria-labelledby="t-short"><h2 id="t-short">In short</h2><ul>
<li><strong>${skill?'What it does.':'What you get.'}</strong> ${esc(lesson.description)}</li>
<li><strong>What you need.</strong> ${esc(lesson.prerequisites)}</li>
${c.audience?.length?`<li><strong>Who it is for.</strong> ${esc(`The README names these assistants: ${c.audience.join(', ')}.`)}</li>`:''}
<li><strong>How long.</strong> ${teaching.length} ${teaching.length===1?'step':'steps'}, then one check. Every command has a Copy button.</li>
<li><strong>Safety.</strong> ${warned?'Read the security note before you install.':'Checked against the official sources; see the security note.'}</li>
</ul></section>`,
      `<div class="g-video">${marked.parse(videoDelPost(`${c.tipo}-${c.slug}`,c.titolo,{breveRelease:true,legami:load(context.root,'contenuti/legami-video.json',{})}))}</div>`,
      gsec('steps',skill?'Setup and use':'Step by step',stepsHtml,'Do the steps in order. Copy each command with its button.'),
      gsec('check','Check that it works',`<div class="card"><div class="head"><span class="tag good">Check</span><h3>It works if</h3></div>${p(lesson.check)}${checkCode}</div>`),
      ...(skill?[gsec('features','Features explained',`<div class="cards">${lesson.short.slice(2,5).map(f=>`<div class="card"><h3>${esc(f.title)}</h3>${p(f.text||f.elements?.join(' ')||f.voice)}</div>`).join('')}</div>`)]:[]),
      gsec('next','Next steps and limits',`<ul class="items">${items.map(([k,label,t])=>`<li><span class="tag ${k}">${esc(label)}</span><span>${esc(t)}</span></li>`).join('')}</ul>${c.hardware?'<p><a href="/home.html">Check your machine in the Run at home simulator</a></p>':''}`),
      gsec('security','Security check',`<div class="card"><div class="head"><span class="tag ${warned?'urgent':'good'}">${warned?'Read first':'Checked'}</span><h3>${warned?'There is something to review':'No blocking problem found'}</h3></div>${security(c)}</div>`),
      ...(skill?[`<div class="g-sez g-storia">${rankingHistory(c,context)}${categoryLink(c,context)}</div>`]:[]),
      ...(metricsNow?[gsec('numbers','Numbers and date',`<div class="option">${metrics({...c,metrics:metricsNow})}</div>`)]:[]),
      `<footer class="g-piede"><p><strong>Sources:</strong> ${c.fonti.map(f=>`<a href="${esc(f.url)}" rel="noopener">${esc(f.tipo)}</a>`).join(' · ')}.</p><p><strong>Published:</strong> ${fmtData(c.date)}. <strong>Not verified:</strong> this page was checked against the sources above, not on your computer. Commands can change with new versions.</p><p><strong>Page layout:</strong> <a href="https://github.com/MarcoDeliaBot/reply-as-page" rel="noopener">reply-as-page</a>, our open Claude skill (MIT).</p></footer>`,
    ].join('\n');
    pagina({file:href(c).slice(1),titolo:c.titolo,descr:c.descr.slice(0,158),attiva:skill?'/skills.html':'/tutorials.html',dati,blog,
      corpo:`<article class="guida skill-tutorial"><header class="g-testa"><h1>${esc(c.titolo)}</h1><p class="meta">${skill?'Agent Skills':'Tutorial'} · ${fmtData(c.date)}</p>${skill?statusLine(c,context):''}<nav class="index" aria-label="On this page"><a href="#steps">Steps</a><a href="#check">Check</a><a href="#next">Limits</a><a href="#security">Security</a></nav></header>${body}</article>`});
  }
  const current = new Map((catalogue.skills || []).map(c=>[c.slug,c.metrics]));
  const ranked = skills.filter(c=>currentPosition(c,catalogue,context.history)!==null).map(c=>({...c,rankingPosition:currentPosition(c,catalogue,context.history),metrics:current.get(c.slug)||c.metrics})).sort((a,b)=>a.rankingPosition-b.rankingPosition).slice(0,10);
  const unlinked = (catalogue.skills || []).filter(c=>!context.cards.some(s=>s.slug===c.slug&&s.retirement)&&!skills.some(s=>s.slug===c.slug)).sort(rank);
  pagina({file:'skills.html',titolo:'Best Agent Skills this week',descr:'Agent Skills with dated GitHub and skills.sh measurements, installation instructions, static checks and videos.',attiva:'/skills.html',dati,blog,
    corpo:`<div class="articolo skill-tutorial"><header class="art-testa"><p class="art-meta">Agent Skills</p><h1>Best Agent Skills this week</h1><p class="lead">Practical guides to Agent Skills, with dated popularity and installation instructions.</p></header>
    ${section('Weekly ranking',p('Positions follow the latest observed skills.sh trending24h ranking; only active published guides appear here.')+p(`As of ${catalogue.aggiornato || dati.aggiornato}. ${ranked.length} published skills available; the list grows to ten only when ten entries pass all gates.`)+list(ranked,true))}
    ${section('New Agent Skills',list([...skills].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10)) || p('The first videos and walkthroughs are being prepared.'))}
    ${archiveIndexSections(context)}
    ${section('All Agent Skills',list([...skills].sort((a,b)=>a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug))) || p('No skill walkthrough has passed all publication gates yet.'))}
    ${section('Measured candidates',p('These candidates passed static review but await a complete page and both videos. Numbers are observations, not a recommendation.')+unlinked.slice(0,20).map(c=>`<article class="cat-scheda"><h3><a href="${esc(c.fonti[0].url)}">${esc(c.name)}</a></h3>${p(c.descr)}${p(`${c.metrics.stars} repository stars · ${c.metrics.installs24h ?? 'Unavailable'} installs in 24h · observed ${c.metrics.date}`)}</article>`).join(''))}</div>`});
  const guides = ['strata','minimax-h3','kaggle-free-gpu','ollama-install','claude-seo','ricerca-file','claude-dual'].map(n=>read(`contenuti/video-guide/${n}.json`)).filter(Boolean);
  pagina({file:'tutorials.html',titolo:'AI tutorials',descr:'Step-by-step tutorials for local AI, free models and Agent Skills, with official commands and linked videos.',attiva:'/tutorials.html',dati,blog,
    corpo:`<div class="articolo skill-tutorial"><header class="art-testa"><p class="art-meta">Learn by doing</p><h1>AI tutorials</h1><p class="lead">Official commands, practical steps and videos. New topics are selected from measured model and skill popularity.</p></header>${section('Latest tutorials',list([...tutorials].sort((a,b)=>b.date.localeCompare(a.date))) || p('The first automatic walkthrough is being prepared.'))}${section('All tutorials',list([...tutorials].sort((a,b)=>a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug)))||p('No tutorial has passed all publication gates yet.'))}${section('Existing guides',guides.map(g=>`<article class="cat-scheda"><h3><a href="${esc(new URL(g.url).pathname)}.html">${esc(g.titolo)}</a></h3>${p(g.descr)}</article>`).join(''))}</div>`});
  archivePages(context,dati,blog);
  fs.writeFileSync(path.join(SITO,'skill-months.json'),JSON.stringify(context.months.map(m=>m.month))+'\n');
  assertRegistry(context,SITO);
  return context;
}
