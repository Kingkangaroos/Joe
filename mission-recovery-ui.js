(function () {
  'use strict';
  const R=window.GamenfyMissionRecovery, B=window.GamenfyOwnerBinding;
  const $=id=>document.getElementById(id);
  const accountKey='gamenfy_last_account_v1';
  const base='https://ttxjsoahmtennnufgeqx.supabase.co';
  const key='sb_publishable_5lYXJme36ggS2dWTJbMSCA_Ir9Uogab';
  const dayFormat=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'long',timeZone:'UTC'});
  let current,active,client,clientReady,original;
  const storage=()=>window.localStorage.getItem(accountKey);
  function message(head,text) {
    $('headline').textContent=head;
    $('status').textContent=text;
  }
  function busy(value) {
    for (const id of ['choose','device','retry','file','apply','fitbit','connect']) $(id).disabled=value;
    for (const check of $('list').querySelectorAll('input')) check.disabled=value;
  }
  function reset() {
    active=null;
    for (const id of ['review','retry','save','home']) $(id).hidden=true;
    $('list').replaceChildren();
  }
  function selected() {
    const out={};
    for (const el of $('list').querySelectorAll('input:checked')) (out[el.name] ||= {})[el.value]=true;
    return out;
  }
  function updateButton() {
    const n=R.count(selected());
    $('apply').disabled=!n;
    $('apply').textContent=n===1?'1 vinkje toevoegen':n+' vinkjes toevoegen';
  }
  function list(log,selectable) {
    const el=$('list');
    el.replaceChildren();
    for (const [k,name] of Object.entries(R.names)) {
      const days=Object.keys(log[k]||{}).sort().reverse();
      if (!days.length) continue;
      const group=document.createElement('details'), title=document.createElement('summary');
      title.textContent=name+' · '+days.length;
      group.append(title);
      if (selectable) {
        for (const day of days) {
          const label=document.createElement('label'), input=document.createElement('input');
          label.className='day';
          input.type='checkbox'; input.checked=true; input.name=k; input.value=day;
          input.addEventListener('change',updateButton);
          label.append(input,dayFormat.format(new Date(day)));
          group.append(label);
        }
      } else {
        const dates=document.createElement('p');
        dates.textContent=days.map(day=>dayFormat.format(new Date(day))).join(' · ');
        group.append(dates);
      }
      el.append(group);
    }
    $('review').hidden=!selectable;
    if (selectable) updateButton();
  }

  // Load only the auth SDK, after inspecting the original storage. The normal
  // account gate clears caches on switch and must never run on this surface.
  async function getClient() {
    if (client) return client;
    if (!window.supabase) {
      if (!clientReady) clientReady=new Promise((resolve,reject)=>{
        const sdk=document.createElement('script');
        sdk.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        sdk.onload=resolve;
        sdk.onerror=()=>{ clientReady=null; reject(Error('sdk')); };
        document.head.append(sdk);
      });
      await clientReady;
    }
    client=window.supabase.createClient(base,key,{auth:{persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
    return client;
  }
  async function apiFor(owner) {
    const supa=await getClient();
    async function request(path,args) {
      const {data:{session}}=await supa.auth.getSession();
      if (!session) throw Error('login');
      const token=session.access_token;
      const {data:{user},error}=await supa.auth.getUser(token);
      if (error || !user?.id) throw Error('login');
      const fingerprint=await B.fingerprintUserId(user.id);
      if (!B.compareFingerprint(owner,fingerprint).match || storage()!==original ||
          (original && user.id!==original)) throw Error('mismatch');
      const options={cache:'no-store',redirect:'error',headers:{apikey:key,Authorization:'Bearer '+token}};
      if (args) {
        options.method='POST';
        options.headers['Content-Type']='application/json';
        options.body=JSON.stringify(args);
      }
      const res=await fetch(base+'/functions/v1/'+path,options);
      if (path.startsWith('fitbit-sync?')) {
        if (res.status===401) throw Error('owner');
        if (res.status===409 && (await res.json()).error==='needs_reauth') throw Error('reauth');
      }
      if (res.status===409) throw Error('conflict');
      if (!res.ok) throw Error('cloud');
      return res.json();
    }
    return {
      async history(){ return request('fitbit-sync?client_history=1',{}); },
      async reauth(){ return request('fitbit-sync?client_reauth=1',{}); },
      async status(){ return request('fitbit-sync?client_status=1'); },
      async read(){ return (await request('gamenfy-state-read?keys=rpg')).rows?.rpg; },
      async write(args){ return request('gamenfy-rpg-write',args); }
    };
  }
  function describe(n){return n===1?'1 vinkje':n+' vinkjes';}
  async function compare(source) {
    current=source;
    reset();
    busy(true);
    $('device').hidden=source.device===true;
    $('source').textContent=source.device?'Op dit apparaat':source.fitbit?'Via Fitbit':'Gekozen bestand';
    const n=R.count(source.log);
    try {
      if (!n) {
        message('Geen vinkjes uit deze periode gevonden',source.device?
          'Een app op je beginscherm kan een eigen kopie hebben. Open daar via Settings de optie Missies herstellen. Wis geen websitegegevens.':
          'Dit bestand bevat geen herstelbare missievinkjes uit deze periode. Je kunt een andere kopie kiezen.');
        $('home').hidden=false;
        return;
      }
      if (!source.linked) {
        $('save').hidden=false;
        message(describe(n)+' gevonden','Deze kopie kan ik niet aan je account koppelen. Bewaar de missievinkjes apart voor handmatige controle. Je account blijft ongewijzigd.');
        list(source.log,false);
        return;
      }
      message(describe(n)+' gevonden','Bezig met vergelijken met je account…');
      const api=await apiFor(source.owner);
      const row=await api.read();
      $('save').hidden=!!source.fitbit;
      const delta=R.missing(source.log,row);
      const additions=R.count(delta);
      if (!additions) {
        message('Geen extra vinkjes gevonden',describe(n)+' gecontroleerd. Bestaande vinkjes, resets en handmatige correcties blijven staan. Hieronder zie je de gecontroleerde datums.');
        list(source.log,false);
        $('home').hidden=false;
        return;
      }
      active={api,row};
      message(describe(additions)+' teruggevonden', 'Deze datums ontbreken in je account. Alleen de geselecteerde vinkjes worden toegevoegd.');
      list(delta,true);
    } catch (e) {
      const problem={
        login:'Je bent hier niet ingelogd. Bewaar eerst je vinkjes. Open dit bestand daarna via Missies herstellen op een apparaat waarop je bent ingelogd.',
        mismatch:'De kopie en het ingelogde account komen niet overeen. Er is niets toegevoegd.',
        baseline:'De versie van je account is veranderd of de online gegevens zijn onvolledig. Automatisch herstel is geblokkeerd.'
      };
      $('retry').hidden=false;
      if (e.message==='mismatch') {
        message('Ander account gevonden',problem.mismatch);
        $('save').hidden=true;
      } else {
        message(describe(n)+' gevonden',problem[e.message]||'Je account is nu niet bereikbaar. Bewaar je vinkjes of probeer opnieuw.');
        $('save').hidden=!!source.fitbit;
        if (!source.device || e.message==='baseline') list(source.log,false);
      }
    } finally { busy(false); }
  }
  async function device() {
    reset(); busy(true);
    try {
      original=storage();
      const log=R.collect(k=>localStorage.getItem(k));
      const owner=original && B.createManifest(await B.fingerprintUserId(original));
      await compare({device:true,log,owner,linked:!!owner});
    } catch {
      message('Geen toegang tot lokale opslag','Je kunt ook een eerder opgeslagen back-up kiezen.');
      busy(false);
    }
  }
  $('save').onclick=()=>{
    if (!current || $('save').hidden) return;
    const owner=current.linked?B.createManifest(B.inspectManifest(current.owner).fingerprint):null;
    const body=JSON.stringify({app:'gamenfy-missions',version:1,owner,generation:0,log:current.log});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));
    a.download='gamenfy-missies-2026.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  $('apply').onclick=async()=>{
    if (!active || $('apply').disabled) return;
    const chosen=selected(), {api,row}=active;
    active=null;
    busy(true);
    message('Vinkjes controleren…','Je huidige voortgang blijft behouden.');
    try {
      await R.restore(api,row,chosen);
      reset();
      message(describe(R.count(chosen))+' teruggezet','De opgeslagen datums zijn opnieuw opgehaald en gecontroleerd. Open Gamenfy om je levels opnieuw te laten berekenen.');
      list(chosen,false);
      $('home').hidden=false;
    } catch (e) {
      $('review').hidden=true;
      $('list').replaceChildren();
      $('retry').hidden=false;
      message('Herstel niet bevestigd', e.message==='conflict'?
        'Je voortgang is intussen veranderd. Vergelijk opnieuw om de nieuwste versie te gebruiken.':
        'Ik kon het resultaat niet controleren. Vergelijk opnieuw om te zien welke vinkjes nog ontbreken.');
    } finally { busy(false); }
  };
  $('choose').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const file=$('file').files[0];
    if (!file) return;
    reset(); busy(true); $('file').value='';
    try {
      if (file.size>32*1024*1024) throw Error('size');
      const source=R.readFile(JSON.parse(await file.text()));
      await compare(source);
    } catch (e) {
      current=null;
      $('source').textContent='Gekozen bestand';
      $('device').hidden=false;
      message('Bestand niet geopend',e.message==='size'?'Kies een back-up kleiner dan 32 MB.':'Kies een geldig Gamenfy-back-upbestand in JSON-formaat.');
      busy(false);
    }
  };
  $('retry').onclick=()=>compare(current);
  $('device').onclick=device;
  // Only a status check runs on load. The historical health request requires
  // a tap, is limited to the incident and never receives raw measurements.
  let awaitingConsent=false,checkingConnection=false;
  async function fitbitApi() {
    if (!original) throw Error('login');
    const owner=B.createManifest(await B.fingerprintUserId(original));
    return {owner,api:await apiFor(owner)};
  }
  function showConnection(needed) {
    $('connect').hidden=!needed;
    $('fitbit').hidden=needed;
    $('fitNote').textContent=needed?
      'Geef Google opnieuw toestemming om je eerdere metingen te kunnen controleren. Kom daarna terug naar deze pagina.':'';
  }
  async function status() {
    if (checkingConnection || !original || $('fitbit').disabled) return;
    checkingConnection=true;
    try {
      const {api}=await fitbitApi();
      const state=await api.status();
      if (!state?.ok || $('fitbit').disabled) return;
      showConnection(state.needsReauth);
      if (awaitingConsent && state.connected && !state.needsReauth) {
        awaitingConsent=false;
        await checkFitbit();
      }
    } catch (e) {
      if (e.message==='owner') $('health').hidden=true;
    } finally { checkingConnection=false; }
  }
  async function checkFitbit() {
    busy(true);
    $('fitNote').textContent='Gamenfy controleert je metingen. Dit kan even duren…';
    try {
      const {owner,api}=await fitbitApi();
      const result=await api.history();
      if (!result?.ok || !result.log) throw Error('source');
      const log={};
      R.eachDay(result.log,(key,day)=>{
        if (['sleep','walking','workout'].includes(key)) (log[key] ||= {})[day]=true;
      });
      const partial=(result.partial||[]).filter(k=>['sleep','walking','workout'].includes(k));
      $('fitNote').textContent=partial.length?
        'Een deel van de metingen ontbreekt voor '+partial.map(k=>R.names[k]).join(', ')+'. Probeer het later nog eens.':'Meting gecontroleerd voor de hele periode.';
      if (!R.count(log)) {
        if (!partial.length) $('fitNote').textContent='Fitbit heeft geen dagen gevonden die aan de voorwaarden voldoen.';
        return;
      }
      await compare({owner,linked:true,log,fitbit:true});
      if (partial.length) $('status').textContent+=' Sommige metingen ontbreken. Kijk hieronder bij Fitbit.';
      $('source').scrollIntoView?.({block:'start'});
    } catch (e) {
      if (e.message==='reauth') showConnection(true);
      else $('fitNote').textContent=fitProblem(e);
    } finally { busy(false); if (active) updateButton(); }
  }
  function fitProblem(e) {
    if (e.message==='login') return 'Open de pagina via Settings in de Gamenfy-app waarin je bent ingelogd.';
    if (e.message==='owner' || e.message==='mismatch') return 'Er is geen Fitbit-koppeling voor dit account.';
    return 'Fitbit kon niet worden gecontroleerd. Je gegevens zijn behouden. Probeer het later opnieuw.';
  }
  $('connect').onclick=async()=>{
    busy(true);
    const popup=window.open('about:blank','_blank');
    try {
      const {api}=await fitbitApi();
      const reply=await api.reauth();
      const url=new URL(reply.url);
      if (!reply.ok || url.origin!==base || url.pathname!=='/functions/v1/fitbit-sync' ||
          url.searchParams.get('auth')!=='1' || !url.searchParams.get('ticket')) throw Error('link');
      awaitingConsent=true;
      $('fitNote').textContent='Rond de koppeling af bij Google en kom hier terug. Je kunt dan je oude vinkjes controleren.';
      $('fitbit').hidden=false;
      if (popup) {
        popup.opener=null;
        popup.location.replace(url.href);
      } else window.location.assign(url.href);
    } catch (e) {
      popup?.close();
      $('fitNote').textContent=fitProblem(e);
    } finally { busy(false); if (active) updateButton(); }
  };
  $('fitbit').onclick=checkFitbit;
  window.addEventListener('focus',()=>{ if (awaitingConsent) status(); });
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden && awaitingConsent) status(); });
  device().then(status);
})();
