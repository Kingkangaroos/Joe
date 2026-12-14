// Standalone recovery. Never load the normal app sync or apply a whole device backup here.
(function (root) {
  'use strict';
  const names = Object.freeze({
    walking:'Stappen', sleep:'Slaap', workout:'Workout', teeth:'Tandenpoetsen',
    nutrition:'Voeding', household:'Huishouden', meditation:'Meditatie',
    gratitude:'Gratitude', good_deed:'Goede daad', budgeting:'Budgetteren', screen_time:'Schermtijd'
  });
  const LOG='rpg_habitlog_v1', AUTO='rpg_autohabit_v1', RESET='rpg_habit_reset_v1';
  const savedKey='__gamenfy_mission_recovery_20261214';
  const dirtyKey='__gamenfy_sync_dirty_v1:rpg';
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const object=x=>!!x && typeof x==='object' && !Array.isArray(x);
  function parsed(value) {
    try {
      const obj=typeof value==='string'?JSON.parse(value):value;
      return object(obj)?obj:{};
    } catch { return {}; }
  }
  function inWindow(day) {
    return typeof day==='string' && /^2026-\d\d-\d\d$/.test(day) &&
      day>='2026-09-10' && day<='2026-12-13' && Number.isFinite(Date.parse(day)) &&
      new Date(day).toISOString().slice(0,10)===day;
  }
  function add(log,key,date) {
    if (own(names,key) && inWindow(date)) (log[key] ||= {})[date]=true;
  }
  function eachDay(log,fn) {
    for (const key of Object.keys(names)) {
      for (const [day,value] of Object.entries(parsed(log?.[key]))) {
        if (value===true && inWindow(day)) fn(key,day);
      }
    }
  }
  function count(log) {
    let n=0;
    eachDay(log,()=>n++);
    return n;
  }
  // Ledger timestamps describe when the action was recorded. An explicit
  // parenthesized activity date always wins, including dates outside the gap.
  function audit(rows) {
    const latest={};
    for (const e of Array.isArray(rows)?rows:[]) {
      if (!e || e.private || typeof e.skill!=='string' || !own(names,e.skill) || typeof e.reason!=='string') continue;
      const date=e.reason.match(/\((\d{4}-\d{2}-\d{2})\)\s*$/)?.[1] || String(e.date).slice(0,10);
      const id=e.skill+':'+date;
      if (!inWindow(date) || own(latest,id)) continue;
      if (e.amount<0 || /\bunchecked\b/i.test(e.reason)) latest[id]=false;
      else if (e.amount===15 && /^(Habit: |Auto: )/.test(e.reason)) latest[id]=true;
    }
    return latest;
  }
  function blocked(state,key,date,decisions) {
    const id=key+':'+date, reset=state[RESET]?.[key];
    return state[AUTO]?.[id]==='manual-off' || (reset && date<reset) ||
      (state[AUTO]?.__retrospective_v2_migrated===true && state[AUTO]?.[id]===true && !state[LOG]?.[key]?.[date]) ||
      state[LOG]?.[key]?.[date]===false || decisions[id]===false;
  }
  // Only booleans for public missions leave this function. Ignore cached levels,
  // incomplete checklists, notes, PIN-protected missions and dates outside the incident.
  function collect(get) {
    const state={};
    for (const key of [LOG,AUTO,RESET]) state[key]=parsed(get(key));
    const saved=parsed(get(savedKey));
    const dirty=parsed(get(dirtyKey)).items?.[LOG];
    const pending=dirty && (dirty.generation??0)===0 ? dirty : null;
    const history=audit(parsed(get('rpg_character_v1')).xpLog);
    const out={};
    function consider(key,day) {
      if (pending?.removed || pending?.edits?.[JSON.stringify([key,day])]===false) return;
      if (!blocked(state,key,day,history)) add(out,key,day);
    }
    eachDay(state[LOG],consider);
    eachDay(saved.log,consider);
    if (pending) eachDay(parsed(pending.value),(key,day)=>{
      if (pending.edits?.[JSON.stringify([key,day])]===true) consider(key,day);
    });
    for (const [id,done] of Object.entries(history)) if (done) consider(...id.split(':'));
    return out;
  }
  function readFile(file) {
    if (file?.app==='gamenfy-missions' && file.version===1) {
      const log={};
      eachDay(file.log,(key,date)=>add(log,key,date));
      if (file.owner && !root.GamenfyOwnerBinding.inspectManifest(file.owner).valid) throw Error('file');
      return {log,owner:file.owner,linked:file.generation===0 && !!file.owner};
    }
    const validation=root.GamenfyRestoreValidator.validateBackup(file);
    if (!validation.valid || ![2,3,4].includes(file.version)) throw Error('file');
    const rpg=file.domains?.rpg;
    const log=collect(key=> {
      if (key===savedKey || key===dirtyKey) return null;
      if (object(rpg?.data)) return rpg.data[key];
      return file.keys[key];
    });
    return {log,owner:file.owner,linked:file.version===4 && rpg?.cloudRestoreGeneration===0 && object(rpg?.data)};
  }
  function validRow(row) {
    return object(row) && [0,'0'].includes(row.restore_generation) &&
      /^[1-9]\d*$/.test(String(row.state_version)) && Number.isSafeInteger(Number(row.state_version)) &&
      object(row.data) && object(row.data[LOG]) && object(row.data.rpg_streak_v1?.days) &&
      [AUTO,RESET].every(k=>!own(row.data,k)||object(row.data[k])) &&
      Object.keys(names).every(k=>!own(row.data[LOG],k)||object(row.data[LOG][k]));
  }
  function missing(source,row) {
    if (!validRow(row)) throw Error('baseline');
    const data=row.data, decisions=audit(data.rpg_character_v1?.xpLog), out={};
    eachDay(source,(key,day)=>{
      if (!own(data[LOG][key]||{},day) && !blocked(data,key,day,decisions)) add(out,key,day);
    });
    return out;
  }
  // Always re-read before writing. There is deliberately no retry on version change.
  async function restore(api,preview,selected) {
    const fresh=await api.read();
    if (!validRow(preview) || !validRow(fresh) ||
        String(fresh.state_version)!==String(preview.state_version)) throw Error('conflict');
    const delta=missing(selected,fresh);
    if (count(delta)===0 || count(delta)!==count(selected)) throw Error('conflict');
    const data=JSON.parse(JSON.stringify(fresh.data));
    eachDay(delta,(key,day)=>{
      add(data[LOG],key,day);
      data.rpg_streak_v1.days[day]=true;
    });
    await api.write({p_key:'rpg',p_expected_generation:0,p_expected_version:Number(fresh.state_version),p_data:data});
    const result=await api.read();
    if (!validRow(result) || Number(result.state_version)<=Number(fresh.state_version)) throw Error('verify');
    eachDay(delta,(key,day)=>{
      if (result.data[LOG][key]?.[day]!==true || result.data.rpg_streak_v1.days[day]!==true) throw Error('verify');
    });
    return result;
  }
  root.GamenfyMissionRecovery={names,collect,readFile,count,missing,restore,eachDay,validRow,LOG};
})(window);
