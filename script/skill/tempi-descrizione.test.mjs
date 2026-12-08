// 8/12/2026, run 47988293915: no skill went out. Two skills had a description over YouTube's 5,000 characters
// (every source listed) and five had a Short «What it is» narration 1.9-2.4x its 7 s window.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceLines} from './video.mjs';
import {conCapitoli,MAX_DESCRIZIONE} from '../brag/controllo-yt.mjs';
import {loadTrialCatalogue} from './catalogo.mjs';
import {lessonFor} from './copione.mjs';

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

test('every pinned general skill gives the 7 s Short identity at most 24 words when the source allows it',()=>{
  for(const card of loadTrialCatalogue('2026-11-01').skills){
    const lesson=lessonFor(card);if(lesson.profile!=='general')continue;
    const words=lesson.short[1].voice.split(/\s+/).length;
    const parts=[lesson.description,lesson.long[0].voice.slice(lesson.description.length+1)].map(v=>v.split(/\s+/).length);
    if(parts.some(n=>n>=12&&n<=24))assert.ok(words<=24,`${card.name}: ${words} words`);
  }
});
