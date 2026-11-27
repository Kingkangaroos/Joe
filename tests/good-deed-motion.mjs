// Check the exported skin at 60 Hz, including interpolation between Blender frames.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const runtime=await readFile(new URL('../assets/good-deed/three-r170.js',import.meta.url));
const T=await import('data:text/javascript;base64,'+runtime.toString('base64'));
const bytes=await readFile(new URL('../assets/good-deed/good-deed.glb',import.meta.url));
const asset=await new T.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const model=asset.scene,root=model.getObjectByName('Root'),mouth=model.getObjectByName('Mouth');
const wrist=model.getObjectByName('HandL'),hips=model.getObjectByName('Hips');
assert.deepEqual(asset.animations.map(a=>a.name).sort(),['Cheer','Turn','Walk']);
for (const name of ['Heart','BootL','BootR','EyesAndBrows','Smile','Crown','ScallopedCape']) {
  assert.ok(model.getObjectByName(name),'Missing separately editable part '+name);
}
model.updateMatrixWorld(true);
// Measure the crown-free rest silhouette in world units. Relative reach and
// jump checks should keep working when the character's proportions change.
let height=0;
model.getObjectByName('Heart').traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  const v=new T.Vector3();
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
    height=Math.max(height,v.y);
  }
});
assert.ok(Math.abs(height-model.getObjectByName('GoodDeedRig').userData.restHeight)<.002,'Rest height used for framing');
function sole(bootName){
  let mesh;
  model.getObjectByName(bootName).traverse(o=>{if(o.isSkinnedMesh && o.material.name==='Dark rubber soles')mesh=o;});
  assert.ok(mesh,'Missing boot sole');
  const ground=[];
  const vertex=i=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    const p=vertex(i);if(p.y<.001)ground.push({i,p});
  }
  assert.ok(ground.length>=4);
  // All four corners must stay put, not just the ankle or rotation pivot.
  const indices=['x','z'].flatMap(axis=>{
    ground.sort((a,b)=>a.p[axis]-b.p[axis]);
    return [ground[0].i,ground.at(-1).i];
  });
  return ()=>indices.map(vertex);
}
const readSoles=[sole('BootL'),sole('BootR')];
for(const clip of asset.animations){
  const mixer=new T.AnimationMixer(model);
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
  action.clampWhenFinished=true;action.play();
  let anchor=null,support=null,drift=0,air=0,mouthWidth=0,reach=0;
  const lifts=[0,0],samples=Math.round(clip.duration*60);
  for(let i=0;i<=samples;i++){
    mixer.setTime(i*clip.duration/samples);model.updateMatrixWorld(true);
    const soles=readSoles.map(read=>read()),heights=soles.map(feet=>Math.min(...feet.map(pt=>pt.y)));
    assert.ok(Math.min(...heights)>-.003,clip.name+' passed below the floor');
    lifts.forEach((v,k)=>{lifts[k]=Math.max(v,heights[k]);});
    air=Math.max(air,Math.min(...heights));
    mouthWidth=Math.max(mouthWidth,mouth.scale.x);
    reach=Math.max(reach,wrist.getWorldPosition(new T.Vector3()).y-hips.getWorldPosition(new T.Vector3()).y);
    if(clip.name!=='Cheer'){
      const steps=clip.name==='Walk'?5:6;
      const swing=Math.min(steps-1,Math.floor(steps*i/samples))%2;
      const planted=1-swing;
      if(planted!==support){support=planted;anchor=soles[planted];}
      assert.ok(Math.abs(heights[planted])<.002,clip.name+' lost ground contact');
      soles[planted].forEach((p,k)=>{drift=Math.max(drift,p.distanceTo(anchor[k]));});
    }
  }
  if(clip.name==='Cheer') assert.ok(air>height*.225 && mouthWidth>1.25 && reach>height*.33,'Jump height, smile and raised hands');
  else {
    assert.ok(lifts.every(h=>h>.085),clip.name+' should lift both boots in turn');
    assert.ok(drift<.0015,clip.name+' planted foot drifted '+drift+' metres');
  }
  const p=root.getWorldPosition(new T.Vector3()),dir=new T.Vector3(0,0,1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()));
  assert.ok(Math.abs(p.x)<.001 && Math.abs(p.y)<.001);
  assert.ok(Math.abs(p.z-(clip.name==='Walk'?1.32:0))<.001);
  assert.ok(clip.name==='Turn'?dir.z<-.999:dir.z>.999);
  console.log(clip.name,'ground drift',Math.round(drift*1e5)/100,'mm, simultaneous clearance',air.toFixed(3),'m');
  mixer.stopAllAction();
}
