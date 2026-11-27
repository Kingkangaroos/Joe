import * as T from './assets/good-deed/three-r170.js';

const TAU = Math.PI * 2;

// Group identical geometry into instanced draws. The whole garden remains
// visible from behind the actor when the player orbits or changes direction.
export function plantGarden(scene) {
  let seed = 7193;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const stone = ['#c4ab85','#bda37e','#cdb38a','#c6ac88','#cdb899'];
  const greens = ['#41694f','#295641','#628455','#63794a','#3e6a4b'];
  const wooded = ['#365c4b','#567959','#416951','#4b7058'];
  const flowers = ['#e8aba0','#c96e78','#e4cc98','#f1e3bc'];
  const matte = new T.MeshStandardMaterial({color:0xffffff,roughness:.84});
  const metal = new T.MeshStandardMaterial({color:0xffffff,metalness:.45,roughness:.42});
  const glow = new T.MeshBasicMaterial({color:0xffffff});
  const outline = new T.Shape();
  const corners = [[-.5,-.38],[-.45,-.50],[.39,-.50],[.5,-.38],[.49,.38],[.4,.5],[-.39,.49],[-.5,.38]];
  corners.forEach(([x,y],i) => i ? outline.lineTo(x,y) : outline.moveTo(x,y));
  outline.closePath();
  const tile = new T.ExtrudeGeometry(outline,{depth:.05,bevelEnabled:true,bevelThickness:.014,bevelSize:.018,bevelSegments:1});
  tile.rotateX(-Math.PI/2);
  const forms = {
    box:new T.BoxGeometry(1,1,1), rod:new T.CylinderGeometry(.5,.56,1,10),
    orb:new T.SphereGeometry(.5,14,9), leaf:new T.SphereGeometry(.5,9,6),
    hedge:new T.DodecahedronGeometry(.5,1), spire:new T.ConeGeometry(.5,1,8), tile
  };
  const batches = new Map(), dummy = new T.Object3D(), up = new T.Vector3(0,1,0);
  const sightBlockers=[];
  let owner=null;
  function scenery(x,z,radius,build) {
    const prop={x,z,radius,instances:[],hidden:false};
    sightBlockers.push(prop);
    owner=prop;
    build();
    owner=null;
  }
  function put(shape,p,d,tint,rotation=[0,0,0],mat=matte) {
    const key=shape+mat.uuid;
    if(!batches.has(key)) batches.set(key,{geom:forms[shape],mat,items:[]});
    dummy.position.set(...p);
    if(rotation.isQuaternion) dummy.quaternion.copy(rotation);
    else dummy.rotation.set(...rotation);
    dummy.scale.set(...d);
    dummy.updateMatrix();
    batches.get(key).items.push([dummy.matrix.clone(),tint,owner]);
  }
  function stalk(a,b,diameter,color,mat=matte) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b),direction=end.clone().sub(start);
    const height=direction.length();
    const q=new T.Quaternion().setFromUnitVectors(up,direction.normalize());
    put('rod',start.lerp(end,.5).toArray(),[diameter,height,diameter],color,q,mat);
  }
  put('box',[0,-.18,0],[80,.26,80],'#627d58');
  put('box',[0,-.084,0],[20,.12,2.06],'#ada083');
  for(let row=-1;row<=1;row++) for(let i=-12;i<=12;i++)
    put('tile',[i*.81+(row===0?.4:0),-.067,row*.64],[.774,1,.607],pick(stone),[0,(rand()-.5)*.024,0]);
  for(const s of [-1,1]) for(let i=-17;i<=17;i++)
    put('tile',[i*.55,-.058,s*1.035],[.518,1,.175],pick(['#aca88a','#998d75','#b6ac8e']));

  function tree(x,z,h,c,tall) {
    stalk([x,0,z],[x+.04,h*.70,z],h*.042,'#72604b');
    if(tall) {
      for(let i=0;i<4;i++) {
        const k=1-i*.20;
        put('hedge',[x,h*(.36+i*.15),z],[h*.31*k,h*.54*k,h*.30*k],c,[0,rand()*TAU,0]);
      }
    } else {
      for(let i=0;i<5;i++){
        const a=i*TAU/5+rand()*.43;
        const bx=x+Math.cos(a)*h*.17,bz=z+Math.sin(a)*h*.155;
        stalk([x,h*.29,z],[bx,h*.68,bz],h*.028,'#75654c');
        put('hedge',[bx,h*(.64+i*.028),bz],[h*.47,h*.39,h*.45],c,[0,rand()*TAU,0]);
      }
      put('hedge',[x,h*.82,z],[h*.47,h*.39,h*.46],c);
    }
  }
  for(let i=0;i<28;i++){
    const a=TAU*i/28;
    put('hedge',[Math.cos(a)*16,-.52,Math.sin(a)*16],[7+rand()*6,3+rand()*3,7+rand()*4],pick(wooded),[0,a,0]);
  }
  for(const side of [-1,1]) {
    for(let i=-7;i<=7;i++){
      const s=.71+rand()*.49,x=i*1.12,z=side*(3.74+rand()*.37);
      put('hedge',[x,s*.37,z],[s*1.51,s*.87,s*1.16],pick(greens),[0,rand()*TAU,0]);
      const tx=i*1.77+(rand()-.5)*.68,tz=side*(6.2+rand()*3.2),h=2.5+rand()*2.05;
      scenery(tx,tz,h*.43,()=>tree(tx,tz,h,pick(wooded),i%3===0));
    }
    for(let i=-3;i<=3;i++) {
      const x=side*7,z=i*1.46,h=2.2+rand()*2;
      scenery(x,z,h*.43,()=>tree(x,z,h,pick(wooded),i%2===0));
    }
  }

  function lantern(x,y,z) {
    const bronze='#8e784b', iron='#51574b';
    put('rod',[x,y+.047,z],[.22,.09,.22],iron,[0,0,0],metal);
    put('box',[x,y+.225,z],[.15,.29,.15],'#ffe8ad',[0,0,0],glow);
    for(const a of [-1,1]) for(const b of [-1,1])
      stalk([x+a*.08,y+.07,z+b*.08],[x+a*.105,y+.365,z+b*.105],.018,iron,metal);
    put('spire',[x,y+.41,z],[.32,.18,.32],bronze,[0,Math.PI/4,0],metal);
    put('orb',[x,y+.52,z],[.06,.09,.06],bronze,[0,0,0],metal);
  }
  for(const s of [-1,1]) {
    const z=s*3.1;
    for(let i=-7;i<=7;i++) {
      if(Math.abs(i)<2) continue;
      put('box',[i*.74,.15,z],[.729,.39,.23],pick(['#afa786','#aaa087','#b8a98e']));
      put('tile',[i*.74,.34,z],[.75,1,.30],'#c8b69a');
    }
    for(const x of [-4.8,-1.16,1.16,4.8]){
      put('box',[x,.28,z],[.34,.62,.34],'#ada489');
      put('tile',[x,.58,z],[.40,1,.40],'#d0bc9e');
      scenery(x,z,.22,()=>lantern(x,.65,z));
    }
  }

  function arbour(x,z,angle) {
    const point=(u,h,v)=>[x+u*Math.cos(angle)+v*Math.sin(angle),h,z-u*Math.sin(angle)+v*Math.cos(angle)];
    const w=1.07, h=1.46, tint='#546651';
    for(const depth of [-.13,.13]){
      for(const s of [-1,1]) stalk(point(s*w,0,depth),point(s*w,h,depth),.042,tint,metal);
      let prev=point(-w,h,depth);
      for(let i=1;i<=24;i++){
        const a=Math.PI*i/24,y=h+w*Math.sin(a),u=-w*Math.cos(a),cur=point(u,y,depth);
        stalk(prev,cur,.044,tint,metal);prev=cur;
        if(depth>0 && i%3===0) stalk(point(u,y,-.13),point(u,y,.13),.022,tint,metal);
      }
    }
    for(const s of [-1,1]) for(let k=0;k<6;k++)
      stalk(point(s*w,k*.24,-.13),point(s*w,(k+1)*.24,.13),.026,tint,metal);
    for(let i=0;i<62;i++){
      const a=rand()*Math.PI,u=-w*Math.cos(a),y=h+w*Math.sin(a);
      put('leaf',point(u,y,rand()*.24-.12),[.15,.06,.10],pick(greens),[0,a,i]);
      if(i%7===0) put('orb',point(u,y+.03,.11),[.11,.093,.102],pick(flowers));
    }
  }
  for(const [x,z,angle] of [[-4.3,0,Math.PI/2],[4.5,0,Math.PI/2],[-.15,-3.23,0]]) {
    scenery(x,z,1.23,()=>arbour(x,z,angle));
  }

  function daisy(x,z,s,tint) {
    const h=s*(.29+rand()*.21),lean=(rand()-.5)*.10;
    stalk([x,-.02,z],[x+lean,h,z],.019*s,'#557247');
    for(const side of [-1,1]) put('leaf',[x+lean*.46+side*.056*s,h*.51,z],[.14*s,.042*s,.072*s],
      pick(greens),[0,-.4,side*.47]);
    const a0=rand()*TAU;
    for(let j=0;j<5;j++){
      const a=a0+j*TAU/5;
      put('leaf',[x+lean+Math.cos(a)*.045*s,h,z+Math.sin(a)*.045*s],[.11*s,.04*s,.067*s],tint,[0,-a,0]);
    }
    put('orb',[x+lean,h+.024*s,z],[.059*s,.039*s,.059*s],'#ecbc57');
  }
  for(const side of [-1,1]) for(let block=-5;block<=5;block++){
    const cx=block*.91,cz=side*(1.49+rand()*.25);
    for(let j=0;j<9;j++){
      const x=cx+(rand()-.5)*.83,z=cz+(rand()-.5)*.45,s=.59+rand()*.53;
      if(j>1) daisy(x,z,s,pick(flowers));
      else {
        const h=.65*s,tint=pick(['#8d79a4','#a593b4','#b188a4']);
        stalk([x,0,z],[x,h,z],.015*s,'#567052');
        for(let k=0;k<8;k++){
          const a=k*2.4,d=1-k*.073;
          put('leaf',[x+Math.cos(a)*.042*s,h*(.43+k*.075),z+Math.sin(a)*.044*s],
            [.11*s*d,.135*s*d,.11*s*d],tint,[.16,a,.21]);
        }
      }
    }
    for(let j=0;j<23;j++){
      const a=rand()*TAU,x=cx+(rand()-.5)*.93,z=cz+(rand()-.5)*.62;
      put('leaf',[x,.07,z],[.12,.19+rand()*.20,.069],pick(greens),[.7*Math.cos(a),a,.58*Math.sin(a)]);
    }
  }
  for(const s of [-1,1]) for(const x of [-3.62,-1.93,2.16,3.72]){
    const z=s*(2.31+.1*rand());
    put('rod',[x,.15,z],[.43,.34,.43],'#a66b51');
    put('rod',[x,.32,z],[.51,.075,.51],'#bc865e');
    put('hedge',[x,.44,z],[.62,.45,.59],'#345e45');
    for(let i=0;i<10;i++){
      const a=rand()*TAU,r=rand()*.23,bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r,h=.52+rand()*.17;
      const tint=pick(['#be5763','#de8b88','#c76c73']);
      for(let j=0;j<6;j++){
        const t=j*2.4,rad=.059-j*.007;
        put('leaf',[bx+Math.cos(t)*rad,h+j*.004,bz+Math.sin(t)*rad],
          [.09-j*.006,.06,.074],tint,[.43*Math.sin(t),-t,-.41*Math.cos(t)]);
      }
    }
  }
  const color=new T.Color();
  for(const {geom,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geom,mat,items.length);
    items.forEach(([matrix,tint,prop],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color.set(tint));
      if(prop)prop.instances.push({mesh,i,matrix});
    });
    mesh.computeBoundingSphere();
    mesh.castShadow=geom!==forms.box && mat!==glow;
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  // Hide only tall props in the sightline. Keep the original instance matrices
  // and fixed batch bounds so orbiting back restores every leaf and arch.
  const hidden=new T.Matrix4().makeTranslation(0,-100,0);
  return function clearSightline(camera,subject) {
    const dx=camera.x-subject.x,dz=camera.z-subject.z;
    const distance2=Math.max(.001,dx*dx+dz*dz);
    for(const prop of sightBlockers){
      const px=prop.x-subject.x,pz=prop.z-subject.z;
      const along=(px*dx+pz*dz)/distance2;
      const nearest=Math.min(1,Math.max(0,along));
      const radius=prop.radius+.75*(1-nearest);
      const blocked=along>0 && (px-nearest*dx)**2+(pz-nearest*dz)**2<radius**2;
      if(blocked===prop.hidden)continue;
      prop.hidden=blocked;
      for(const {mesh,i,matrix} of prop.instances){
        mesh.setMatrixAt(i,blocked?hidden:matrix);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}

export function makeAura(restHeight) {
  const root=new T.Group(), outline=new T.Shape();
  outline.moveTo(0,.075);outline.bezierCurveTo(-.12,.23,-.29,.12,-.232,-.02);
  outline.bezierCurveTo(-.18,-.13,-.07,-.20,0,-.254);
  outline.bezierCurveTo(.08,-.19,.19,-.13,.232,-.02);
  outline.bezierCurveTo(.29,.13,.11,.23,0,.075);
  const heart=new T.ExtrudeGeometry(outline,{depth:.076,bevelSize:.021,bevelThickness:.023,
    bevelSegments:3,bevelEnabled:true,curveSegments:10});heart.center();
  const star=new T.OctahedronGeometry(.055);
  const gold=new T.MeshStandardMaterial({color:'#ffca61',metalness:.52,roughness:.26,emissive:'#975719',emissiveIntensity:.18});
  const pieces=[[-.94,-.44,-.12,.47],[.96,-.30,-.21,.40],[-.82,-.05,-.25,.25],[.84,-.84,-.29,.22],
    [-.70,.18,-.24,.68],[.71,.02,-.30,.73],[1.03,-.64,-.18,.57],[-1.02,-.74,-.2,.53]]
    .map(([x,y,z,s],i)=>{
      const obj=new T.Mesh(i<4?heart:star,gold);
      obj.scale.set(s,i<4?s:s*1.8,s);root.add(obj);return {obj,x,y,z};
    });
  return {root, update(time,lift){
    pieces.forEach(({obj,x,y,z},i)=>{
      obj.position.set(x*(1+.05*lift),restHeight+y+.035*Math.sin(time*1.7+i)+.07*lift,z);
      obj.rotation.set(.05,.28*Math.sin(time*1.12+i),.17*Math.sin(i+time*.97));
    });
  }};
}
