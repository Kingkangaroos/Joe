(() => {
  'use strict';
  // Phase and film indices are persisted. Append only within each list.
  const phases = [
    ['Werkelijkheid','Wat meet je eigenlijk?',
      ['David Attenborough: A Life on Our Planet','Docu','Welke soorten en gebieden zie je zelden in een natuurfilm?',80216393],
      ['A Trip to Infinity','Docu','Is een oneindig universum hetzelfde als wiskundige oneindigheid?',81273453],
      ['Interstellar','Fictie','Waar gaat het verhaal verder dan een meetbare voorspelling?'],
      ['The Theory of Everything','Biografisch drama','Welk bewijs voor Hawkings ideeën zou je nog willen zien?'],
      ['Our World in Data · Living Planet Index','https://ourworldindata.org/2026-lpi-update','Vergelijk een gemiddelde verandering in gevolgde populaties met het totale aantal dieren. Hoe zou je dezelfde grafiek misleidend kunnen samenvatten?']],
    ['Het brein','Wie stuurt je aandacht?',
      ['The Social Dilemma','Docudrama','Welke bewering steunt op onderzoek en welke op een gespeelde scène?',81254224],
      ['The Truman Show','Fictie','Hoe zou Truman zijn vermoeden kunnen testen zonder alles als bevestiging te zien?'],
      ['Stutz','Interview','Zou een andere cliënt hetzelfde resultaat krijgen?',81387962],
      ['A Beautiful Mind','Biografisch drama','Waar maakt de film een innerlijke ervaring zichtbaar voor de kijker?'],
      ['Good Will Hunting','Fictie','Welke andere verklaring past bij Wills keuzes?'],
      ['The Matrix','Fictie','Welke waarneming zou de theorie van Morpheus ontkrachten?'],
      ['National Academies · Social Media and Adolescent Health','https://www.nationalacademies.org/read/27396/chapter/6','Zoek een verband dat ook andersom kan werken. Wat zegt onderzoek onder jongeren over jouw eigen schermtijd als volwassene?']],
    ['Taal & logica','Wie overtuigt je en waarom?',
      ['The Trial of the Chicago 7','Historisch drama','Welk argument blijft overeind als je de muziek en publieksreacties wegdenkt?',81043755],
      ['12 Angry Men','Fictie','Wanneer is een alternatief scenario genoeg voor redelijke twijfel?'],
      ['The Two Popes','Drama','Kun je het sterkste argument van beide mannen eerlijk navertellen?',80174451],
      ['Arrival','Sciencefiction','Hoe zou je taalinvloed op waarneming in een experiment testen?'],
      ['The Man from Earth','Fictie','Is een verhaal zonder tegenspraak ook bewezen?'],
      ['National Archives · Chicago 8 Statement','https://www.archives.gov/chicago/highlights/chicago-8','Waarom acht namen in het archief en zeven in de titel? Vergelijk het perspectief van de verdachten met dat van de regisseur. Ook een originele verklaring is partijdig.']],
    ['Mens & maatschappij','Hoe wordt een systeem zichtbaar?',
      ['13TH','Docu','Welke verklaring voor Amerikaanse gevangeniscijfers krijgt weinig ruimte?',80091741],
      ['The Big Short','Drama','Wie had dezelfde informatie maar trok een andere conclusie?'],
      ['The Laundromat','Satire','Welke stap in de geldstroom vraagt om een origineel document?',80994011],
      ['The Founder','Biografisch drama','Hoe verandert het verhaal vanuit de franchisehouder?'],
      ['Bureau of Justice Statistics · Prisoners in 2023','https://bjs.ojp.gov/library/publications/prisoners-2023-statistical-tables','Vergelijk aantallen met cijfers per inwoner. Let op de periode en wie er meetelt. Welke oorzaak kun je met deze tabellen alleen nog niet vaststellen?']],
    ['Grote denkers','Wat wist iemand op dat moment?',
      ['Einstein and the Bomb','Docudrama','Welke onzekerheid had Einstein nog toen hij de brief ondertekende?',81474469],
      ['Oppenheimer','Historisch drama','Aan wie schrijft de film een beslissing toe die meerdere mensen namen?'],
      ['Martha','Portret','Welke mislukkingen zouden buiten beeld blijven als je dit succesrecept kopieert?',81479059],
      ['The Imitation Game','Historisch drama','Wiens bijdrage verdwijnt als één persoon de held wordt?'],
      ['U.S. Department of Energy · Einstein’s brief uit 1939','https://www.osti.gov/opennet/manhattan-project-history/Events/1939-1942/einstein_letter.htm','Reconstrueer de tijdlijn. Maak onderscheid tussen een waarschuwing, een aanbeveling en de latere beslissing om een wapen in te zetten.']],
    ['Verbanden leggen','Werkt één goed idee ook op schaal?',
      ['The Boy Who Harnessed the Wind','Biografisch drama','Welke middelen had William nodig naast zijn technische kennis?',80200047],
      ['Moneyball','Sportdrama','Wat gebeurt er met een voordeel zodra iedereen dezelfde maatstaf gebruikt?'],
      ['The Remarkable Life of Ibelin','Docu','Wat vertelt één levensverhaal je over de waarde van online vriendschappen?',81759420],
      ['The Social Network','Drama','Welke rol spelen timing en netwerkeffecten naast programmeertalent?'],
      ['Wereldbank · Toegang tot elektriciteit in Malawi','https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS?locations=MW','Leg het dorpsverhaal naast de landelijke trend. Meet toegang tot stroom ook betrouwbaarheid of water voor irrigatie? Welke gegevens ontbreken?']],
    ['Zelf creëren','Wie maakt het eindresultaat mogelijk?',
      ['tick, tick… BOOM!','Musical','Wat kun je morgen maken zonder de levensstijl van de hoofdpersoon over te nemen?',81149184],
      ['The Greatest Night in Pop','Docu','Wiens werk hoor je op de opname maar zie je nauwelijks in beeld?',81720500],
      ['The Prestige','Fictie','Hoe stuurt de maker je aandacht weg van cruciale informatie?'],
      ['U.S. Copyright Office · Compositie en opname','https://www.copyright.gov/register/pa-sr.html','Kies één lied en onderscheid de makers van het muziekstuk en de opname. Wie zou je bij een eigen project expliciet vermelden?']]
  ];
  const key = 'rpg_character_v1';
  const read = () => JSON.parse(localStorage.getItem(key) || '{}').cinema || {};
  const films = p => phases[p].slice(2,-1);
  const fields = ['Wat beweert de film?', 'Wat ondersteunt of nuanceert de bron?', 'Wat zou je van mening doen veranderen?'];
  const pane = document.createElement('dialog');
  pane.id = 'cinema';
  pane.setAttribute('aria-label','Path to Superiority · Cinema');
  document.body.appendChild(pane);
  let p = 0, dirty = false, previous;
  let syncing = !!(window.supabase && window.initCloudSync && window.parent === window);
  const $ = sel => pane.querySelector(sel);
  function paint() {
    const data = read();
    const [topic,question] = phases[p];
    const [name,url,challenge] = phases[p].at(-1);
    const review = data.reviews?.[p];
    const seen = data.watched?.[p] || [];
    const count = phases.reduce((n,_,i)=>n+films(i).filter((_,j)=>data.watched?.[i]?.[j]).length,0);
    const earned = phases.filter((_,i)=>data.reviews?.[i]?.earned).length;
    pane.innerHTML = `
      <header><span>PATH TO SUPERIORITY<br><strong>Cinema</strong></span><button aria-label="Sluiten" data-close>×</button></header>
      <main>
        <div class="numbers"><span data-seen>${count}/30 gezien</span><span>${earned}/7 bronchecks</span></div>
        <nav aria-label="Fases">${phases.map(([title],i)=>`<button data-phase="${i}" aria-label="${i+1} · ${title}" aria-current="${p===i?'step':'false'}">${i+1}${data.reviews?.[i]?.earned?'✓':''}</button>`).join('')}</nav>
        <div class="hero"><b>FASE 0${p+1} &nbsp; / &nbsp; ${topic.toUpperCase()}</b><h2>${question}</h2></div>
        <p>Begin met de eerste twee films. De rest is extra. Vink aan wat je hebt gezien.</p>
        ${films(p).map(([title,type,prompt,id],j)=>`
          ${j===2?'<h3>Extra films</h3>':''}
          <article>
            <label><input type="checkbox" data-film="${j}" ${seen[j]?'checked':''}><span>${title}</span></label>
            <small>${type} · <a target="_blank" rel="noopener noreferrer" href="${id?'https://www.netflix.com/nl/title/'+id:'https://www.justwatch.com/nl/zoeken?q='+encodeURIComponent(title)}">${id?'Netflix':'Zoek op JustWatch'} ↗</a></small>
            <p>${prompt}</p>
          </article>`).join('')}
        <section>
          <b>BRONCHECK &nbsp; ${review?.earned?'✓ 50 XP verdiend':'+50 XP'}</b>
          <h3>Toets de eerste film</h3>
          <a target="_blank" rel="noopener noreferrer" href="${url}">${name} ↗</a>
          <p>${challenge}</p>
          <p>Vink de eerste film aan en vul alle drie de antwoorden in. Je beoordeelt je eigen werk. Eén beloning per fase.</p>
          ${fields.map(f=>`<label>${f}<textarea maxlength="1200" rows="2"></textarea></label>`).join('')}
          <button data-save>Antwoorden opslaan</button>
        </section>
        <button data-next>${p===6?'Terug naar Skills':'Volgende fase · '+phases[p+1][0]+' →'}</button>
      </main><output role="status"></output>`;
    pane.querySelectorAll('textarea').forEach((el,i)=>el.value=review?.answers[i]||'');
    dirty=false;
    if(syncing) {
      pane.querySelectorAll('input,textarea,[data-save]').forEach(el=>el.disabled=true);
      status('Je voortgang wordt geladen…');
    }
  }
  function status(msg){ $('output').textContent=msg; }
  function save() {
    if(!dirty) return true;
    const answers=Array.from(pane.querySelectorAll('textarea'),el=>el.value);
    try {
      const grant=window.saveCinemaReview(p,answers);
      if(JSON.stringify(read().reviews?.[p]?.answers)!==JSON.stringify(answers)) throw Error();
      const earned=read().reviews[p].earned;
      if(earned) {
        $('section b').textContent='BRONCHECK ✓ 50 XP verdiend';
        const n=phases.filter((_,i)=>read().reviews?.[i]?.earned).length;
        $('.numbers span:last-child').textContent=n+'/7 bronchecks';
        $('[aria-current="step"]').textContent=(p+1)+'✓';
      }
      dirty=false;
      status(grant?'Broncheck opgeslagen · +50 XP':earned?'Opgeslagen':'Concept opgeslagen');
      return true;
    } catch { status('Opslaan mislukt. Houd dit scherm open en probeer opnieuw.'); return false; }
  }
  function go(i) {
    if(!save()) return;
    if(i===7){pane.close();return;}
    p=i;
    paint();
    pane.scrollTop=0;
    $('[aria-current="step"]').focus({preventScroll:true});
  }
  pane.oninput=e=>{if(e.target.matches('textarea')){ dirty=true; status('Nog niet opgeslagen'); }};
  pane.onchange=e=>{
    const box=e.target;
    if(!box.matches('[data-film]')) return;
    try {
      const char=JSON.parse(localStorage.getItem(key)||'null') || window.getCharacter();
      const data=char.cinema ||= {};
      const watched=data.watched ||= {};
      const list=watched[p] ||= [];
      list[box.dataset.film]=box.checked;
      localStorage.setItem(key,JSON.stringify(char));
      const n=phases.reduce((n,_,i)=>n+films(i).filter((_,j)=>watched[i]?.[j]).length,0);
      $('[data-seen]').textContent=n+'/30 gezien';
      if(box.dataset.film==='0'&&box.checked&&!data.reviews?.[p]?.earned) dirty=true;
      if(dirty) save(); else status('Kijklijst opgeslagen');
    } catch {box.checked=!box.checked;status('Opslaan mislukt. Probeer opnieuw.');}
  };
  pane.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-close'))go(7);
    if(b.hasAttribute('data-phase'))go(Number(b.dataset.phase));
    if(b.hasAttribute('data-next'))go(p+1);
    if(b.hasAttribute('data-save')){dirty=true;save();}
  };
  window.addEventListener('pagehide',()=>{if(pane.open&&dirty)save();});
  pane.oncancel=e=>{if(!save())e.preventDefault();};
  pane.onclose=()=>{
    document.body.style.overflow=previous;
    if(typeof renderRSGrid==='function')renderRSGrid();
    if(document.querySelector('#sdOverlay [data-cinema]')){
      document.getElementById('sdOverlay').remove();
      openSkillDetail('superiority');
    }
  };
  window.openCinema=()=>{
    if(pane.open)return;
    const data=read();
    p=Math.max(0,phases.findIndex((_,i)=>!data.reviews?.[i]?.earned));
    paint();
    previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    pane.showModal();
    pane.scrollTop=0;
  };
  document.addEventListener('click',e=>{if(e.target.closest('[data-cinema]'))window.openCinema();});
  window.addEventListener('gamenfy:cloud-sync-ready',e=>{
    if(e.detail?.appKey!=='rpg')return;
    syncing=false;
    if(pane.open&&!dirty){
      const data=read();
      if(!pane.scrollTop)p=Math.max(0,phases.findIndex((_,i)=>!data.reviews?.[i]?.earned));
      paint();
    }
  });
})();
