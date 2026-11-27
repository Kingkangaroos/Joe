import * as T from './assets/good-deed/three-r170.js';
import { plantGarden, makeAura } from './good-deed-garden.js?v=2';

const $ = id => document.getElementById(id);
const stage=$('stage'),loading=$('loading'),status=$('status'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const buttons=[...document.querySelectorAll('[data-action]')],names={Walk:'Lopen',Turn:'Omdraaien',Cheer:'Yay!'};
const allControls=[...document.querySelectorAll('.actions button,.tools button,.options button')];
$('retry').addEventListener('click',()=>location.reload());
function fail(message){
  loading.hidden=false; $('load-text').textContent=message;$('recovery').hidden=false;
  status.textContent='3D onderbroken';allControls.forEach(b=>b.disabled=true);
}

async function openGarden(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Good Deed op een tuinpad. Sleep om het personage heen.');
  stage.prepend(canvas);
  let lost=false;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;fail('De 3D-weergave werd onderbroken.');});
  const scene=new T.Scene();scene.background=new T.Color('#bad2c6');scene.fog=new T.Fog('#adc2ab',7.1,25);
  const camera=new T.PerspectiveCamera(34,1,.07,75);
  const controls=new T.OrbitControls(camera,canvas);
  Object.assign(controls,{enablePan:false,enableDamping:true,dampingFactor:.14,minPolarAngle:.50,
    maxPolarAngle:1.37,minDistance:3.65,maxDistance:7.35,rotateSpeed:.72,zoomSpeed:.72});
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.fov=w/h<.74?38:34;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(stage);resize();
  const pmrem=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment();
  const reflection=pmrem.fromScene(room,.035);
  scene.environment=reflection.texture;scene.environmentIntensity=.64;room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight('#fff4db','#707d77',.94));
  const sun=new T.DirectionalLight('#ffedce',2.14);sun.position.set(-3.8,7,4.8);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-5.8,right:5.8,top:4.5,bottom:-4.5,near:.5,far:17});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias=.015;sun.shadow.bias=-.00025;scene.add(sun);
  const rim=new T.DirectionalLight('#ffd4b6',1.05);rim.position.set(3,3.6,-4.2);scene.add(rim);
  const clearSightline=plantGarden(scene);

  const actor=new T.Group();actor.position.x=-.66;actor.rotation.y=Math.PI/2;scene.add(actor);
  const asset=await new T.GLTFLoader().loadAsync(new URL('./assets/good-deed/good-deed.glb?v=2',import.meta.url).href);
  const model=asset.scene;actor.add(model);
  model.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.frustumCulled=false;}});
  const node=name=>model.getObjectByName(name);
  const root=node('Root'),crown=node('Crown'),feet=['FootL','FootR'].map(node);
  const eyes=['EyeL','EyeR'].map(node),chest=node('Chest');
  const {walkDistance:stride,restHeight}=node('GoodDeedRig')?.userData || {};
  const mixer=new T.AnimationMixer(model);
  const actions=new Map(asset.animations.map(clip=>[clip.name,mixer.clipAction(clip)]));
  if(!root||!crown||!chest||!feet.every(Boolean)||!eyes.every(Boolean)||!(stride>0)||!(restHeight>0)||
       !Object.keys(names).every(k=>actions.has(k))) throw Error('Good Deed rig is incomplete');
  const aura=makeAura(restHeight);scene.add(aura.root);crown.visible=aura.root.visible=false;
  for(const [id,obj] of [['hearts',aura.root],['crown',crown]]){
    $(id).addEventListener('click',()=>{obj.visible=!obj.visible;$(id).setAttribute('aria-pressed',String(obj.visible));});
  }

  const tex=document.createElement('canvas');tex.width=tex.height=64;
  const ctx=tex.getContext('2d'),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
  gradient.addColorStop(0,'rgba(34,24,26,1)');gradient.addColorStop(.45,'rgba(34,24,26,.53)');gradient.addColorStop(1,'rgba(34,24,26,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
  function softShadow(){
    const disc=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    disc.rotation.x=-Math.PI/2;disc.renderOrder=1;scene.add(disc);return disc;
  }
  const ankleHeights=feet.map(foot=>foot.getWorldPosition(new T.Vector3()).y);
  const footShadows=feet.map(softShadow),bodyShadow=softShadow();
  const at=new T.Vector3(),bootAt=new T.Vector3(),forward=new T.Vector3(),q=new T.Quaternion();
  const target=new T.Vector3(),delta=new T.Vector3(),offset=new T.Vector3(),orbital=new T.Spherical();
  const chestRest=chest.position.clone(),eyeRest=eyes.map(o=>o.scale.clone());
  let current=null,queue=[],align=null,finished=false,paused=false,last=0,clock=0;
  function worldHeading(){
    root.getWorldQuaternion(q);forward.set(0,0,1).applyQuaternion(q);
    return Math.atan2(forward.x,forward.z);
  }
  function targetHeight(y){return restHeight*.5+((crown.visible || aura.root.visible) ? .16 : 0)+.83*y;}
  function setView(angle,polar,distance){
    camera.position.copy(controls.target).add(offset.setFromSpherical(orbital.set(distance,polar,angle)));
    camera.lookAt(controls.target);controls.update();
  }
  function reframe(angle){
    root.getWorldPosition(at);controls.target.set(at.x,targetHeight(at.y),at.z);setView(worldHeading()+angle,1.36,5.92);
  }
  reframe(-.60);
  $('frame').addEventListener('click',()=>reframe(0));
  function showStatus(){
    let text=paused?'Gepauzeerd':align?'Naar de voorkant':current?names[current]:'In de tuin';
    if(queue.length)text+=' · hierna '+names[queue[0]].toLowerCase();
    if(status.textContent!==text)status.textContent=text;
    buttons.forEach(b=>{b.toggleAttribute('data-playing',b.dataset.action===current);b.toggleAttribute('data-queued',queue.includes(b.dataset.action));});
  }
  function setPaused(value){
    paused=value;
    const b=$('pause');b.setAttribute('aria-pressed',String(paused));b.title=paused?'Hervat de animatie':'Pauzeer de animatie';
    b.setAttribute('aria-label',b.title);b.querySelector('use').setAttribute('href',paused?'#play-icon':'#pause-icon');showStatus();
  }
  $('pause').addEventListener('click',()=>setPaused(!paused));
  function startClip(name){
    chest.position.copy(chestRest);eyes.forEach((o,i)=>o.scale.copy(eyeRest[i]));
    current=name;
    const action=actions.get(name);action.reset().setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
    action.play();mixer.update(0);showStatus();
  }
  function playNext(){
    if(current||align||!queue.length)return;
    let name=queue.shift();
    // At the path edge, take the same planted half-turn before walking back.
    if(name==='Walk'&&Math.abs(actor.position.x+Math.sin(actor.rotation.y)*stride)>2.05){
      queue.unshift(name);name='Turn';
    }
    if(name==='Cheer'){
      const angle=controls.getAzimuthalAngle(),diff=actor.rotation.y-angle;
      const shortest=Math.atan2(Math.sin(diff),Math.cos(diff));
      if(Math.abs(shortest)>Math.PI*.48){
        const turn=shortest-Math.sign(shortest)*.52;
        if(reduced.matches)setView(angle+turn,controls.getPolarAngle(),controls.getDistance());
        else{
          align={angle,turn,time:0,polar:controls.getPolarAngle(),distance:controls.getDistance()};
          showStatus();return;
        }
      }
    }
    startClip(name);
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{
    if(paused)setPaused(false);
    queue=[b.dataset.action];playNext();showStatus();
  }));
  controls.addEventListener('start',()=>{if(align){align=null;startClip('Cheer');}});
  mixer.addEventListener('finished',()=>{finished=true;});
  function tick(dt){
    clock+=dt;
    if(align){
      align.time+=dt;const u=Math.min(1,align.time/.68);
      setView(align.angle+align.turn*u*u*(3-2*u),align.polar,align.distance);
      if(u===1){align=null;startClip('Cheer');}
    }else if(current){
      mixer.update(dt);
      if(finished){
        // Transfer the exact final world pose before returning local bones to rest.
        model.updateWorldMatrix(true,true);root.getWorldPosition(at);const yaw=worldHeading();
        mixer.stopAllAction();actor.position.set(at.x,0,at.z);actor.rotation.y=yaw;
        current=null;finished=false;playNext();showStatus();
      }
    }else if(!reduced.matches){
      chest.position.y=chestRest.y+.008*Math.sin(clock*2.08);
      const blink=Math.max(0,1-Math.abs((clock%4.9)-3.88)/.09);
      eyes.forEach((eye,i)=>{eye.scale.y=eyeRest[i].y*(1-.91*blink);});
    }
  }
  function render(now){
    if(lost)return;
    const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(!paused)tick(dt);
    root.getWorldPosition(at);const yaw=worldHeading();
    aura.root.position.copy(at);aura.root.rotation.y=yaw;
    aura.update(reduced.matches?0:clock,current==='Cheer'?Math.min(1,at.y/.6):0);
    bodyShadow.position.set(at.x,.002,at.z);bodyShadow.scale.set(1.15+.3*at.y,.80+.3*at.y,1);
    bodyShadow.material.opacity=.32/(1+at.y*3);
    feet.forEach((foot,i)=>{
      foot.getWorldPosition(bootAt);const h=Math.max(0,bootAt.y-ankleHeights[i]),disc=footShadows[i];
      disc.position.set(bootAt.x+.07*forward.x,.004,bootAt.z+.07*forward.z);disc.rotation.z=yaw;
      disc.scale.set(.43+h*.24,.60+h*.15,1);disc.material.opacity=.63*Math.exp(-8*h);
    });
    target.set(at.x,targetHeight(at.y),at.z);
    delta.copy(target).sub(controls.target).multiplyScalar(1-Math.exp(-dt*6.6));
    delta.y=(target.y-controls.target.y)*(1-Math.exp(-dt*15));
    controls.target.add(delta);camera.position.add(delta);controls.update();
    clearSightline(camera.position,at);
    renderer.render(scene,camera);requestAnimationFrame(render);
  }
  document.addEventListener('visibilitychange',()=>{last=0;});
  if(lost)return;
  allControls.forEach(b=>b.disabled=false);loading.hidden=true;showStatus();requestAnimationFrame(render);
}
openGarden().catch(err=>{console.error('De Hartentuin',err);fail('Deze browser kon de 3D-tuin niet openen.');});
