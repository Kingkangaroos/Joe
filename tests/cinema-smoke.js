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
const root=path.join(__dirname,'..');
const source=file=>fs.readFileSync(path.join(root,file),'utf8');
vm.runInNewContext(source('xp.js'),sandbox);
const key='rpg_character_v1';
const initial=window.getCharacter();
initial.skills.superiority.xp=82;
initial.cinema={watched:{0:[false,true]}};
localStorage.setItem(key,JSON.stringify(initial));
const complete=['claim','evidence','uncertainty'];
assert.equal(window.saveCinemaReview(0,complete),false);
const state=window.getCharacter();
state.cinema.watched[0][0]=true;
localStorage.setItem(key,JSON.stringify(state));
assert.equal(window.saveCinemaReview(0,['a','b','  ']),false);
assert.equal(window.saveCinemaReview(0,complete),true);
assert.equal(window.saveCinemaReview(0,['new','b','c']),false);
assert.equal(window.getCharacter().skills.superiority.xp,132);
assert.equal(window.getCharacter().xpLog.length,1);
assert.equal(window.getCharacter().cinema.reviews[0].answers[0],'new');
assert.equal(window.addXP('superiority',1,'study').newXP,133);
const data=source('cinema.js');
const phases=vm.runInNewContext(data.slice(data.indexOf('const phases'),data.indexOf('const key ='))+'phases');
assert.equal(phases.length,7);
assert.equal(new Set(phases.flatMap(p=>p.slice(2,-1).map(f=>f[0]))).size,30);
for(const phase of phases)assert.match(phase.at(-1)[1],/^https:/);
assert.ok(source('character.html').includes("hash === 'cinema'"));

// Exercise real native dialog and controls on runners with Chrome installed.
const {spawnSync}=require('node:child_process');
const os=require('node:os');
const chrome='google-chrome';
if(spawnSync(chrome,['--version']).status===0) {
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cinema-'));
  try{
    for(const f of ['xp.js','cinema.js','cinema.css'])fs.copyFileSync(path.join(root,f),path.join(temp,f));
    const page=path.join(temp,'index.html');
    fs.writeFileSync(page,`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="cinema.css">
    <body><button data-cinema>Films</button><script src="xp.js"></script><script src="cinema.js"></script>
    <script>
    try{
      const click=s=>document.querySelector(s).click();
      click('[data-cinema]');
      const dialog=document.querySelector('#cinema');
      if(!dialog.open)throw Error('closed');
      let n=0;
      for(let i=6;i>=0;i--){
        click('[data-phase="'+i+'"]');
        n+=dialog.querySelectorAll('article').length;
        if(dialog.scrollWidth>dialog.clientWidth)throw Error('overflow');
      }
      click('[data-film="0"]');
      dialog.querySelectorAll('textarea').forEach(t=>t.value='example');
      click('[data-save]');click('[data-save]');
      click('[data-next]');click('[data-phase="0"]');
      if(n!==30||!dialog.querySelector('input').checked||dialog.querySelector('textarea').value!=='example'||getCharacter().skills.superiority.xp!==50)throw Error('progress');
      click('[data-close]');
      document.body.textContent=dialog.open?'close failed':'cinema passed';
    }catch(e){document.body.textContent=String(e)}
    </script>`);
    const run=spawnSync(chrome,['--headless','--disable-gpu','--no-first-run','--window-size=390,800','--user-data-dir='+path.join(temp,'profile'),'--dump-dom','file://'+page],{timeout:25000,encoding:'utf8'});
    assert.ok(run.stdout.includes('>cinema passed</body>'),run.stdout.slice(-400)+run.stderr.slice(-400));
  } finally {fs.rmSync(temp,{recursive:true,force:true});}
}
console.log('Cinema checks passed');
