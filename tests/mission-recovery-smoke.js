'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const env={window:{crypto:require('node:crypto').webcrypto},TextEncoder,URL,Blob,setTimeout};
for (const file of ['backup-owner-binding.js','backup-restore-validator.js','mission-recovery.js']) vm.runInNewContext(source(file),env);
const R=env.window.GamenfyMissionRecovery, LOG=R.LOG;
const date='2026-12-10', other='2026-11-30', current='2026-12-14';
const saved='__gamenfy_mission_recovery_20261214', journal='__gamenfy_sync_dirty_v1:rpg';
const copy=o=>JSON.parse(JSON.stringify(o));
const device={
  [LOG]:{sleep:{[other]:true,[current]:true},walking:{[date]:true},hidden:{[date]:true},teeth:{[other]:true},workout:{[date]:true}},
  [saved]:{log:{sleep:{[date]:true},teeth:{[date]:true},screen_time:{'2026-11-31':true,'2026-09-09':true}}},
  [journal]:{items:{[LOG]:{generation:0,edits:{[JSON.stringify(['teeth',date])]:false,[JSON.stringify(['household',other])]:true},value:JSON.stringify({household:{[other]:true},screen_time:{[date]:true}})}}},
  rpg_habit_reset_v1:{teeth:'2026-12-01'},
  rpg_autohabit_v1:{['walking:'+date]:'manual-off'},
  rpg_character_v1:{xpLog:[
    {date,skill:'good_deed',amount:15,reason:'Habit: Good Deed'},
    {date,skill:'workout',amount:-15,reason:'Habit unchecked: Workout'},
    {date,skill:'workout',amount:15,reason:'Habit: Workout'},
    {date,skill:'nutrition',amount:15,reason:'Habit: Nutrition',private:true},
    {date,skill:'walking',amount:15,reason:'Auto: Steps (2026-07-14)'},
    {date,skill:'gratitude',amount:10,reason:'Gratitude ingevuld'},
    {date:current,skill:'meditation',amount:15,reason:'Habit: Mind ('+other+')'}
  ]},
  rpg_habits_v1:{teeth:{score:10,lastChecked:date}},
  rpg_daily_v1:{private:true}
};
const read=k=>JSON.stringify(device[k]);
const log=R.collect(read);
assert.deepEqual(copy(log),{sleep:{[date]:true,[other]:true},household:{[other]:true},good_deed:{[date]:true},meditation:{[other]:true}});
const base={restore_generation:'0',state_version:'18',data:{
  [LOG]:{sleep:{[date]:true},teeth:{[current]:true}},
  rpg_streak_v1:{best:9,days:{[current]:true}},
  rpg_character_v1:{xpLog:[{skill:'meditation',amount:-15,date:other,reason:'unchecked'}]},
  rpg_autohabit_v1:{['sleep:'+other]:'manual-off'},rpg_habit_reset_v1:{household:date},somethingElse:{keep:true}
}};
const delta=R.missing(log,base);
assert.deepEqual(copy(delta),{good_deed:{[date]:true}});
const migrated=copy(base);
migrated.data.rpg_autohabit_v1={__retrospective_v2_migrated:true,['walking:'+other]:true};
assert.equal(R.count(R.missing({walking:{[other]:true}},migrated)),0,'cleared automatic completion stays cleared');
for (const bad of [null,{}, {...base,restore_generation:1},{...base,state_version:null},{...base,data:{}}]) {
  assert.throws(()=>R.missing(log,bad),/baseline/);
}
const oldFile={version:3,app:'gamenfy',keys:{[LOG]:JSON.stringify(device[LOG])}};
assert.equal(R.readFile(oldFile).linked,false);
assert.throws(()=>R.readFile({...oldFile,version:4}),/file/);
assert.throws(()=>R.readFile({...oldFile,keys:{rpg_pin_v1:'x'}}),/file/);
assert.equal(R.readFile({app:'gamenfy-missions',version:1,log,owner:null,generation:0}).linked,false);
assert(!source('herstel.html').match(/(?:auth|sync|xp)\.js/));
assert(source('settings.html').includes('href="./herstel.html"'));
assert(!/localStorage\.(setItem|removeItem|clear)\(/.test(source('mission-recovery-ui.js')));
async function verifyUI(){
  // Minimal DOM harness runs the served controller, including verification reads.
  class Node {
    constructor(){this.children=[];this.hidden=true;this.disabled=false;this.checked=false;}
    replaceChildren(){this.children=[];}
    append(...items){this.children.push(...items.filter(x=>x instanceof Node));}
    querySelectorAll(q){return this.children.flatMap(n=>[...(n.type==='checkbox' && (q==='input'||n.checked)?[n]:[]),...n.querySelectorAll(q)]);}
    addEventListener(name,fn){this[name]=fn;}
  }
  const dom=Object.fromEntries([...source('herstel.html').matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Node()]));
  const document={getElementById:id=>dom[id],createElement:()=>new Node(),addEventListener(){}};
  const listeners={};
  env.window.addEventListener=(name,fn)=>{listeners[name]=fn;};
  let historyRequests=0, needsReauth=true, opened=false;
  env.window.open=()=>({location:{replace(url){opened=new URL(url).searchParams.get('auth')==='1';}}});
  let user='owner',server=copy(base),writeCount=0,readCount=0;
  const localStorage={getItem:k=>k==='gamenfy_last_account_v1'?'owner':read(k)};
  const auth={getSession:async()=>({data:{session:{access_token:'test'}}}),getUser:async()=>({data:{user:{id:user}}})};
  env.window.supabase={createClient:()=>({auth})};
  env.window.localStorage=localStorage;
  const canWrite=async(url,{method,body,headers})=>{
    assert.equal(headers.Authorization,'Bearer test');
    const domain='https://ttxjsoahmtennnufgeqx.supabase.co/functions/v1/';
    if (url.startsWith(domain+'fitbit-sync?')) {
      const flags=new URL(url).searchParams;
      if (flags.has('client_status')) return {ok:true,json:async()=>({ok:true,connected:!needsReauth,needsReauth})};
      assert.equal(method,'POST');
      if (flags.has('client_reauth')) return {ok:true,json:async()=>({ok:true,url:domain+'fitbit-sync?auth=1&ticket=local-test'})};
      assert(flags.has('client_history'));
      historyRequests++;
      if (needsReauth) return {status:409,ok:false,json:async()=>({error:'needs_reauth'})};
      return {ok:true,json:async()=>({ok:true,partial:['workout'],log:{
        sleep:{[date]:true,[other]:true},walking:{[date]:true,[current]:true},teeth:{[date]:true}
      }})};
    }
    assert(url.startsWith(domain+'gamenfy-'));
    if (method==='POST') {
      writeCount++;
      const args=JSON.parse(body);
      assert.equal(args.p_expected_version,18);
      assert.equal(args.p_expected_generation,0);
      assert.equal(args.p_key,'rpg');
      const expected=copy(base.data);
      expected[LOG].good_deed={[date]:true};
      expected.rpg_streak_v1.days[date]=true;
      assert.deepEqual(args.p_data,expected);
      server={...server,state_version:'19',data:args.p_data};
    } else readCount++;
    return {ok:true,json:async()=>({rows:{rpg:copy(server)}})};
  };
  vm.runInNewContext(source('mission-recovery-ui.js'),{...env,document,localStorage,fetch:canWrite});
  for(let i=0;i<80&&dom.review.hidden;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(dom.review.hidden,false,dom.status.textContent);
  assert.equal(dom.apply.textContent,'1 vinkje toevoegen');
  assert.equal(writeCount,0);
  assert.equal(readCount,1);
  user='other';
  await dom.apply.onclick();
  assert.equal(writeCount,0,'account switch stops the merge');
  user='owner';
  await dom.retry.onclick();
  await dom.apply.onclick();
  assert.equal(writeCount,1);
  assert.equal(readCount,4,'preview twice, compare fresh and verify result');
  assert.match(dom.headline.textContent,/1 vinkje teruggezet/);
  await dom.device.onclick();
  assert.equal(dom.review.hidden,true);
  const B=env.window.GamenfyOwnerBinding;
  const bad={...oldFile,version:4,owner:B.createManifest(await B.fingerprintUserId('other')),domains:{rpg:{cloudRestoreGeneration:0,data:{[LOG]:{walking:{[date]:true}}}}}};
  dom.file.files=[{size:1024,text:async()=>JSON.stringify(bad)}];
  await dom.file.onchange();
  assert.equal(dom.review.hidden,true);
  assert.match(dom.status.textContent,/niet overeen/);
  assert.equal(writeCount,1);
  assert.equal(historyRequests,0,'no historical measurement request without a tap');
  await dom.fitbit.onclick();
  assert.equal(dom.connect.hidden,false);
  await dom.connect.onclick();
  assert(opened);
  needsReauth=false;
  listeners.focus();
  for(let i=0;i<80&&dom.review.hidden;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(dom.source.textContent,'Via Fitbit');
  assert.match(dom.fitNote.textContent,/Workout/);
  assert.deepEqual(dom.list.querySelectorAll('input:checked').map(i=>[i.name,i.value]),[['walking',date]]);
  assert.equal(dom.save.hidden,true);
  assert.equal(writeCount,1,'connection and Fitbit lookup only prepare a preview');
}
(async()=>{
  let writes=0;
  const api={read:async()=>copy(base),write:async()=>{writes++;}};
  await assert.rejects(R.restore(api,{...base,state_version:17},delta),/conflict/);
  await assert.rejects(R.restore(api,base,{sleep:{[other]:true}}),/conflict/);
  assert.equal(writes,0);
  await assert.rejects(R.restore(api,base,delta),/verify/);
  assert.equal(writes,1);
  await verifyUI();
  console.log('Mission recovery preview, dated evidence, account guards, concurrent writes, merge and readback passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
