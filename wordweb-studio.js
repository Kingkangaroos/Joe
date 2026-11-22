/* ChatGPT · Lab-only wordweb experiments. No auth, XP, sync or canonical writes. */
(function () {
  'use strict';
  const C=window.WordwebCore,$=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg';
  let state=C.initial(),tab='palette',weekPreview=null,lastEvent=null,revision=0;
  try{const raw=localStorage.getItem(C.STORE);if(raw)state=C.restore(JSON.parse(raw));}catch(e){storageWarning();}
  const measureCanvas=document.createElement('canvas'),ctx=measureCanvas.getContext('2d'),textCache=new Map(),layoutCache=new Map();
  function storageWarning(){$('storage-status').hidden=false;$('storage-status').textContent='Opslaan op dit apparaat lukt niet. Je kunt de proef wel gebruiken zolang dit scherm open blijft.';}
  function save(){try{localStorage.setItem(C.STORE,JSON.stringify(state));}catch(e){storageWarning();}}
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
  function sv(tag,attrs,text){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs||{}))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
  function measure(text,font){const k=font+'|'+text;if(textCache.has(k))return textCache.get(k);ctx.font=font;const w=ctx.measureText(text).width;textCache.set(k,w);return w;}
  function actualTheme(){return document.documentElement.dataset.gamenfyTheme==='paper'?'paper':'night';}
  function effective(){const s={...state.settings};if(s.rotation||weekPreview!==null){const rotation=C.cycle(new Date(),weekPreview||0);s.palette=rotation.palette;s.shape=rotation.shape;}return s;}
  function paletteColors(id){return C.PALETTES.find(p=>p.id===id)[actualTheme()];}
  function currentWord(){return state.words.find(w=>w.key===state.last);}
  function swatches(colors){const s=el('span','swatches');s.setAttribute('aria-hidden','true');colors.forEach(c=>{const i=el('i');i.style.background=c;s.append(i);});return s;}
  function shapeIcon(id){const svg=sv('svg',{viewBox:'0 0 44 36',class:'shape-mini','aria-hidden':true});const paths={oval:'M3 18a19 12 0 1 0 38 0a19 12 0 1 0-38 0',square:'M7 4h30v28H7z',circle:'M8 18a14 14 0 1 0 28 0a14 14 0 1 0-28 0',heart:'M22 32C-8 14 7-5 22 9C37-5 52 14 22 32'};svg.append(sv('path',{d:paths[id]}));return svg;}
  function getLayout(settings,width,height,last){const k=[revision,settings.shape,settings.type,width,height,last].join('|');if(!layoutCache.has(k))layoutCache.set(k,C.layout(state.words,{...settings,width,height,last},measure));return layoutCache.get(k);}
  function drawCloud(target,settings,interactive,previewLast){
    const width=interactive?Math.max(240,Math.floor(target.clientWidth)-parseFloat(getComputedStyle(target).paddingLeft)-parseFloat(getComputedStyle(target).paddingRight)):480;
    const height=interactive?Math.round(Math.max(320,Math.min(485,width*.76))):340;
    const colors=paletteColors(settings.palette),last=previewLast===undefined?state.last:previewLast;
    const data=getLayout(settings,width,height,last),svg=sv('svg',{viewBox:`0 0 ${width} ${height}`,width,height,role:interactive?'group':'img','aria-label':interactive?'Klik op een woord om het opnieuw te noemen':C.PALETTES.find(p=>p.id===settings.palette).name+' · '+C.SHAPES.find(p=>p.id===settings.shape).name});
    if(!interactive)svg.setAttribute('aria-hidden','true');
    for(const p of data.placed){
      const isLast=p.word.key===last,today=p.word.today>0,accent=colors[0],fill=isLast?accent:today?colors[1+(C.hash(p.word.key)%3)]:'var(--word-base)';
      const group=sv('g',{class:'word feedback-'+settings.feedback+(isLast?' is-latest':'')+(isLast&&lastEvent?' just-added':''),'data-word':p.word.key});
      if(interactive){group.setAttribute('role','button');group.setAttribute('tabindex','0');group.setAttribute('aria-label',p.word.label+' · '+p.word.count+' keer · '+p.word.today+' vandaag · opnieuw noemen');group.addEventListener('click',()=>submit(p.word.label));group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();submit(p.word.label);}});}
      group.style.setProperty('--accent',accent);
      const b=p.box;
      group.append(sv('rect',{class:'hit',x:b.x,y:b.y,width:b.w,height:b.h,rx:9}));
      if(isLast)group.append(sv('rect',{class:'latest-bg',x:b.x,y:b.y,width:b.w,height:b.h,rx:9}));
      group.append(sv('text',{class:'word-label',x:p.x,y:p.y,'text-anchor':'middle','dominant-baseline':'central','font-size':p.size,'font-family':p.family,'font-weight':p.weight,'font-style':p.italic?'italic':'normal',fill},p.word.label));
      if(today||isLast)group.append(sv('circle',{class:'today-mark',cx:p.x,cy:b.y+b.h-3,r:1.7}));
      if(isLast){
        if(settings.feedback==='ribbon')group.append(sv('path',{class:'latest-line',d:`M${b.x+8} ${b.y+b.h-4}H${b.x+b.w-8}`}));
        if(settings.feedback==='spark')group.append(sv('text',{class:'latest-star',x:b.x+b.w-4,y:b.y+5},'✧'));
        if(interactive&&lastEvent)group.append(sv('text',{class:'increment',x:b.x+b.w-4,y:b.y+5,'text-anchor':'end'},'+1'));
      }
      group.append(sv('title',{},p.word.label+' · '+p.word.count+' keer'+(today?' · vandaag genoemd':'')));
      svg.append(group);
    }
    target.replaceChildren(svg);return data;
  }
  function setSceneColors(){const s=effective(),colors=paletteColors(s.palette);document.documentElement.style.setProperty('--accent',colors[0]);document.documentElement.style.setProperty('--accent-ink',actualTheme()==='paper'?'#fff':'#142c27');}
  function renderMain(){
    const s=effective();$('scene-label').textContent=C.PALETTES.find(p=>p.id===s.palette).name.toUpperCase()+' / '+C.SHAPES.find(p=>p.id===s.shape).name.toUpperCase();
    const data=drawCloud($('cloud-stage'),s,true);
    $('cloud-stats').textContent=state.words.length+' woorden · '+state.words.reduce((sum,w)=>sum+w.count,0)+' keer genoemd';
    $('try-big').replaceChildren(document.createTextNode('＋ Familie '),el('span','big-count',(state.words.find(w=>w.key==='familie')?.count||0)+'×'));
    $('overflow').hidden=data.hidden.length===0;$('overflow').replaceChildren();
    if(data.hidden.length){$('overflow').append(el('p','',data.hidden.length+' woorden passen hier niet meer. Ze blijven hieronder zichtbaar; aantikken geeft ze de hoofdrol.'));for(const w of data.hidden){const b=el('button','',w.label+' · '+w.count);b.type='button';b.addEventListener('click',()=>submit(w.label));$('overflow').append(b);}}
    $('today-words').replaceChildren();state.words.filter(w=>w.today>0).sort((a,b)=>(b.key===state.last)-(a.key===state.last)).forEach(w=>{const b=el('button','',w.label+' · '+w.today+'× vandaag');b.type='button';b.addEventListener('click',()=>submit(w.label));$('today-words').append(b);});
    const w=currentWord();$('receipt').classList.toggle('has-word',!!w);$('receipt-title').classList.remove('error');
    if(w){$('receipt-title').textContent=w.label+' · '+w.count+' keer genoemd';$('receipt-meta').textContent=lastEvent?((lastEvent.isNew?'Nieuw in je woordweb':'Opnieuw genoemd: '+lastEvent.before+' → '+w.count)+' · +1 · '+w.today+'× vandaag'):(w.today+'× vandaag · laatst toegevoegd in deze proef');}
    else{$('receipt-title').textContent='Je volgende woord krijgt hier de hoofdrol.';$('receipt-meta').textContent='Klik op een woord om het opnieuw te noemen, ook als het al groot is.';}
    $('undo').disabled=state.history.length===0;
  }
  const catalog={palette:C.PALETTES,shape:C.SHAPES,type:C.TYPES,feedback:C.FEEDBACK};
  const descriptions={palette:'Vier kleurwerelden, elk met een dag- en nachtversie. Nieuwe woorden krijgen direct kleur.',shape:'Hier vormen de woorden zélf het silhouet. Dezelfde woorden, op vier verschillende manieren gepakt.',type:'Van een zacht dagboek tot een steviger gamegevoel. Grote én kleine woorden blijven leesbaar.',feedback:'Wat gebeurt er met je laatste woord? Alle vier houden de kleur van vandaag vast.'};
  function choose(kind,id){state.settings[kind]=id;if(kind==='shape'||kind==='palette'){state.settings.rotation=false;weekPreview=null;}save();render();}
  function renderControls(){
    const s=effective();$('test-description').textContent=descriptions[tab];$('test-panel').setAttribute('aria-labelledby','tab-'+tab);
    for(const b of document.querySelectorAll('[data-tab]')){const active=b.dataset.tab===tab;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;}
    $('options').replaceChildren();
    catalog[tab].forEach(option=>{const b=el('button','option');b.type='button';b.dataset.kind=tab;b.dataset.choice=option.id;b.setAttribute('aria-pressed',String(s[tab]===option.id));b.append(el('strong','',option.name),el('small','',option.note));const selected=el('span','selected-indicator',s[tab]===option.id?'✓':'');selected.setAttribute('aria-hidden','true');b.append(selected);
      if(tab==='palette')b.append(swatches(paletteColors(option.id)));if(tab==='shape')b.append(shapeIcon(option.id));if(tab==='type'){const sample=el('span','type-sample','Aa');sample.style.fontFamily=option.family;if(option.id==='editorial')sample.style.fontStyle='italic';sample.setAttribute('aria-hidden','true');b.append(sample);}
      b.addEventListener('click',()=>choose(tab,option.id));$('options').append(b);});
    $('restore-favorite').hidden=!state.favorite;
    if(state.favorite)$('favorite-status').textContent='Bewaard op dit apparaat: '+C.PALETTES.find(p=>p.id===state.favorite.palette).name+' / '+C.SHAPES.find(p=>p.id===state.favorite.shape).name+'.';
    document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(state.settings.theme===b.dataset.theme)));
  }
  function renderCompare(){
    const names={palette:'Vier kleurwerelden naast elkaar.',shape:'Vier woordvormen naast elkaar.',type:'Vier letterbeelden naast elkaar.',feedback:'Vier reacties naast elkaar.'};
    $('compare-title').textContent=names[tab];$('compare-note').textContent=tab==='feedback'?'Een voorbeeldmarkering op het laatste woord. Klik bovenaan op een voorbeeld om het echt te testen.':'Dezelfde woorden en aantallen. Alleen '+({palette:'de kleuren',shape:'de vorm',type:'het letterbeeld'}[tab])+' veranderen.';
    const s=effective();$('compare-grid').replaceChildren();
    for(const option of catalog[tab]){const section=el('article','comparison'+(s[tab]===option.id?' current':'')),target=el('div','mini-cloud');section.append(target);const preview={...s,[tab]:option.id};drawCloud(target,preview,false,tab==='feedback'?(state.last||'familie'):undefined);const caption=el('div','mini-caption');caption.append(el('h3','',option.name),el('p','',option.note));const b=el('button','',s[tab]===option.id?'Gekozen':'Probeer '+option.name);b.type='button';b.addEventListener('click',()=>{choose(tab,option.id);$('preview-heading').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});caption.append(b);section.append(caption);$('compare-grid').append(section);}
    if(!$('matrix').hidden)renderMatrix();
  }
  function renderMatrix(){const s=effective();$('matrix-grid').replaceChildren();for(const palette of C.PALETTES)for(const shape of C.SHAPES){const b=el('button','matrix-cell');b.type='button';b.setAttribute('aria-label',palette.name+' · '+shape.name+' kiezen');b.setAttribute('aria-pressed',String(s.palette===palette.id&&s.shape===shape.id));const mini=el('div');drawCloud(mini,{...s,palette:palette.id,shape:shape.id},false);b.append(mini,el('span','',palette.name+' / '+shape.name));b.addEventListener('click',()=>{state.settings.palette=palette.id;state.settings.shape=shape.id;state.settings.rotation=false;weekPreview=null;save();render();$('preview-heading').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});$('matrix-grid').append(b);}}
  function renderWeeks(){
    $('rotation-enabled').checked=state.settings.rotation;$('week-cards').replaceChildren();
    for(let offset=0;offset<4;offset++){const d=new Date();d.setUTCDate(d.getUTCDate()+offset*7);const c=C.cycle(new Date(),offset),p=C.PALETTES[c.index],sh=C.SHAPES[c.index];const b=el('button','week-card'+((weekPreview===offset||(weekPreview===null&&state.settings.rotation&&offset===0))?' active':''));b.type='button';b.setAttribute('aria-label',(offset===0?'Deze week':'Over '+offset+' '+(offset===1?'week':'weken'))+' · '+p.name+' · '+sh.name+' voorvertonen');b.append(el('small','',offset===0?'Deze week · '+d.toLocaleDateString('nl-NL',{day:'numeric',month:'short',timeZone:'Europe/Amsterdam'}):'Over '+offset+' '+(offset===1?'week':'weken')),el('strong','',p.name),el('small','',sh.name+' · '+C.TYPES.find(t=>t.id===state.settings.type).name));b.append(swatches(paletteColors(p.id)));b.addEventListener('click',()=>{weekPreview=offset;render();});$('week-cards').append(b);}
    $('end-week-preview').hidden=weekPreview===null;
    $('rotation-note').textContent=weekPreview!==null?'Voorvertoning: '+(weekPreview===0?'deze week':'over '+weekPreview+' '+(weekPreview===1?'week':'weken'))+'. Je aantallen veranderen niet.':state.settings.rotation?'Aan in deze demo. Wisselt op maandag volgens de datum in Amsterdam; je letterbeeld en reactie blijven gelijk.':'Staat uit. Je gekozen combinatie blijft staan.';
  }
  function render(){setSceneColors();renderMain();renderControls();renderCompare();renderWeeks();}
  function submit(value){if(state.todayDate!==C.dateKey()){state.words.forEach(w=>w.today=0);state.todayDate=C.dateKey();state.history=[];}const result=C.add(state,value);if(!result.ok){$('receipt-title').textContent=result.error;$('receipt-title').classList.add('error');return;}lastEvent=result;revision++;layoutCache.clear();save();$('word-input').value='';render();const receipt=$('receipt');receipt.classList.remove('pop');void receipt.offsetWidth;receipt.classList.add('pop');}
  $('word-form').addEventListener('submit',e=>{e.preventDefault();submit($('word-input').value);});$('try-new').addEventListener('click',()=>submit('Zon op mijn gezicht'));$('try-big').addEventListener('click',()=>submit('Familie'));
  $('undo').addEventListener('click',()=>{if(C.undo(state)){lastEvent=null;revision++;layoutCache.clear();save();render();}});
  document.querySelectorAll('[data-tab]').forEach(b=>{b.addEventListener('click',()=>{tab=b.dataset.tab;renderControls();renderCompare();});b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const keys=Object.keys(catalog),i=keys.indexOf(tab);tab=e.key==='Home'?keys[0]:e.key==='End'?keys[3]:keys[(i+(e.key==='ArrowRight'?1:3))%4];renderControls();renderCompare();$('tab-'+tab).focus();});});
  document.querySelectorAll('[data-theme]').forEach(b=>b.addEventListener('click',()=>{state.settings.theme=b.dataset.theme;save();window.GamenfyTheme.setPreview(b.dataset.theme==='auto'?null:b.dataset.theme);render();}));
  $('toggle-matrix').addEventListener('click',()=>{const open=$('matrix').hidden;$('matrix').hidden=!open;$('toggle-matrix').setAttribute('aria-expanded',String(open));$('toggle-matrix').textContent=open?'Sluit de 16 combinaties':'Alle 16 kleur × vorm';if(open)renderMatrix();});
  $('save-favorite').addEventListener('click',()=>{state.favorite={...effective(),rotation:false};save();renderControls();$('save-favorite').textContent='✓ Combinatie bewaard';});
  $('restore-favorite').addEventListener('click',()=>{if(!state.favorite)return;state.settings={...state.favorite};weekPreview=null;window.GamenfyTheme.setPreview(state.settings.theme==='auto'?null:state.settings.theme);save();render();});
  $('rotation-enabled').addEventListener('change',()=>{state.settings.rotation=$('rotation-enabled').checked;weekPreview=null;save();render();});$('end-week-preview').addEventListener('click',()=>{weekPreview=null;render();});
  $('reset-demo').addEventListener('click',()=>{state.words=C.initial().words;state.todayDate=C.dateKey();state.last=null;state.history=[];lastEvent=null;revision++;layoutCache.clear();save();render();});
  let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(renderMain,80);}).observe($('cloud-stage'));
  window.addEventListener('gamenfy:themechange',()=>{layoutCache.clear();render();});
  window.GamenfyTheme.setPreview(state.settings.theme==='auto'?null:state.settings.theme);render();
  // No background job: rotation resolves from the current Amsterdam week whenever open.
  let week=C.weekIndex(new Date());setInterval(()=>{const now=C.weekIndex(new Date());if(state.todayDate!==C.dateKey()){state.words.forEach(w=>w.today=0);state.todayDate=C.dateKey();state.history=[];lastEvent=null;save();render();}if(now!==week){week=now;weekPreview=null;render();}},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){weekPreview=null;render();}});
})();
