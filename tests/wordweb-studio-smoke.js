'use strict';
const assert=require('assert');
const fs=require('fs');
const C=require('../wordweb-core');

// New and already-large concepts stay distinct: each add is visible in totals,
// today counts and undo, even where size changes are imperceptible.
const state=C.initial(),family=state.words.find(w=>w.key==='familie');
family.count=1000000;
const before=JSON.stringify(state.words);
let result=C.add(state,'  FAMILIE  ');
assert(result.ok&&!result.isNew);assert.equal(result.before,1000000);
assert.equal(result.word.count,1000001);assert.equal(result.word.today,1);
assert.equal(state.words.filter(w=>w.key==='familie').length,1);
assert(C.undo(state));assert.equal(JSON.stringify(state.words),before);
result=C.add(state,'Zon op mijn gezicht');assert(result.isNew);assert.equal(result.word.count,1);
assert(C.undo(state));assert(!state.words.some(w=>w.key==='zon op mijn gezicht'));
assert(!C.add(state,'  ').ok);assert(!C.add(state,'a'.repeat(61)).ok);
assert(C.add(state,'Een goed gesprek').ok);
assert.equal(C.key('  Caf\u0065\u0301   met vrienden  '),C.key('Café met vrienden'));

// All silhouettes respect their masks and never overlap. The new word gets
// a place even when the dataset is much larger than the visible cloud.
for(const width of [304,700])for(const shape of C.SHAPES){
  const s=C.initial();for(let n=0;n<28;n++)C.add(s,'Herinnering '+n);
  C.add(s,'Mijn nieuwe woord');
  const r=C.layout(s.words,{width,height:width<450?340:480,shape:shape.id,last:s.last});
  assert(r.placed.some(p=>p.word.key===s.last),shape.id+' must show the latest word');
  assert.equal(r.placed.length+r.hidden.length,s.words.length);
  const seen=new Set();
  r.placed.forEach((p,i)=>{assert(C.fits(shape.id,p.box,r.width,r.height));assert(!seen.has(p.word.key));seen.add(p.word.key);for(const other of r.placed.slice(i+1))assert(!C.overlaps(p.box,other.box));});
  const again=C.layout(s.words,{width,height:r.height,shape:shape.id,last:s.last});
  assert.deepEqual(r,again,'weekly choice must not randomly reshuffle on re-render');
}

// Amsterdam week changes at local Monday midnight, across year and DST boundaries.
assert.equal(C.weekIndex(new Date('2026-11-22T22:59:59Z')),0);
assert.equal(C.weekIndex(new Date('2026-11-22T23:00:00Z')),1);
assert.equal(C.dateKey(new Date('2026-03-29T22:30:00Z')),'2026-03-30');
for(const date of ['2026-11-22T04:00:00Z','2027-01-03T12:00:00Z']){
 const combos=new Set();for(let n=0;n<4;n++){const s=C.cycle(new Date(date),n);combos.add(s.palette+'/'+s.shape);}assert.equal(combos.size,4);
 assert.deepEqual(C.cycle(new Date(date),0),C.cycle(new Date(date),4));
}

// Only allow known presentation settings; restored demos never accept malformed
// words or stale daily highlights. Their original canonical data is not read.
const restored=C.restore({version:1,todayDate:'2020-01-01',words:[{label:'Familie',count:42,today:2},{label:'FAMILIE',count:43},{label:' ',count:9},{label:'Bad',count:-1}],last:'familie',settings:{palette:'unknown',shape:'heart',rotation:true},favorite:{shape:'circle'}});
assert.equal(restored.words.length,1);assert.equal(restored.words[0].today,0);assert.equal(restored.settings.palette,'observatory');assert.equal(restored.settings.shape,'heart');assert.equal(restored.favorite.shape,'circle');

function luminance(hex){const rgb=hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
for(const p of C.PALETTES)for(const theme of ['night','paper'])for(const color of p[theme]){
 const a=luminance(color),b=luminance(theme==='paper'?'#fcf9f0':'#172335');assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${p.id}/${theme}/${color} must be readable`);
}
const ui=fs.readFileSync('wordweb-studio.js','utf8'),html=fs.readFileSync('wordweb-studio.html','utf8');
assert(!/addXP|checkHabit|gratSave|addGratitudeWordFor|rpg_gratitude_v1|supabase/.test(ui));
assert.equal((ui.match(/localStorage\.setItem\(/g)||[]).length,1);
assert(html.includes('wordweb-core.js?v=20261123-1')&&html.includes('role="status"'));
console.log('PASS: new/large-word feedback, undo, true masks, priority/overflow, deterministic layout, Amsterdam weeks, safe restore, 8 palette contrasts and Lab-only persistence');
