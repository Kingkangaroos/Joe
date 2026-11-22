'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../wordweb-core');
const words=Array.from({length:300},(_,i)=>({key:'woord '+i,label:i===299?'Een zeer lange herinnering zonder dat die mag verdwijnen':'Woord '+i,count:1+i%70,today:0}));
for(const width of [280,375,720])for(const shape of C.SHAPES)for(const type of C.TYPES){
 const r=C.layoutAll(words,{width,shape:shape.id,type:type.id,last:'woord 299'});
 assert.equal(r.placed.length,300);assert.equal(r.hidden.length,0);assert.equal(new Set(r.placed.map(p=>p.word.key)).size,300);assert(r.height>0);
 for(let i=0;i<r.placed.length;i++){const p=r.placed[i];assert(p.size>=16);assert(p.box.x>=-.1&&p.box.x+p.box.w<=width+.1);assert(p.box.y>=0&&p.box.y+p.box.h<=r.height);assert.equal(p.lines.join('').replace(/\s/g,''),p.word.label.replace(/\s/g,''));for(const b of r.placed.slice(i+1))assert(!C.overlaps(p.box,b.box),'no word or multiline phrase overlaps');}
}
const blank=C.initial();assert(blank.words.every(w=>w.today===0),'no invented today colours in seed');for(let n=0;n<320;n++)assert(C.add(blank,'Herinnering '+n).ok);assert.equal(C.restore(blank).words.length,blank.words.length,'no 160-word restore truncation');
C.add(blank,'Een ander woord');assert(blank.words.find(w=>w.key==='herinnering 1').today>0,'the earlier input stays named today');
const yesterday={...blank,todayDate:'2001-01-01'};const next=C.restore(yesterday);assert(next.words.every(w=>w.today===0));assert.equal(next.last,null,'yesterday last word cannot keep a colour');
const old={version:1,todayDate:C.dateKey(),settings:{rotation:false},last:'rust',words:[{label:'Rust',count:13,today:2},{label:'Vrijheid',count:29,today:1},{label:'Muziek',count:14,today:1}]};const migrated=C.restore(old);assert.equal(migrated.words.find(w=>w.key==='rust').today,1);assert.equal(migrated.words.find(w=>w.key==='vrijheid').today,0);assert.equal(migrated.words.find(w=>w.key==='muziek').today,0);
const aggregate={a:{label:'Familie',count:50,lastDate:'2026-11-23'},b:{label:'Rust',count:30,lastDate:'2026-11-22'},c:{label:'Vrienden',count:10,lastDate:'2026-11-23'}};
let rendered=C.fromCanonical(aggregate,['Familie','Rust'],[], '2026-11-23');assert(rendered.find(w=>w.key==='familie').today);assert(rendered.find(w=>w.key==='rust').today);assert.equal(rendered.find(w=>w.key==='vrienden').today,0,'lastDate alone must never invent a colour');
rendered=C.fromCanonical(aggregate,['Familie','Rust','Zon'],[],'2026-11-23');assert.equal(rendered.length,4);assert(rendered.filter(w=>w.today).length===3);assert(rendered.some(w=>w.key==='zon'),'dated word stays visible if aggregate sync arrives later');
const nextDay=C.fromCanonical(aggregate,[],[],'2026-11-24');assert(nextDay.every(w=>!w.today));
assert.deepEqual(new Set(Array.from({length:4},(_,n)=>C.cycle(new Date('2026-11-23T12:00Z'),n).type)),new Set(C.TYPES.map(x=>x.id)));
// Execute the actual Home writer unchanged, with an isolated storage/XP fixture.
const html=fs.readFileSync('index.html','utf8');const source=html.match(/window\.gratAdd=function\(\)\{[\s\S]*?\n\};/)[0];
let date='2026-11-23',items={},days={},dated={},xp=0,mission=false,notifications=0;const input={value:''};
const sandbox={window:{addGratitudeWordFor(d,w){dated[d]??=[];if(!dated[d].includes(w))dated[d].push(w);},addXP(){xp++;},GamenfyWordweb:{noteAdded(){notifications++;}}},document:{getElementById(){return input;}},todayStr:()=>date,gratLoad:()=>structuredClone(items),gratSave:o=>items=structuredClone(o),gratDailyLoad:()=>structuredClone(days[date]||{}),gratDailySave:d=>days[date]=structuredClone(d),completeGratitudeMission:()=>{const newly=!mission;mission=true;return newly;},renderGratitude(){},showToast(){},String,Array,Number};
vm.runInNewContext(source,sandbox);input.value='Familie';sandbox.window.gratAdd();input.value='Rust';sandbox.window.gratAdd();input.value='Familie';sandbox.window.gratAdd();assert.equal(xp,1);assert.equal(notifications,3);assert.equal(items.familie.count,2);
const colors=C.fromCanonical(items,dated[date],days[date].gratitudeWords,date);assert.equal(colors.filter(w=>w.today).length,2,'all today inputs survive later entries and a reload');
const view=fs.readFileSync('wordweb-view.js','utf8'),adapter=fs.readFileSync('gratitude-wordweb.js','utf8');assert(view.includes('w.key===o.latest&&w.today>0'));assert(!adapter.includes('setItem('),'renderer never writes canonical data');assert(adapter.includes('root.gratAdd()'),'word click reuses the existing writer');assert(html.includes('window.GamenfyWordweb.noteAdded(word)'));
console.log('PASS: 300 full words, 48 shape/type/width cases, readable wrapped labels, no clipping/overlap/truncation, exact dated colours, day rollover/migration, font rotation, unchanged dated writer and once-daily XP');
