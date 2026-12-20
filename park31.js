/* Park 3.1 — Daily Mission companion HQ integration
   Performed-by: ChatGPT (OpenAI), 2026-08-31; membership pass 2026-09-03.
   Public membership remains canonical under the hood. On Joey's personal Home,
   the anonymized Discipline quest is presented in the same roster as every
   other Daily Mission. Gardening stays out of Home while both underlying
   private skills and their history remain available behind the Skills PIN.
*/
(function(){
  'use strict';

  var KEY='walking';
  var VERSION='1.20';
  var PUBLIC_MISSIONS=[
    {key:'budgeting',label:'Budgeting',emoji:'💰',dir:'budgeting'},
    {key:'sleep',label:'Sleep',emoji:'😴',dir:'sleep'},
    {key:'nutrition',label:'Nutrition',emoji:'🥗',dir:'nutrition'},
    {key:'walking',label:'Steps',emoji:'👟',dir:'steps'},
    {key:'teeth',label:'Brush Teeth',emoji:'🦷',dir:'teeth'},
    {key:'household',label:'Household',emoji:'🧹',dir:'household'},
    {key:'meditation',label:'Meditation',emoji:'🧘',dir:'meditation'},
    {key:'gratitude',label:'Gratitude',emoji:'🙏',dir:'gratitude'},
    {key:'good_deed',label:'Good Deed',emoji:'❤️',dir:'good-deed'},
    {key:'screen_time',label:'Screen Time',emoji:'📵',dir:'screen-time'},
    {key:'workout',label:'Workout + Mobility',emoji:'🏋️',dir:'workout'}
  ];
  var PRIVATE_MISSIONS=[
    {key:'weed_control',label:'Gardening',emoji:'🌿',dir:'no-weed',private:true},
    {key:'no_porn',label:'Discipline',emoji:'⚡',dir:'discipline',private:true}
  ];
  var MISSIONS=PUBLIC_MISSIONS.concat(PRIVATE_MISSIONS);
  var DISPLAY_MISSIONS=[
    'budgeting','sleep','nutrition','walking','teeth','household',
    'meditation','gratitude','good_deed','screen_time','no_porn','workout'
  ].map(function(key){return MISSIONS.find(function(item){return item.key===key;});}).filter(Boolean);
  var stage,button,art,levelEl,stateEl,sourceEl,copyEl,levelsEl,progressEl,lightEl,errorEl,rosterEl,rosterCountEl;
  var modal,modalArt,modalTitle,modalMeta,modalLevel,modalState,modalProgress,modalStatus,prevEl,nextEl,liveResetEl,missionToggleEl;
  var celebration,celebrationTitle,celebrationMeta,celebrationTimer=null;
  var current={raw:0,art:1,source:'empty'};
  var artworkReady={budgeting:true,sleep:true,nutrition:true,walking:true,teeth:true,household:true,meditation:true,gratitude:true,good_deed:true,screen_time:true,workout:true,weed_control:true,no_porn:true};
  var litUntil={},observedLevels={};
  var tries=0,pollId=null,missionMode=false,publicOnlyMode=false,homeSurface=false,selected=null,preview=null;

  function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
  function hostWindow(){
    try{
      if(window.parent&&window.parent!==window&&typeof window.parent.getHabits==='function')return window.parent;
    }catch(e){}
    return window;
  }
  function previewLevel(){
    var value=new URLSearchParams(location.search).get('level');
    if(value===null)return null;
    var n=Number(value);
    return Number.isFinite(n)&&n>=0&&n<=10?Math.round(n):null;
  }
  function levelInfo(mission){
    mission=mission||PUBLIC_MISSIONS.find(function(item){return item.key===KEY;})||PUBLIC_MISSIONS[0];
    var forced=mission.key===KEY?previewLevel():null;
    if(forced!==null)return {raw:forced,art:clamp(forced+1,1,10),source:'preview'};
    var w=hostWindow();
    if(mission.private){
      // Visual consistency only. Never change the private skill's XP or history.
      // Visual score uses the last year only: +1 done, -1 missed, bounded 0–10.
      // Today is not missed while the user still has time to complete it.
      var privateScore=0;
      for(var day=365;day>=0;day--){
        if(doneOn(mission,dateDaysAgo(day)))privateScore=clamp(privateScore+1,0,10);
        else if(day>0)privateScore=clamp(privateScore-1,0,10);
      }
      return {raw:privateScore,art:clamp(privateScore+1,1,10),source:'private-daily'};
    }
    try{
      var habits=(w.getHabits&&w.getHabits())||{};
      var n=Number((habits[mission.key]||{}).score);
      // L1 is the resting baseline: the very first completion must reveal L2.
      // Keep the canonical 0–10 score intact; ten existing images cap at L10.
      if(Number.isFinite(n))return {raw:clamp(Math.round(n),0,10),art:clamp(Math.round(n)+1,1,10),source:'habit'};
    }catch(e){}
    try{
      var local=JSON.parse(localStorage.getItem('rpg_habits_v1'))||{};
      var score=Number((local[mission.key]||{}).score);
      if(Number.isFinite(score))return {raw:clamp(Math.round(score),0,10),art:clamp(Math.round(score)+1,1,10),source:'local-habit'};
    }catch(e){}
    return {raw:0,art:1,source:'empty'};
  }
  function assetUrl(level,mission){
    mission=mission||PUBLIC_MISSIONS.find(function(item){return item.key===KEY;})||PUBLIC_MISSIONS[0];
    level=clamp(Math.round(Number(level)||1),1,10);
    return 'img/lab/park31/'+mission.dir+'/l'+String(level).padStart(2,'0')+'.webp?v='+(mission.key==='teeth'?'teeth-alpha-20261026':VERSION);
  }
  function state(level){
    level=clamp(Math.round(Number(level)||0),0,10);
    if(level<=2)return 'STARTER';
    if(level<=4)return 'APPRENTICE';
    if(level<=6)return 'ADVANCED';
    if(level<=9)return 'EXPERT';
    return 'MASTER';
  }
  function sourceLabel(source){return source==='preview'?'PREVIEW MODE':source==='empty'?'LIVE · NO SCORE YET':'LIVE · DAILY MISSION LEVEL';}
  function buildLevels(){
    if(!levelsEl)return;
    levelsEl.innerHTML=Array.from({length:10},function(_,index){
      var level=index+1;
      return '<span class="p31-level" data-level="'+level+'" aria-label="Level '+level+'">'+level+'</span>';
    }).join('');
  }
  function artworkLabel(mission){
    return '10 evolution levels';
  }
  function missionCopy(mission){
    var w=hostWindow(),def={};
    try{def=(w.RPG_DEFAULT_SKILLS||{})[mission.key]||{};}catch(e){}
    var text=String(def.habitDesc||def.why||'').trim();
    if(text)return text;
    var fallback={
      budgeting:'Blijf bewust binnen je budget en houd je geldplan actueel.',
      nutrition:'Eet vandaag zoals je toekomstige lichaam nodig heeft.',
      teeth:'Poets je tanden en houd je mondroutine op orde.',
      household:'Doe vandaag één echte reset van je huis.',
      meditation:'Neem bewust tijd om je aandacht stil te zetten.',
      gratitude:'Schrijf vandaag minimaal één ding op waar je dankbaar voor bent.',
      good_deed:'Doe vandaag bewust iets goeds voor iemand anders.',
      screen_time:'Houd gedachteloos schermgebruik vandaag onder controle.',
      workout:'Een workout of mobility-sessie thuis (maximaal 20 minuten) telt als Daily Mission.',
      weed_control:'Blijf vandaag binnen je afgesproken gardening-grens.',
      no_porn:'Houd vandaag je discipline-afspraak.'
    };
    return fallback[mission.key]||artworkLabel(mission);
  }
  function notifyEmbedHeight(){
    if(window.parent===window)return;
    (typeof requestAnimationFrame==='function'?requestAnimationFrame:function(fn){fn();})(function(){
      try{
        var h=Math.ceil(Math.max(document.body.scrollHeight,document.documentElement.scrollHeight));
        window.parent.postMessage({type:'gamenfy:park31-height',height:h},location.origin);
      }catch(e){}
    });
  }
  function rosterCard(mission){
    var info=levelInfo(mission),ready=!!artworkReady[mission.key],done=missionMode&&isDone(mission);
    var neglected=mission.key!=='workout'&&missionMode&&!done&&inactivityDays(mission)>=(mission.key==='budgeting'?4:3);
    var lit=(litUntil[mission.key]||0)>Date.now();
    var selectedNow=!!(selected&&selected.key===mission.key);
    var instruction=done?'Vandaag voltooid':(neglected?'HELP · Tik om te openen':(info.raw===0?'Slapend · voltooi om te wekken':'Tik om te openen'));
    var host=hostWindow();
    var progress=missionMode&&host.getMissionProgress&&host.getMissionProgress(mission.key,viewedDay());
    if(progress&&mission.key==='workout')instruction=progress.weekCount+'/3 deze week'+(progress.weekCount>=3?' ✓':'');
    else if(progress&&progress.rest&&!done)instruction='Rustdag · optioneel';
    else if(progress&&!done&&!neglected)instruction=mission.key==='budgeting'?'Elke 3 dagen':'Om de dag';
    var slotClass='p31-slot'+(ready?' is-ready':' is-waiting')+(done?' is-done':'')+(neglected?' is-neglected':'')+(lit?' is-lit':'')+(selectedNow?' is-selected':'')+(info.raw===0?' is-zero':'');
    return '<div class="p31-slot-wrap'+(done?' is-done':'')+'">'
      +'<button class="'+slotClass+'" type="button" data-mission="'+mission.key+'"'+(ready?'':' disabled')+' aria-pressed="'+(done?'true':'false')+'"'+(selectedNow?' aria-current="true"':'')+'>'
      +'<span class="p31-slot-art">'+(ready?'<img src="'+assetUrl(info.art,mission)+'" alt="" draggable="false">':mission.emoji)+(info.raw===0?'<span class="p31-dormant" aria-hidden="true">Zzz</span>':'')+(neglected?'<span class="p31-help" aria-hidden="true">HELP</span>':'')+'</span>'
      +'<span class="p31-slot-copy"><strong>'+mission.label+'</strong><small title="'+artworkLabel(mission)+'">'+missionCopy(mission)+'</small><em>'+(missionMode?instruction:(ready?'Tik om te openen':'artwork pending'))+'</em></span>'
      +'<span class="p31-slot-level">L'+info.art+'</span></button>'
      +(missionMode?'<button class="p31-check'+(done?' is-done':'')+'" type="button" data-p31-toggle="'+mission.key+'" aria-label="'+(done?'Maak '+mission.label+' ongedaan':'Voltooi '+mission.label+' vandaag')+'" aria-pressed="'+(done?'true':'false')+'">'+(done?'✓':'')+'</button>':'')
      +'</div>';
  }
  function viewedDay(){
    var w=hostWindow();
    try{if(typeof w.viewedDateStr==='function')return w.viewedDateStr();}catch(e){}
    var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function dateDaysAgo(days){
    var parts=viewedDay().split('-').map(Number),date=new Date(parts[0],parts[1]-1,parts[2]);
    date.setDate(date.getDate()-days);
    return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  }
  function doneOn(mission,date){
    try{
      if(mission.private){
        var daily=JSON.parse(localStorage.getItem('rpg_daily_v1:'+date))||{};
        return !!(daily.quests&&daily.quests[mission.key]&&daily.quests[mission.key].done);
      }
      var log=JSON.parse(localStorage.getItem('rpg_habitlog_v1'))||{};
      return !!(log[mission.key]&&log[mission.key][date]);
    }catch(e){return false;}
  }
  function isDone(mission){return doneOn(mission,viewedDay());}
  function inactivityDays(mission){
    for(var days=0;days<14;days++)if(doneOn(mission,dateDaysAgo(days)))return days;
    return 14;
  }
  function celebrateLevelUp(mission,fromLevel,toLevel){
    if(homeSurface&&hostWindow().GamenfyHabitEvolution){
      hostWindow().GamenfyHabitEvolution.play({key:mission.key,label:mission.label,from:clamp(fromLevel+1,1,10),to:clamp(toLevel+1,1,10),oldSrc:assetUrl(clamp(fromLevel+1,1,10),mission),newSrc:assetUrl(clamp(toLevel+1,1,10),mission)});
      return;
    }
    if(!celebration||toLevel<=fromLevel)return;
    clearTimeout(celebrationTimer);
    celebrationTitle.textContent=mission.label;
    celebrationMeta.textContent='LEVEL '+clamp(toLevel+1,1,10);
    litUntil[mission.key]=Date.now()+5000;
    celebration.hidden=false;
    var slot=rosterEl&&typeof rosterEl.querySelector==='function'?rosterEl.querySelector('[data-mission="'+mission.key+'"]'):null;
    if(slot)slot.classList.add('is-level-up','is-lit');
    celebrationTimer=setTimeout(function(){
      celebration.hidden=true;
      if(slot)slot.classList.remove('is-level-up');
    },2200);
  }
  function toggleMission(mission){
    var w=hostWindow(),before=levelInfo(mission).raw,result;
    try{
      if(mission.private&&typeof w.togglePrivateQuest==='function')result=w.togglePrivateQuest(mission.key);
      else if(!mission.private&&typeof w.toggleMission==='function')result=w.toggleMission(mission.key);
      else return;
      setTimeout(function(){
        var after=levelInfo(mission).raw;
        refresh();
        if(!homeSurface&&result===true&&after>before)celebrateLevelUp(mission,before,after);
      },0);
    }catch(e){}
  }
  function openMission(key){
    if(homeSurface && (key === 'budgeting' || key === 'workout') && typeof hostWindow().openMissionDetail === 'function'){
      hostWindow().openMissionDetail(key);
      return;
    }
    if(key==='household'&&homeSurface&&typeof hostWindow().openHouseholdChecklist==='function'){
      hostWindow().openHouseholdChecklist();
      return;
    }
    selected=MISSIONS.find(function(item){return item.key===key;})||null;
    preview=null;
    if(selected&&selected.private&&homeSurface){
      var w=hostWindow();
      if(typeof w.gamenfyOpenPrivateMission==='function')w.gamenfyOpenPrivateMission(selected.key);
      selected=null;
      return;
    }
    if(!selected||!modal)return;
    updateModal();
    modal.hidden=false;
    document.body.classList.add('p31-modal-open');
    renderRoster();
    setTimeout(function(){if(modalTitle&&typeof modalTitle.focus==='function')modalTitle.focus();},0);
  }
  function closeModal(){
    if(modal)modal.hidden=true;
    document.body.classList.remove('p31-modal-open');
    selected=null;preview=null;renderRoster();
  }
  function shownLevel(){
    if(!selected)return 1;
    return preview===null?levelInfo(selected).art:preview;
  }
  function updateModal(){
    if(!selected||!modalArt)return;
    var info=levelInfo(selected),shown=shownLevel(),done=missionMode&&isDone(selected);
    var displayLevel=shown;
    var url=assetUrl(shown,selected);
    if(modalArt.getAttribute('src')!==url)modalArt.setAttribute('src',url);
    modalArt.alt=selected.label+' companion preview at level '+shown;
    if(modalArt.parentElement)modalArt.parentElement.classList.toggle('is-zero',displayLevel===0&&preview===null);
    modalTitle.textContent=selected.label;
    modalMeta.textContent=(preview===null?'LIVE LEVEL · '+info.art:'PREVIEW '+shown+' · LIVE '+info.art);
    modalLevel.textContent='Level '+displayLevel;
    modalState.textContent=state(displayLevel);
    modalProgress.style.width=(clamp(displayLevel,0,10)*10)+'%';
    modalStatus.textContent=preview!==null
      ?'Alleen preview — je live level blijft '+info.art+'.'
      :(missionMode?(done?'Vandaag voltooid · tik het ronde vinkje om ongedaan te maken.':'Nog niet voltooid · tik het ronde vinkje op de kaart om af te ronden.'):'Live level uit Daily Missions.');
    liveResetEl.disabled=preview===null;
    missionToggleEl.hidden=!missionMode;
    missionToggleEl.disabled=preview!==null;
    missionToggleEl.classList.toggle('is-undo',done);
    missionToggleEl.textContent=preview!==null?'Ga terug naar live om te wijzigen':(done?'Ongedaan maken':'Voltooi vandaag');
    prevEl.disabled=false;
    nextEl.disabled=false;
  }
  function stepPreview(delta){
    if(!selected)return;
    preview=clamp(shownLevel()+delta,1,10);
    updateModal();
  }
  function resetPreview(){preview=null;updateModal();}
  function slotFrom(target){return target&&typeof target.closest==='function'?target.closest('[data-mission]'):null;}
  function toggleFrom(target){return target&&typeof target.closest==='function'?target.closest('[data-p31-toggle]'):null;}
  function missionByKey(key){return MISSIONS.find(function(item){return item.key===key;})||null;}
  function onRosterClick(event){
    var toggle=toggleFrom(event.target);
    if(toggle){
      if(typeof event.preventDefault==='function')event.preventDefault();
      if(typeof event.stopPropagation==='function')event.stopPropagation();
      var toggleMissionDef=missionByKey(toggle.dataset.p31Toggle);
      if(toggleMissionDef&&missionMode)toggleMission(toggleMissionDef);
      return;
    }
    var slot=slotFrom(event.target);
    if(!slot||slot.disabled)return;
    var mission=missionByKey(slot.dataset.mission);
    if(mission)openMission(mission.key);
  }
  function notifyMissionSummary(){
    if(window.parent===window||!window.parent||typeof window.parent.postMessage!=='function')return;
    var shown=publicOnlyMode?PUBLIC_MISSIONS:DISPLAY_MISSIONS;
    var levels=shown.map(function(mission){return levelInfo(mission).art;});
    var total=levels.reduce(function(sum,value){return sum+Number(value||0);},0);
    var overall=levels.length?Math.round((total/levels.length)*10)/10:0;
    var completed=missionMode?shown.filter(function(mission){return isDone(mission);}).length:0;
    try{window.parent.postMessage({type:'gamenfy:park31-summary',overallLevel:overall,missionCount:shown.length,completedToday:completed},location.origin);}catch(e){}
  }
  function renderRoster(){
    if(!rosterEl)return;
    var shown=publicOnlyMode?PUBLIC_MISSIONS:DISPLAY_MISSIONS;
    var markup=shown.map(rosterCard).join('');
    if(rosterEl.innerHTML!==markup)rosterEl.innerHTML=markup;
    rosterCountEl.textContent=shown.length+' missions';
    notifyMissionSummary();
    notifyEmbedHeight();
  }
  function probeRoster(){
    MISSIONS.filter(function(mission){return mission.key!==KEY;}).forEach(function(mission){
      var image=new Image(),info=levelInfo(mission);
      image.onload=function(){if(artworkReady[mission.key]!==true){artworkReady[mission.key]=true;renderRoster();}};
      image.onerror=function(){if(artworkReady[mission.key]!==false){artworkReady[mission.key]=false;renderRoster();}};
      image.src=assetUrl(info.art,mission);
    });
  }
  function render(){
    if(!stage||!art)return;
    var stepsMission=PUBLIC_MISSIONS.find(function(item){return item.key===KEY;});
    current=levelInfo(stepsMission);
    var url=assetUrl(current.art,stepsMission);
    if(art.getAttribute('src')!==url){
      stage.classList.add('is-loading');
      errorEl.hidden=true;
      art.setAttribute('src',url);
    }
    art.alt='Steps companion at level '+current.art;
    stage.classList.toggle('is-zero',current.raw===0);
    stage.dataset.liveLevel=String(current.raw);
    stage.dataset.artLevel=String(current.art);
    levelEl.textContent='LEVEL '+current.art;
    stateEl.textContent=state(current.art);
    sourceEl.textContent=sourceLabel(current.source);
    copyEl.textContent='Live evolution · level '+current.art+' of 10';
    progressEl.style.width=(clamp(current.art,1,10)*10)+'%';
    levelsEl.querySelectorAll('[data-level]').forEach(function(node){
      var active=Number(node.dataset.level)===current.art;
      node.classList.toggle('is-current',active);
      if(active)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
    });
    renderRoster();
  }
  function preload(){
    MISSIONS.forEach(function(mission){
      var info=levelInfo(mission),levels=[info.art,info.art-1,info.art+1];
      var seen={};
      levels.forEach(function(level){
        level=clamp(level,1,10);
        var url=assetUrl(level,mission);
        if(seen[url])return;
        seen[url]=true;
        var image=new Image();image.src=url;
      });
    });
  }
  function toggleLight(){
    var lit=!stage.classList.contains('is-lit');
    stage.classList.toggle('is-lit',lit);
    button.setAttribute('aria-pressed',String(lit));
    button.setAttribute('aria-label',lit?'Turn the park light off':'Turn the park light on');
    lightEl.textContent=lit?'Park light on':'Park light off';
  }
  function rememberLevels(){MISSIONS.forEach(function(m){observedLevels[m.key]=levelInfo(m).raw;});}
  function refresh(){render();if(selected&&modal&&!modal.hidden)updateModal();rememberLevels();}
  function onMissionChange(event){
    var detail=(event&&event.detail)||{},mission=missionByKey(detail.key),before=observedLevels[detail.key];
    refresh();
    if(!homeSurface||!mission)return;
    if(detail.done===false){if(hostWindow().GamenfyHabitEvolution)hostWindow().GamenfyHabitEvolution.cancel(mission.key);return;}
    var after=levelInfo(mission).raw;
    if(detail.done===true&&typeof before==='number'&&after>before)celebrateLevelUp(mission,before,after);
  }
  function bind(){
    button.addEventListener('click',toggleLight);
    rosterEl.addEventListener('click',onRosterClick);
    document.querySelectorAll('[data-p31-close]').forEach(function(node){node.addEventListener('click',closeModal);});
    prevEl.addEventListener('click',function(){stepPreview(-1);});
    nextEl.addEventListener('click',function(){stepPreview(1);});
    liveResetEl.addEventListener('click',resetPreview);
    missionToggleEl.addEventListener('click',function(){if(selected&&missionMode&&preview===null)toggleMission(selected);});
    document.addEventListener('keydown',function(event){if(event.key==='Escape'&&modal&&!modal.hidden)closeModal();});
    art.addEventListener('load',function(){stage.classList.remove('is-loading');errorEl.hidden=true;});
    art.addEventListener('error',function(){stage.classList.remove('is-loading');errorEl.hidden=false;});
    window.addEventListener('storage',function(event){if(!event.key||event.key==='rpg_habits_v1'||event.key==='rpg_habitlog_v1'||String(event.key).indexOf('rpg_daily_v1:')===0)refresh();});
    window.addEventListener('gamenfy:daily-mission-change',onMissionChange);
    window.addEventListener('gamenfy:auto-habits-changed',refresh);
    window.addEventListener('gamenfy:remote-state-applied',refresh);
    try{
      if(window.parent&&window.parent!==window){
        window.parent.addEventListener('gamenfy:daily-mission-change',onMissionChange);
        window.parent.addEventListener('gamenfy:auto-habits-changed',refresh);
        window.parent.addEventListener('gamenfy:remote-state-applied',refresh);
      }
    }catch(e){}
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});
    pollId=setInterval(function(){if(!document.hidden)refresh();},5000);
  }
  function init(){
    tries++;
    var w=hostWindow();
    if(typeof w.getHabits!=='function'&&tries<100){setTimeout(init,75);return;}
    var params=new URLSearchParams(location.search);
    missionMode=params.get('mode')==='missions';
    publicOnlyMode=params.get('privacy')==='public';
    homeSurface=params.get('surface')==='home';
    if(params.get('embed')==='1')document.body.classList.add('p31-embedded');
    if(missionMode)document.body.classList.add('p31-mission-mode');
    if(homeSurface)document.body.classList.add('p31-home');
    if(window.parent!==window)window.addEventListener('load',notifyEmbedHeight,{once:true});
    window.addEventListener('resize',notifyEmbedHeight);
    stage=document.getElementById('p31Stage');button=document.getElementById('p31Companion');art=document.getElementById('p31Art');
    levelEl=document.getElementById('p31LiveLevel');stateEl=document.getElementById('p31State');sourceEl=document.getElementById('p31Source');
    copyEl=document.getElementById('p31EvolutionCopy');levelsEl=document.getElementById('p31Levels');progressEl=document.getElementById('p31Progress');
    lightEl=document.getElementById('p31LightState');errorEl=document.getElementById('p31Error');rosterEl=document.getElementById('p31Roster');rosterCountEl=document.getElementById('p31RosterCount');
    modal=document.getElementById('p31Modal');modalArt=document.getElementById('p31ModalArt');modalTitle=document.getElementById('p31ModalTitle');modalMeta=document.getElementById('p31ModalMeta');
    modalLevel=document.getElementById('p31ModalLevel');modalState=document.getElementById('p31ModalState');modalProgress=document.getElementById('p31ModalProgress');modalStatus=document.getElementById('p31ModalStatus');
    prevEl=document.getElementById('p31Prev');nextEl=document.getElementById('p31Next');liveResetEl=document.getElementById('p31LiveReset');missionToggleEl=document.getElementById('p31MissionToggle');
    celebration=document.getElementById('p31Celebration');celebrationTitle=document.getElementById('p31CelebrationTitle');celebrationMeta=document.getElementById('p31CelebrationMeta');
    if(!stage||!button||!art||!levelsEl||!rosterEl||!rosterCountEl||!modal||!modalArt||!prevEl||!nextEl||!liveResetEl||!missionToggleEl||!celebration||!celebrationTitle||!celebrationMeta)return;
    buildLevels();bind();render();rememberLevels();preload();probeRoster();
    if(art.complete&&art.naturalWidth){stage.classList.remove('is-loading');errorEl.hidden=true;}
    if(window.parent===window&&typeof window.initCloudSync==='function'&&window.supabase){
      try{window.initCloudSync({appKey:'rpg',syncedKeys:window.RPG_SYNC_KEYS,syncedPrefixes:window.RPG_SYNC_PREFIXES});}catch(e){}
    }
  }
  window.GamenfyPark31Registry={
    publicKeys:PUBLIC_MISSIONS.map(function(item){return item.key;}),
    privateKeys:PRIVATE_MISSIONS.map(function(item){return item.key;})
  };
  window.addEventListener('beforeunload',function(){if(pollId)clearInterval(pollId);});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
