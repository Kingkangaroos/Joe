/* ChatGPT · Wordweb Studio. Pure demo model; never writes canonical gratitude. */
(function (root) {
  'use strict';
  const STORE = 'gamenfy_lab_wordweb_v1';
  const PALETTES = [
    {id:'observatory',name:'Observatory',note:'Jade, lavendel en sterrenlicht',night:['#72e5c1','#d3b8ff','#ffd58b','#96cfff'],paper:['#126b51','#7451a3','#875a09','#2c658b']},
    {id:'aurora',name:'Aurora',note:'Fris groen met elektrisch blauw',night:['#b3ec87','#78d6ee','#cfb9ff','#ffd39c'],paper:['#416d13','#17677d','#70529a','#885717']},
    {id:'rose',name:'Rose dusk',note:'Roze, perzik en zacht violet',night:['#ffaec9','#ffcda0','#d4b8ff','#a9ded5'],paper:['#9f365e','#8b5018','#73529e','#2b6a5e']},
    {id:'solar',name:'Solar ink',note:'Goud met helder koraal en ijsblauw',night:['#ffdc85','#ffbca6','#a4daff','#cfcaef'],paper:['#815708','#a54528','#26698f','#62568c']}
  ];
  const SHAPES = [
    {id:'oval',name:'Ovaal',note:'Breed en rustig, zoals een wolk van woorden'},
    {id:'square',name:'Vierkant',note:'Een compact typografisch mozaïek'},
    {id:'circle',name:'Cirkel',note:'Een ronde wereld, van groot naar klein'},
    {id:'heart',name:'Hart',note:'Twee lobben en een punt, gevormd door je woorden'}
  ];
  const TYPES = [
    {id:'book',name:'Boekblad',note:'Zachte serif, groot verschil in grootte',family:'Georgia, serif'},
    {id:'arcade',name:'Game journal',note:'Stevig, rond en levendig',family:'"Trebuchet MS", sans-serif'},
    {id:'editorial',name:'Atelier',note:'Cursieve accenten als een persoonlijke notitie',family:'Georgia, serif'},
    {id:'clean',name:'Helder',note:'Strak en gelijkmatig, extra leesbaar',family:'system-ui, sans-serif'}
  ];
  const FEEDBACK = [
    {id:'ink',name:'Verse inkt',note:'Je woord krijgt kleur en een zachte kleurvlek'},
    {id:'aura',name:'Lichtkrans',note:'Een rustige omlijning houdt je woord in beeld'},
    {id:'ribbon',name:'Onderstreept',note:'Een duidelijke lijn onder wat je net invult'},
    {id:'spark',name:'Sterrenmoment',note:'Een klein sterretje markeert je laatste woord'}
  ];
  const SEED = [['Familie',38],['Vrijheid',29],['Gezondheid',24],['Vrienden',19],['Thuis',17],['Muziek',14],['Rust',12],['Avontuur',10],['Liefde',9],['Buiten zijn',8],['Piano',7],['Goed eten',6],['Zonlicht',5],['Mijn bed',5],['Lachen',4],['Koffie',4],['Een wandeling',3],['Creativiteit',3],['Kleine dingen',2],['Tennis',2],['Nieuwe kansen',2],['Een goed gesprek',1]];
  const valid = (arr,id) => arr.some(x=>x.id===id);
  function clean(value) { return String(value == null ? '' : value).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim(); }
  function key(value) { return clean(value).toLocaleLowerCase('nl-NL'); }
  function dateKey(date) { return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit'}).format(date || new Date()); }
  function weekIndex(date) { const s=dateKey(date); const [y,m,d]=s.split('-').map(Number);return Math.floor((Date.UTC(y,m-1,d)-Date.UTC(2026,10,16))/604800000); }
  function cycle(date,offset) { const n=((weekIndex(date)+(offset||0))%4+4)%4; return {palette:PALETTES[n].id,shape:SHAPES[n].id,type:TYPES[n].id,index:n}; }
  function defaults() { return {palette:'observatory',shape:'oval',type:'book',feedback:'ink',rotation:true,theme:'auto'}; }
  function initial() { return {version:2,todayDate:dateKey(),words:SEED.map(([label,count],i)=>({key:key(label),label,count,today:0})),last:null,history:[],settings:defaults(),favorite:null}; }
  function add(state,value) {
    const label=clean(value);if(!label)return {ok:false,error:'Vul eerst een woord of korte zin in.'};
    if(Array.from(label).length>60)return {ok:false,error:'Gebruik maximaal 60 tekens; een korte zin mag ook.'};
    const k=key(label);let word=state.words.find(w=>w.key===k);
    const before=word?word.count:0;
    state.history.push({key:k,label:word?word.label:label,before,today:word?word.today:0,last:state.last});
    if(!word){word={key:k,label,count:0,today:0};state.words.push(word);}
    word.count++;word.today++;state.last=k;
    return {ok:true,word,before,isNew:before===0};
  }
  function undo(state) {
    const h=state.history.pop();if(!h)return false;
    if(h.before===0)state.words=state.words.filter(w=>w.key!==h.key);
    else {const w=state.words.find(w=>w.key===h.key);w.count=h.before;w.today=h.today;}
    state.last=h.last;return true;
  }
  function safeSettings(raw) {
    const out=defaults();if(!raw||typeof raw!=='object')return out;
    for(const [name,arr] of [['palette',PALETTES],['shape',SHAPES],['type',TYPES],['feedback',FEEDBACK]])if(valid(arr,raw[name]))out[name]=raw[name];
    out.rotation=raw.rotation===true;if(['auto','night','paper'].includes(raw.theme))out.theme=raw.theme;return out;
  }
  function restore(raw) {
    const state=initial();if(!raw||![1,2].includes(raw.version)||!Array.isArray(raw.words))return state;
    const seen=new Set();const words=[];
    for(const w of raw.words){if(!w||!clean(w.label)||Array.from(clean(w.label)).length>60||!Number.isFinite(w.count)||w.count<1)continue;const k=key(w.label);if(seen.has(k))continue;seen.add(k);words.push({key:k,label:clean(w.label),count:Math.min(1000000,Math.floor(w.count)),today:Math.max(0,Math.min(w.count,Math.floor(Number(w.today)||0)))});}
    if(raw.version===1)for(const w of words)if(['vrijheid','muziek','rust'].includes(w.key))w.today=Math.max(0,w.today-1);
    if(raw.todayDate!==dateKey())for(const w of words)w.today=0;
    state.words=words;state.todayDate=dateKey();state.settings=safeSettings(raw.settings);if(raw.version===1)state.settings.rotation=true;state.last=words.some(w=>w.key===raw.last&&w.today>0)?raw.last:null;state.favorite=raw.favorite?safeSettings(raw.favorite):null;
    // Saved demos keep their totals; history is session-only so stale undo cannot corrupt them.
    return state;
  }
  function hash(value){let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function inside(shape,x,y,width,height) {
    let nx=(x-width/2)/(width*.475),ny=(y-height/2)/(height*.45);
    if(shape==='square')return Math.abs(nx)<=.96&&Math.abs(ny)<=.96;
    if(shape==='circle'){const r=Math.min(width*.475,height*.45);return ((x-width/2)/r)**2+((y-height/2)/r)**2<=1;}
    if(shape==='heart'){nx*=1.15;ny=-ny*1.15+.10;return (nx*nx+ny*ny-1)**3-nx*nx*ny**3<=0;}
    return nx*nx+ny*ny<=1;
  }
  function fits(shape,r,width,height) { for(let i=0;i<=4;i++){const t=i/4;if(!inside(shape,r.x+r.w*t,r.y,width,height)||!inside(shape,r.x+r.w*t,r.y+r.h,width,height)||!inside(shape,r.x,r.y+r.h*t,width,height)||!inside(shape,r.x+r.w,r.y+r.h*t,width,height))return false;}return true; }
  function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
  function layout(words,options,measure) {
    const {width=720,height=470,shape='oval',type='book',last=null}=options||{};
    const compact=width<450, min=compact?14:16,max=compact?38:62;
    const sorted=words.slice().sort((a,b)=>(b.key===last)-(a.key===last)||b.count-a.count||a.key.localeCompare(b.key,'nl'));
    let best=null;
    for(const density of [1,.88,.76,.65]) {
      const placed=[],hidden=[];
      for(const [wordIndex,word] of sorted.slice(0,40).entries()){
        let size=min+(max-min)*Math.sqrt(word.count/(word.count+18));
        if(type==='clean')size=min+(max-min)*.72*Math.sqrt(word.count/(word.count+18));
        if(type==='arcade')size*=.94;
        size=Math.max(min,size*density);
        const italic=type==='editorial'&&(word.count>=8||word.key===last),weight=type==='arcade'?700:(word.count>12?600:400);
        const family=TYPES.find(t=>t.id===type)?.family||TYPES[0].family;
        const font=s=>(italic?'italic ':'')+weight+' '+s+'px '+family;
        let found=null;const padding=compact?3:4;
            let targetX=width/2,targetY=height/2;
            if(wordIndex>0){
              // Give each silhouette its own composition, not only a different mask.
              // Two high lobes and a lower point make a sparse heart recognizable.
              const slots=shape==='heart'?[[.29,.27],[.71,.27],[.25,.44],[.75,.44],[.50,.72],[.35,.62],[.65,.62],[.17,.34],[.83,.34]]
                :shape==='square'?[[.24,.27],[.74,.72],[.73,.27],[.26,.72],[.50,.18],[.50,.83],[.17,.50],[.83,.50]]:null;
              if(slots){const slot=slots[(wordIndex-1)%slots.length];targetX=slot[0]*width;targetY=slot[1]*height;}
              else if(wordIndex>5){const a=wordIndex*2.39996,rad=shape==='circle'?Math.min(width,height)*.28:height*.25;targetX+=Math.cos(a)*rad*(shape==='oval'?1.45:1);targetY+=Math.sin(a)*rad;}
            }
        for(let shrink=0;shrink<4&&!found;shrink++){
          let sizeHere=Math.max(min,size-shrink*3);
          // A long newly entered phrase still gets a visible place. Keep the full text
          // in the receipt and the list if even the minimum readable size will not fit.
          const textWidth=measure?measure(word.label,font(sizeHere)):word.label.length*sizeHere*.54;
          const w=Math.max(textWidth+padding*2,compact?34:32),h=Math.max(sizeHere*1.17+padding*2,compact?32:29);
          if(w>width*.93)continue;
          const maxSteps=5000,spacing=Math.max(width,height)/145;
          for(let step=0;step<maxSteps;step++){
            const angle=step*.37+(hash(word.key)%13)*.02,r=Math.sqrt(step)*spacing;
            const x=targetX+Math.cos(angle)*r*(shape==='oval'?1.24:1)-w/2;
            const y=targetY+Math.sin(angle)*r-h/2;
            const box={x,y,w,h};
            if(fits(shape,box,width,height)&&!placed.some(p=>overlaps(box,p.box))){found={word,size:sizeHere,font:font(sizeHere),box,x:x+w/2,y:y+h/2,italic,weight,family};break;}
          }
        }
        if(found)placed.push(found);else hidden.push(word);
      }
      hidden.push(...sorted.slice(40));
      const result={placed,hidden,width,height};
      if(!best||placed.length>best.placed.length)best=result;
      if(!hidden.length)break;
    }
    return best;
  }
  // One continuous, readable web. More words add shaped rows/sections instead
  // of a smaller font, a hidden archive, a page limit or a second overflow list.
  function wrapText(label,maxWidth,font,measure) {
    const width=t=>measure?measure(t,font):Array.from(t).length*parseFloat(font.match(/([\d.]+)px/)[1])*.55;
    if(width(label)<=maxWidth)return [label];
    const lines=[];let line='';
    for(const char of Array.from(label)){
      if(line&&width(line+char)>maxWidth){
        const space=line.lastIndexOf(' ');
        if(space>0){lines.push(line.slice(0,space));line=line.slice(space+1)+char;}
        else{lines.push(line);line=char;}
      }else line+=char;
    }
    if(line)lines.push(line);return lines;
  }
  function layoutAll(words,options,measure) {
    const {width=700,shape='oval',type='book',last=null}=options||{},compact=width<450;
    const sorted=words.slice();
    const placed=[],family=TYPES.find(t=>t.id===type)?.family||TYPES[0].family,pad=6,gap=9;
    const profiles={oval:[.56,.79,.95,1,.95,.79,.56],square:[1,1,1,1,1,1,1],circle:[.48,.76,.94,1,.94,.76,.48],heart:[.90,1,1,.90,.74,.54,.32]};
    const profile=profiles[shape]||profiles.oval,inner=Math.max(80,width-20);let cursor=0,offset=8,sections=0;
    while(cursor<sorted.length){
      const rows=Array.from({length:7},()=>[]);
      for(const ri of [3,2,4,1,5,0,6]){
        const slots=shape==='heart'&&ri===0?[{w:inner*.40,cx:width*.26},{w:inner*.40,cx:width*.74}]:[{w:inner*profile[ri],cx:width/2}];
        for(const slot of slots){
          let used=0;const row=[];
          while(cursor<sorted.length){
            const word=sorted[cursor],min=compact?16:17,max=compact?(sorted.length>70?25:35):(sorted.length>100?35:49);
            let size=Math.min(max,min+Math.log2(Math.max(1,word.count))*(type==='clean'?2.1:3.2));
            const italic=type==='editorial'&&(word.count>=8||word.key===last),weight=type==='arcade'?700:word.count>12?600:400;
            const font=(italic?'italic ':'')+weight+' '+size+'px '+family;
            const rawWidth=measure?measure(word.label,font):Array.from(word.label).length*size*.55;
            const w=Math.min(slot.w,rawWidth+pad*2);
            if(row.length&&used+gap+w>slot.w)break;
            const lines=wrapText(word.label,Math.max(1,slot.w-pad*2),font,measure);
            const lineHeight=size*1.22,h=Math.max(38,lines.length*lineHeight+pad*2);
            row.push({word,size,font,italic,weight,family,lines,lineHeight,box:{x:0,y:0,w,h},slot:ri});used+=(row.length>1?gap:0)+w;cursor++;
          }
          let x=slot.cx-used/2;for(const p of row){p.box.x=x;p.x=x+p.box.w/2;x+=p.box.w+gap;rows[ri].push(p);}
        }
      }
      for(const row of rows){if(!row.length)continue;const rowHeight=Math.max(...row.map(p=>p.box.h));for(const p of row){p.box.y=offset+(rowHeight-p.box.h)/2;p.y=p.box.y+p.box.h/2;placed.push(p);}offset+=rowHeight+4;}
      offset+=14;sections++;
    }
    return {placed,hidden:[],width,height:Math.max(100,offset+2),sections};
  }
  function fromCanonical(items,datedWords,legacyWords,today) {
    const named=new Map(),result=[];
    for(const value of [...(Array.isArray(datedWords)?datedWords:[]),...(Array.isArray(legacyWords)?legacyWords:[])]){const label=clean(value);if(label)named.set(key(label),label);}
    const seen=new Set();
    for(const [raw,d] of Object.entries(items&&typeof items==='object'?items:{})){
      if(!d||typeof d!=='object')continue;const label=clean(d.label||raw),k=key(label);if(!label||seen.has(k)||!Number.isFinite(Number(d.count))||Number(d.count)<1)continue;
      seen.add(k);result.push({key:k,label,count:Number(d.count),today:named.has(k)?1:0,firstDate:d.firstDate,lastDate:d.lastDate});
    }
    // The dated ledger can arrive before its aggregate during a sync. Keep that
    // actually submitted word visible without rewriting either source.
    for(const [k,label]of named)if(!seen.has(k))result.push({key:k,label,count:1,today:1});
    return result;
  }
  const api={STORE,PALETTES,SHAPES,TYPES,FEEDBACK,SEED,clean,key,dateKey,weekIndex,cycle,defaults,initial,add,undo,safeSettings,restore,hash,inside,fits,overlaps,layout,layoutAll,wrapText,fromCanonical};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.WordwebCore=api;
})(typeof window==='undefined'?this:window);
