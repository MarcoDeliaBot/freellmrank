// Daily Agent Skills + tutorials. Shares the site's build, video engine and links.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { collect } from './skill/raccogli.mjs';
import { tutorials, existingTopics } from './skill/tutorial.mjs';
import { render } from './skill/video.mjs';
import { explain } from './skill/spiega.mjs';
import { read, write, ROOT } from './skill/fonti.mjs';
import { digest, topicExists, releasedTopics } from './skill/verifica.mjs';
import { inTema } from './skill/tema.mjs';
import { plan } from './skill/video.mjs';
import { prepareArchive } from './skill/archivio.mjs';
import { runCandidates, finishNight } from './skill/notte.mjs';
import { apriIssue } from './bozze.mjs';
import { teachingCard } from './skill/fatti.mjs';
import { textIssues } from './skill/copione.mjs';
import { loadTrialCatalogue, auditCatalogue } from './skill/catalogo.mjs';

function run(command,args,timeout=300000) {
  const r=spawnSync(command,args,{cwd:ROOT,encoding:'utf8',timeout,maxBuffer:8e6});
  if(r.status!==0)throw Error(`${command}: ${(r.stderr||r.stdout||r.error?.message||'').slice(-2000)}`);
  return r.stdout;
}
// 6/11/2026: «social» was released on YouTube on 3/11 but its page was never saved, so every night picked it again,
// rendered it with a new card and the publish step refused to overwrite the release (see releasedTopics).
function releaseTags() {
  const r=spawnSync('gh',['release','list','--limit','1000','--json','tagName','--jq','.[].tagName'],{cwd:ROOT,encoding:'utf8',timeout:120000,maxBuffer:8e6});
  if(r.status!==0)return null;
  return r.stdout.split('\n').map(s=>s.trim()).filter(Boolean);
}
const args=process.argv.slice(2);
const prova=args.includes('--prova') || process.env.PROVA==='true' || process.env.GITHUB_REF!=='refs/heads/main';
const offline=args.includes('--offline'); // reuse a dated, reviewed local catalogue for tests
if(prova&&process.env.SCRIVI_URL&&!/^https:\/\/[a-z0-9-]+\.freellmrank\.pages\.dev$/.test(process.env.SCRIVI_URL))throw Error('Trial Workers endpoint must be this project\'s Cloudflare Pages preview');
// 5/12/2026: one skill a night by default (skill video-virali: non-news videos come out as drafts, one pair a day)
const count=prova?1:Math.max(1,Math.min(2,Number(process.env.MAX_SKILL || 1)));
const folder=path.join(ROOT,'video/skill-tutorial');
fs.mkdirSync(folder,{recursive:true});
if(args.includes('--pubblica')) {
  if(prova)throw Error('Publication is disabled in trial mode and on feature branches');
  const delivery=read('video/skill-tutorial/esito.json');
  if(!delivery?.finished||delivery.errors?.length||delivery.prova)throw Error('No complete production delivery');
  for(const result of delivery.completed) for(const video of result.evidence.evidence) {
    for(const file of video.files) if(digest(fs.readFileSync(file))!==video.hashes[path.basename(file)])throw Error(`Artifact changed after verification: ${file}`);
    const previous=spawnSync('gh',['release','view',video.release,'--json','assets'],{encoding:'utf8'});
    if(previous.status===0) {
      const assets=JSON.parse(previous.stdout).assets.map(a=>a.name);
      if(!video.files.every(f=>assets.includes(path.basename(f))))throw Error(`Existing release incomplete: ${video.release}; no overwrite`);
      const checkDir=fs.mkdtempSync(path.join(ROOT,'.ai/release-check-'));
      const jsonName=`${video.nome}.json`;
      run('gh',['release','download',video.release,'--pattern',jsonName,'--dir',checkDir]);
      const old=JSON.parse(fs.readFileSync(path.join(checkDir,jsonName),'utf8'));
      if(old.sourceHash!==result.evidence.cardHash)throw Error(`Existing release belongs to a different reviewed card: ${video.release}; no overwrite`);
      continue;
    }
    const info=JSON.parse(fs.readFileSync(video.files.find(f=>f.endsWith('.json')),'utf8'));
    // 5/12/2026 (Marco: «correggili»): drafts, like every non-news video (skill video-virali, point 3). n8n reads releases
    // without a token, so a draft stays out of the upload queue until Marco publishes it after review.
    run(process.execPath,[path.join(ROOT,'script/brag/pubblica-release.mjs'),video.release,...video.files,'--target',process.env.GITHUB_SHA || run('git',['rev-parse','HEAD']).trim(),'--title',info.titolo,'--notes',`Full story: https://freellmarena.com/${result.tipo==='skill'?'skills':'tutorials'}/${result.slug}`,'--latest=false','--draft'],900000);
  }
  console.log(`Published ${delivery.completed.length*2} verified releases`);
  process.exit(0);
}
const summary={prova:!!prova,started:new Date().toISOString(),completed:[],rejected:[],errors:[]};
try {
  if(process.env.PROVA_CATALOGO&&!prova)throw Error('Pinned trial catalogue is disabled in production');
  const catalogue=process.env.PROVA_CATALOGO?loadTrialCatalogue(process.env.PROVA_CATALOGO):(offline?read('dati/skill.json'):await collect());
  if(!catalogue)throw Error('missing reviewed catalogue');
  catalogue.skills=catalogue.skills.map(c=>teachingCard(c,t=>!textIssues(t,{voice:true}).length));
  write('dati/skill.json',catalogue);
  if(process.env.PROVA_CATALOGO)write('video/skill-tutorial/catalogo-prima-dopo.json',auditCatalogue());
  const existing=existingTopics();
  if(!offline) {
    const tags=releaseTags();
    if(!tags&&!prova)throw Error('cannot list GitHub releases: a topic already on YouTube could be picked again');
    if(!tags)console.warn('::warning::cannot list GitHub releases; already released topics are not excluded in this trial');
    else existing.push(...releasedTopics(tags));
  }
  const wanted=prova?process.env.PROVA_SKILL:null;
  // 5/12/2026: only AI and developer skills; marketing skills (onboarding, referrals) brought the wrong audience
  const eligible=catalogue.skills.filter(c=>!topicExists(c,existing)&&inTema(c)&&(!wanted||c.name===wanted));
  if(wanted&&!catalogue.audit.entries.some(e=>e.skill===wanted&&['passed','warning'].includes(e.status)))throw Error('Requested trial skill is not eligible in the measured top20');
  const requestedTutorial=prova?process.env.PROVA_TUTORIAL:null;
  const staged=[];
  const processCard=async candidate=>{
    const {category,archiveMetrics,retirement,licenseReview,revoked,revokedOn,...lessonCandidate}=candidate;
    plan(lessonCandidate,false);plan(lessonCandidate,true);
    const card=await explain(lessonCandidate,undefined,{trial:prova});
    const result=await render(card,path.join(folder,`${card.tipo}-${card.slug}`));
    if(result.cardHash!==digest(JSON.stringify(card))||result.evidence.length!==2||result.evidence.some(e=>!e.qa.passed))throw Error('incomplete video evidence');
    staged.push({...card,videoVerified:{date:new Date().toISOString(),cardHash:result.cardHash,formats:result.evidence.map(e=>({release:e.release,seconds:e.seconds,frames:e.qa.frames}))}});
    return {tipo:card.tipo,slug:card.slug,writing:card.writing,evidence:result};
  };
  const onProgress=()=>write('video/skill-tutorial/esito.json',summary);
  await runCandidates({candidates:eligible,limit:count,processCard,summary,onProgress});
  // Only successful skill topics exclude tutorials. A rejected skill must not
  // suppress a different, documented lesson for the same day.
  let tutorialCards=[];
  try { tutorialCards=(await tutorials(catalogue.skills,catalogue.aggiornato,[...existing,...staged])).filter(c=>!requestedTutorial||c.name===requestedTutorial); }
  catch(error){summary.rejected.push({tipo:'tutorial',name:'discovery',reason:error.message});}
  await runCandidates({candidates:tutorialCards,limit:1,processCard,summary,onProgress});
  await finishNight(summary,{notify:apriIssue,trial:prova,date:catalogue.aggiornato});
  // Trial pages are written only in the disposable runner checkout, then uploaded.
  // Production pages use the same legami-video/youtube mechanism as news.
  for(const card of staged) {
    write(`contenuti/${card.tipo==='skill'?'skills':'tutorials'}/${card.slug}.json`,card);
    run(process.execPath,['script/brag/lega.mjs',`${card.tipo}-${card.slug}`,`${card.tipo}-${card.slug}`,`breve-${card.tipo}-${card.slug}`]);
  }
  prepareArchive({root:ROOT,date:catalogue.aggiornato});
  write('video/skill-tutorial/esito.json',summary);
  console.log(`${prova?'Trial':'Production'}: ${staged.length} pages, ${summary.completed.length*2} videos, all publication gates passed.`);
} catch(error) {
  if(!summary.errors.includes(error.message))summary.errors.push(error.stack || error.message);
  if(!summary.completed.length&&!summary.healthAttempted&&!prova) {
    try { await finishNight(summary,{notify:apriIssue,trial:prova}); } catch(issueError) { if(issueError.message!==error.message)summary.healthError=issueError.message; }
  }
  write('video/skill-tutorial/esito.json',summary);
  console.error(`::error::Skill/tutorial publication stopped: ${error.message}`);process.exitCode=1;
}
