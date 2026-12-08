// 8/12/2026, run 47988293915: no skill went out. Two skills had a description over YouTube's 5,000 characters
// (every source listed) and five had a Short «What it is» narration 1.9-2.4x its 7 s window.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceLines} from './video.mjs';
import {conCapitoli,MAX_DESCRIZIONE} from '../brag/controllo-yt.mjs';
import {loadTrialCatalogue} from './catalogo.mjs';
import {lessonFor,spokenSeconds,SHORT_FIT} from './copione.mjs';

test('the description lists at most three sources and links the page with all of them',()=>{
  const page='https://freellmarena.com/skills/remotion-best-practices';
  const many=Array.from({length:88},(_,i)=>({url:`https://github.com/remotion-dev/skills/blob/main/rules/rule-number-${i}.md`}));
  const lines=sourceLines(many,page);
  assert.equal(lines.split('\n').length,4);
  assert.ok(lines.endsWith(`All 88 sources: ${page}`));
  const description=`A short summary.\n\nFull story: ${page}\n${lines}`;
  const chapters='0:00 Intro\n0:14 Setup\n0:28 Usage';
  assert.ok(conCapitoli(description,chapters).includes('0:28 Usage'),'chapters must survive');
  assert.ok(conCapitoli(description,chapters).length<=MAX_DESCRIZIONE);
  assert.equal(sourceLines(many.slice(0,2),page),`Sources: ${many[0].url}\n${many[1].url}`);
});

test('every pinned general skill keeps its Short identity and feature within the spoken budget when the source allows it',()=>{
  for(const card of loadTrialCatalogue('2026-11-01').skills){
    const lesson=lessonFor(card);if(lesson.profile!=='general')continue;
    const goal=lesson.long[0].voice,options=[goal,lesson.description,goal.slice(lesson.description.length+1)];
    const identity=lesson.short[1].voice;
    assert.ok(options.includes(identity),card.name);
    if(options.some(v=>spokenSeconds(v)<=SHORT_FIT&&spokenSeconds(v)>=5.8))assert.ok(spokenSeconds(identity)<=SHORT_FIT,`${card.name}: ${identity}`);
    const feature=lesson.short[2],full=lesson.long.find(s=>s.title===feature.title&&s.role==='feature');
    assert.ok(full.voice.startsWith(feature.voice),card.name);
    assert.ok(spokenSeconds(feature.voice)<=SHORT_FIT||feature.voice===full.voice||!feature.voice.includes(' '),card.name);
  }
});

test('the spoken estimate reads hyphenated names as long as the voice does',()=>{
  // measured 8/12/2026: «What does remotion-upgrade do?» 2.0 s; a 24-word identity with a hyphenated name 12.3 s
  assert.ok(Math.abs(spokenSeconds('What does remotion-upgrade do?')-2.0)<0.5);
  assert.ok(spokenSeconds('Users may make edits in the code outside of the conversation.')>3);
});
