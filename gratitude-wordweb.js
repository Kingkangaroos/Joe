/* ChatGPT · Approved Home rollout, 23 Nov 2026. Existing dated writer owns adds. */
(function(root){
 'use strict';
 const C=root.WordwebCore;let latest=null,latestDate=null,receipt=null,stage=null,signature='',observer=null,timer;
 function read(storage,key){try{const value=JSON.parse(storage.getItem(key));return value&&typeof value==='object'?value:{};}catch(e){return {};}}
 function data(storage,date){const items=read(storage,'rpg_gratitude_v1'),dated=read(storage,'rpg_gratitude_words_v1'),daily=read(storage,'rpg_daily_v1:'+date);return C.fromCanonical(items,dated[date],daily.gratitudeWords,date);}
 function day(){return typeof root.todayStr==='function'?root.todayStr():C.dateKey();}
 function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
 function addWord(word){const inp=document.getElementById('gratInput');if(!inp||typeof root.gratAdd!=='function')return;inp.value=word.label;root.gratAdd();}
 function ensure(box){
  if(stage&&stage.isConnected)return;
  box.replaceChildren();box.classList.add('ww-home');box.setAttribute('aria-label','Je volledige dankbaarheidswoordweb');
  const toolbar=element('div','ww-toolbar'),meta=element('span','ww-meta');meta.id='wwHomeMeta';
  const searchWrap=element('form','ww-search'),label=element('label','ww-sr','Zoek een woord in je volledige woordweb');label.htmlFor='wwFind';const input=element('input');input.id='wwFind';input.placeholder='Zoek een woord';input.type='search';input.autocomplete='off';const find=element('button','','Zoek');find.type='submit';searchWrap.append(label,input,find);searchWrap.addEventListener('submit',e=>{e.preventDefault();const k=C.key(input.value);if(!k)return;const nodes=Array.from(stage.querySelectorAll('[data-word]'));const node=nodes.find(n=>n.dataset.word===k)||nodes.find(n=>n.dataset.word.includes(k));if(node){node.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});node.focus({preventScroll:true});document.getElementById('wwFindStatus').textContent='Gevonden: '+node.dataset.word+'.';}else document.getElementById('wwFindStatus').textContent='Dit woord staat nog niet in je web.';});
  toolbar.append(meta,searchWrap);const findStatus=element('span','ww-find-status');findStatus.id='wwFindStatus';findStatus.setAttribute('role','status');receipt=element('div','ww-receipt');receipt.id='wwHomeReceipt';receipt.setAttribute('role','status');receipt.setAttribute('aria-live','polite');stage=element('div','ww-stage');stage.id='wwHomeStage';
  box.append(toolbar,findStatus,receipt,stage);
  observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>render(true),70);});observer.observe(box);
 }
 function render(force){
  const box=document.getElementById('gratTags');if(!box||!C||!root.WordwebView)return;
  ensure(box);const today=day();if(latestDate!==today){latest=null;latestDate=today;receipt.replaceChildren();}
  const words=data(root.localStorage,today),rotation=C.cycle(new Date()),settings={...rotation,feedback:'ink'};
  const theme=root.GamenfyTheme?.current()==='paper'?'paper':'night',colors=C.PALETTES.find(p=>p.id===settings.palette)[theme];
  const accent=colors[0];box.style.setProperty('--ww-accent',accent);box.style.setProperty('--accent',accent);
  const w=Math.floor(stage.getBoundingClientRect().width),sig=JSON.stringify([words,settings,theme,w,latest]);
  const todayCount=words.filter(v=>v.today>0).length;
  document.getElementById('wwHomeMeta').textContent=words.length+' woorden · allemaal zichtbaar · '+todayCount+' vandaag';
  const sub=document.querySelector('#gratitudeHomeCard .grat-sub');if(sub)sub.textContent=C.PALETTES[rotation.index].name+' · '+C.SHAPES[rotation.index].name+' · '+C.TYPES[rotation.index].name+' · wisselt wekelijks';
  if(!force&&sig===signature)return;signature=sig;
  if(!words.length){stage.replaceChildren(element('p','ww-empty','Je woordenweb begint met één ding waar je dankbaar voor bent.'));return;}
  root.WordwebView.draw(stage,words,settings,{width:Math.max(240,w),interactive:true,latest,animate:!!latest,accent,theme,onWord:addWord});
 }
 function noteAdded(label){
  latest=C.key(label);latestDate=day();render(true);
  const word=data(root.localStorage,latestDate).find(w=>w.key===latest);if(!word)return;
  receipt.replaceChildren(element('strong','',word.label+' · '+word.count+' keer genoemd'),element('span','','+1 · blijft vandaag gekleurd, samen met je andere woorden.'));
  const show=element('button','','Toon in het web');show.type='button';show.addEventListener('click',()=>{const node=Array.from(stage.querySelectorAll('[data-word]')).find(n=>n.dataset.word===word.key);if(node){node.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});node.focus({preventScroll:true});}});receipt.append(show);
  const detail=element('button','','Details');detail.type='button';detail.addEventListener('click',()=>{const items=typeof root.gratLoad==='function'?root.gratLoad():{};const raw=Object.keys(items).find(k=>C.key(items[k]?.label||k)===word.key);if(raw&&typeof root.openGratitudeWord==='function')root.openGratitudeWord(raw);});receipt.append(detail);
 }
 root.GamenfyWordweb={render,noteAdded,data};
 for(const name of ['storage','gamenfy:remote-state-applied','gamenfy:cloud-sync-ready','gamenfy:themechange'])root.addEventListener(name,()=>render());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 setInterval(()=>render(),15000);
})(window);
