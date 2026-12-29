import * as T from 'three';
export type CreatureMotion='idle'|'walk'|'run'|'climb'|'swim'|'windup'|'strike'|'recover'|'hit'|'stun'|'transform'|'defeat';
type Joint={name:string;parent:number;at:T.Vector3};
type Part={name:string;geometry:T.BufferGeometry;material:T.Material|T.Material[]};
type RigTemplate={joints:Joint[];parts:Part[];height:number};
type Motion={skeleton:T.Skeleton;bones:Map<string,T.Bone>;phase:number;speed:number;state:CreatureMotion};
const templates=new WeakMap<T.Object3D,RigTemplate>();
const motions=new WeakMap<T.Object3D,Motion>();
const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp;
const ramp=(v:number,a:number,b:number)=>T.MathUtils.smoothstep(v,a,b);
const vec=(x:number,y:number,z=0)=>new T.Vector3(x,y,z);
function template(source:T.Object3D,kind:string):RigTemplate{
 const cached=templates.get(source);if(cached)return cached;
 source.updateWorldMatrix(true,true);
 const inverse=source.matrixWorld.clone().invert();
 const world=new T.Box3().setFromObject(source),box=world.clone().applyMatrix4(inverse);
 const h=Math.max(.5,box.max.y-box.min.y),base=box.min.y;
 const joints:Joint[]=[],ids=new Map<string,number>();
 const add=(name:string,parent:string|undefined,at:T.Vector3)=>{ids.set(name,joints.length);joints.push({name,parent:parent===undefined?-1:ids.get(parent)!,at});};
 const point=(name:string,fallback:T.Vector3)=>source.getObjectByName(kind+name)?.getWorldPosition(new T.Vector3()).applyMatrix4(inverse)??fallback;
 const eye=point('EyeL',vec(-h*.12,base+h*.72,h*.22));
 const neck=clamp(eye.y-h*.13,base+h*.44,base+h*.78);
 add('Root',undefined,vec(0,base));add('Pelvis','Root',vec(0,base+h*.26));add('Spine','Pelvis',vec(0,base+h*.40));add('Head','Spine',vec(0,neck));
 for(const [side,tag] of [[-1,'L'],[1,'R']] as const){
  const hip=vec(side*h*.145,base+h*.27),knee=vec(side*h*.15,base+h*.14,.015*h),foot=vec(side*h*.15,base+h*.055,.055*h);
  add('Thigh'+tag,'Pelvis',hip);add('Shin'+tag,'Thigh'+tag,knee);add('Foot'+tag,'Shin'+tag,foot);
  const shoulder=point('Arm'+tag,vec(side*h*.28,base+h*.45)),armObj=source.getObjectByName(kind+'Arm'+tag);
  const armBox=armObj?new T.Box3().setFromObject(armObj).applyMatrix4(inverse):new T.Box3(shoulder.clone(),shoulder.clone().add(vec(side*h*.15,-h*.25,0)));
  const end=vec(side===-1?armBox.min.x:armBox.max.x,armBox.min.y+(armBox.max.y-armBox.min.y)*.18,(armBox.min.z+armBox.max.z)*.5);
  if(end.distanceTo(shoulder)<h*.08)end.add(vec(side*h*.13,-h*.16));
  add('Arm'+tag,'Spine',shoulder);add('Elbow'+tag,'Arm'+tag,shoulder.clone().lerp(end,.48));add('Wrist'+tag,'Elbow'+tag,shoulder.clone().lerp(end,.83));
  add('Eye'+tag,'Head',point('Eye'+tag,vec(side*h*.12,eye.y,eye.z)));
  add('Brow'+tag,'Head',point('Brow'+tag,vec(side*h*.12,eye.y+h*.08,eye.z)));
 }
 const parts:Part[]=[];
 source.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const geo=o.geometry.clone();geo.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
  const pos=geo.getAttribute('position'),indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4);
  let joint:string|undefined;
  for(let p:T.Object3D|null=o;p&&p!==source;p=p.parent){const name=p.name.slice(kind.length);if(p.name.startsWith(kind)&&ids.has(name)){joint=name;break;}}
  const p=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i);const y=(p.y-base)/h,tag=p.x<0?'L':'R';
   let a='Pelvis',b='Spine',blend=ramp(y,.24,.48);
   if(joint?.startsWith('Eye')||joint?.startsWith('Brow')){a=joint;b=joint;blend=0;}
   else if(joint?.startsWith('Arm')){
    const t=joint.slice(-1),shoulder=joints[ids.get(joint)!].at,end=joints[ids.get('Wrist'+t)!].at,axis=end.clone().sub(shoulder);
    const v=p.clone().sub(shoulder).dot(axis)/Math.max(.0001,axis.lengthSq());
    if(v<.62){a=joint;b='Elbow'+t;blend=ramp(v,.26,.62);}else{a='Elbow'+t;b='Wrist'+t;blend=ramp(v,.70,1.04);}
   }else if(y<.30&&Math.abs(p.x)>h*.035){
    if(y<.10){a='Foot'+tag;b='Shin'+tag;blend=ramp(y,.055,.11);}
    else if(y<.19){a='Shin'+tag;b='Thigh'+tag;blend=ramp(y,.12,.19);}
    else{a='Thigh'+tag;b='Pelvis';blend=ramp(y,.20,.30);}
   }else if(p.y>neck-h*.10){a='Spine';b='Head';blend=ramp(p.y,neck-h*.10,neck+h*.06);}
   indices[i*4]=ids.get(a)!;indices[i*4+1]=ids.get(b)!;weights[i*4]=1-blend;weights[i*4+1]=blend;
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  parts.push({name:o.name,geometry:geo,material:o.material});
 });
 const result={joints,parts,height:h};templates.set(source,result);return result;
}
/** Retarget original Blender sculptures to real GPU-skinned bones. Cached bind geometry, independent poses per creature. */
export function rigCreature(source:T.Object3D,kind:string,register:(g:T.BufferGeometry)=>void){
 const t=template(source,kind),model=new T.Group(),bones=t.joints.map(j=>{const b=new T.Bone();b.name=kind+j.name;b.position.copy(j.at);return b;});
 model.name=kind;
 t.joints.forEach((j,i)=>{if(j.parent<0)model.add(bones[i]);else{bones[i].position.sub(t.joints[j.parent].at);bones[j.parent].add(bones[i]);}});
 model.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);
 for(const part of t.parts){register(part.geometry);const mesh=new T.SkinnedMesh(part.geometry,part.material);mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;model.add(mesh);mesh.bind(skeleton,new T.Matrix4());}
 const map=new Map(t.joints.map((j,i)=>[j.name,bones[i]]));motions.set(model,{skeleton,bones:map,phase:0,speed:0,state:'idle'});
 return {model,bones:map,skeleton};
}
export function attachCreatureMotion(body:T.Object3D,model:T.Object3D){const motion=motions.get(model);if(motion)motions.set(body,motion);}
export function resetCreature(body:T.Object3D){const m=motions.get(body);if(!m)return;for(const b of m.bones.values()){b.rotation.set(0,0,0);b.scale.setScalar(1);}m.phase=0;m.speed=0;m.state='idle';}
export function disposeCreature(body:T.Object3D){const m=motions.get(body);if(m)m.skeleton.dispose();}
export function poseCreature(body:T.Object3D,dt:number,state:CreatureMotion,speed=0,progress=0,style=''){
 const m=motions.get(body);if(!m)return false;
 const damping=1-Math.exp(-dt*15);m.speed=lerp(m.speed,speed,damping);m.phase+=dt*(3.4+m.speed*3.6);m.state=state;
 const gait=clamp(m.speed/2.4,0,1.25),wave=Math.sin(m.phase),act=state==='strike'?Math.sin(Math.PI*clamp(progress,0,1)):0;
 const wind=state==='windup'?ramp(progress,0,1):0,hit=state==='hit'?1:0,stun=state==='stun'?1:0,transform=state==='transform'?Math.sin(Math.PI*clamp(progress,0,1)):0;
 const set=(n:string,x=0,y=0,z=0)=>{const b=m.bones.get(n);if(b){b.rotation.x=lerp(b.rotation.x,x,damping);b.rotation.y=lerp(b.rotation.y,y,damping);b.rotation.z=lerp(b.rotation.z,z,damping);}};
 const smash=['slam','meteor','frost'].includes(style),caster=['fan','spiral','cross','volley','ring','beam'].includes(style),charge=['rush','pounce'].includes(style);
 const walk=state==='walk'||state==='run',climb=state==='climb',swim=state==='swim',flight=style==='sky'||style==='haunted';
 set('Pelvis',climb?-.16:swim?-.16:stun?-.18:0,walk?wave*.07*gait:0,walk?wave*.07*gait:0);
 set('Spine',wind*(charge?-.40:smash?-.24:-.14)+hit*.19+stun*.2+transform*-.13+act*(charge?-.28:smash?.23:0)+(swim?-.35:climb?-.17:0),act*(style==='sweep'?.48:.15),walk?wave*.045*gait:0);
 set('Head',wind*-.14+stun*.23+hit*.22+(swim?.22:0),walk?-wave*.045*gait:0,transform*.12);
 for(const [side,tag] of [[-1,'L'],[1,'R']] as const){
  const phase=m.phase+(side===1?Math.PI:0),s=Math.sin(phase),lift=Math.max(0,Math.cos(phase)),stride=flight?gait*.2:gait;
  set('Thigh'+tag,climb?-.48+s*.52:swim?s*.36:walk?s*.52*stride:stun?-.34:wind*-.14-act*.24);
  set('Shin'+tag,climb?.55+lift*.42:swim?.25+lift*.24:walk?lift*.60*stride:stun?.5:wind*.22+act*.40);
  set('Foot'+tag,walk?-lift*.23*stride:0);
  set('Arm'+tag,climb?-1.6+s*.68:swim?-1.1+s*.85:walk?-s*.46*gait:wind*(smash?-2.18:caster?-1.37:charge?-.35:-1.12)+act*(smash?1.45:caster?-1.20:.7)+hit*.32+stun*.28,style==='sweep'?side*act*.65:0,side*(flight&&walk?.28+s*.22:wind*(smash?.38:caster?.75:.48)+transform*.65+act*(style==='sweep'?1.15:.22)));
  set('Elbow'+tag,climb?-.4-lift*.5:swim?-.3-s*.28:walk?-.18-lift*.25:wind*(smash?-.32:-.62)-act*(caster?.12:.42));
  set('Wrist'+tag,wind*-.18+act*.28,act*side*.3,0);
 }
 if(state==='defeat'){set('Spine',.6);set('Head',.25);set('ThighL',-.5);set('ThighR',-.5);set('ShinL',.7);set('ShinR',.7);}
 return true;
}
