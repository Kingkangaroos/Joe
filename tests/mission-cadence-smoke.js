'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

class Storage{
  constructor(){this.values=new Map();}
  getItem(k){return this.values.has(k)?this.values.get(k):null;}
  setItem(k,v){this.values.set(k,String(v));}
  removeItem(k){this.values.delete(k);}
}
const localStorage=new Storage();
const window={addEventListener(){},dispatchEvent(){}};
const document={readyState:'loading',body:{appendChild(){}},addEventListener(){},getElementById(){return null;},createElement(){return {style:{},innerHTML:'',id:''};}};
const sandbox={window,document,localStorage,console,Date,Math,JSON,Object,Number,String,Array,setTimeout(){return 1;},clearTimeout(){},setInterval(){return 1;},fetch:async()=>({ok:false,json:async()=>[]})};
let now;
sandbox.Date=class extends Date {
  constructor(...args){super(...(args.length?args:[now+'T12:00:00']));}
  static now(){return +new this();}
};
now='2026-12-21';
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','xp.js'),'utf8'),sandbox,{filename:'xp.js'});
const logKey='rpg_habitlog_v1';
function check(key,dates,today,expected){
  now=today;
  const log=JSON.stringify({[key]:Object.fromEntries(dates.map(d=>[d,true]))});
  localStorage.setItem(logKey,log);
  const xp=localStorage.getItem('rpg_character_v1');
  assert.equal(window.recomputeHabitFromLog(key).score,expected,key+' '+today);
  for(let i=0;i<2;i++)assert.equal(window.getHabits()[key].score,expected);
  assert.equal(localStorage.getItem(logKey),log);
  assert.equal(localStorage.getItem('rpg_character_v1'),xp);
}
const mon='2026-12-14',wed='2026-12-16',fri='2026-12-18',sun='2026-12-20',next='2026-12-21';
const days=['2026-12-12','2026-12-13',mon];
check('budgeting',days,'2026-12-17',3);
now=fri;
assert.equal(window.getHabits().budgeting.score,2);
check('budgeting',days,next,1);
check('budgeting',[...days,'2026-12-17'],sun,4);
check('household',days,wed,3);
check('household',days,'2026-12-17',2);
check('household',[...days,wed,fri],sun,5);
check('steps',days,wed,2);
check('workout',[mon,wed],sun,2);
assert.equal(window.getMissionProgress('workout').weekCount,2);
now=next;
assert.equal(window.getHabits().workout.score,1);
assert.equal(window.getMissionProgress('workout').weekCount,0);
check('workout',[mon,wed,sun],next,3);
check('workout',[mon,wed],next,1);
check('workout',[mon,wed,fri,next],next,4);
check('workout',[mon,wed,fri],'2027-01-04',1);
check('workout',[],next,0);
check('workout',Array.from({length:14},(_,i)=>'2026-12-'+(i+10)),'2026-12-24',10);
check('household',['2026-03-28','2026-03-30'],'2026-04-01',2);
localStorage.setItem('rpg_habit_reset_v1',JSON.stringify({household:wed}));
check('household',[mon,wed],fri,1);
console.log('Mission cadence OK');
