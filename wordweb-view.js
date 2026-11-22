/* Shared measured-text renderer. No storage or application writers. */
(function(root){
 'use strict';
 const C=root.WordwebCore,NS='http://www.w3.org/2000/svg';let context;
 const cache=new Map();
 function measure(text,font){if(!context)context=document.createElement('canvas').getContext('2d');const key=font+'|'+text;if(cache.has(key))return cache.get(key);context.font=font;const w=context.measureText(text).width;if(cache.size>20000)cache.clear();cache.set(key,w);return w;}
 function svgNode(tag,attrs,text){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs||{}))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;}
 function draw(target,words,settings,options){
  const o=options||{},width=o.width||Math.max(240,Math.floor(target.getBoundingClientRect().width)),height=o.height||Math.max(320,Math.min(470,width*.76));
  const latest=words.some(w=>w.key===o.latest&&w.today>0)?o.latest:null;
  const data=o.mini?C.layout(words.slice(0,22),{...settings,width,height,last:latest},measure):C.layoutAll(words,{...settings,width,last:latest},measure);
  const colors=C.PALETTES.find(p=>p.id===settings.palette)[o.theme==='paper'?'paper':'night'],accent=o.accent||colors[0];
  const svg=svgNode('svg',{viewBox:`0 0 ${data.width} ${data.height}`,width:data.width,height:data.height,role:'group','aria-label':o.interactive?'Alle '+words.length+' woorden · tik op een woord om het vandaag te noemen':'Voorvertoning van het woordweb',class:'ww-svg'});
  if(!o.interactive)svg.setAttribute('aria-hidden','true');
  for(const p of data.placed){
   const today=p.word.today>0,isLast=p.word.key===latest;
   const group=svgNode('g',{class:'ww-word word feedback-'+settings.feedback+(today?' is-today':'')+(isLast?' is-latest':'')+(isLast&&o.animate?' just-added':''),'data-word':p.word.key});
   group.style.setProperty('--accent',accent);
   if(o.interactive){group.setAttribute('role','button');group.setAttribute('tabindex','0');group.setAttribute('aria-label',p.word.label+' · '+p.word.count+' keer · '+(today?'vandaag genoemd':'vandaag nog niet genoemd')+' · opnieuw noemen');group.addEventListener('click',()=>o.onWord(p.word));group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();o.onWord(p.word);}});}
   const b=p.box;
   group.append(svgNode('rect',{class:'hit',x:b.x,y:b.y,width:b.w,height:b.h,rx:9,fill:'transparent'}));
   if(isLast)group.append(svgNode('rect',{class:'latest-bg',x:b.x,y:b.y,width:b.w,height:b.h,rx:9}));
   const lines=p.lines||[p.word.label],lineHeight=p.lineHeight||p.size*1.22;
   const text=svgNode('text',{class:'word-label',x:p.x,y:p.y-(lines.length-1)*lineHeight/2,'text-anchor':'middle','dominant-baseline':'central','font-size':p.size,'font-family':p.family,'font-weight':p.weight,'font-style':p.italic?'italic':'normal',fill:today?accent:'var(--ww-ink,var(--word-base))'});
   if(lines.length===1)text.textContent=p.word.label;
   else lines.forEach((line,i)=>text.append(svgNode('tspan',{x:p.x,dy:i?lineHeight:0},line)));
   group.append(text);
   if(today)group.append(svgNode('circle',{class:'today-mark',cx:p.x,cy:b.y+b.h-3,r:1.7,fill:accent}));
   if(isLast){if(settings.feedback==='ribbon')group.append(svgNode('path',{class:'latest-line',d:`M${b.x+8} ${b.y+b.h-4}H${b.x+b.w-8}`}));if(settings.feedback==='spark')group.append(svgNode('text',{class:'latest-star',x:b.x+b.w-4,y:b.y+5},'✧'));if(o.animate)group.append(svgNode('text',{class:'increment',x:b.x+b.w-3,y:b.y+4,'text-anchor':'end'},'+1'));}
   group.append(svgNode('title',{},p.word.label+' · '+p.word.count+' keer'+(today?' · vandaag genoemd':'')));svg.append(group);
  }
  target.replaceChildren(svg);return data;
 }
 root.WordwebView={draw,measure};
})(window);
