import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {StudioArt,motionClip} from '../src/game/studioArt.ts';
import type {Biome} from '../src/game/worldArt.ts';
const loader=new GLTFLoader();
async function read(name:string){
 const b=await readFile(new URL('../public/models/'+name+'.glb',import.meta.url));
 return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer,'');
}
const hero=await read('pip-rig');
const names=hero.animations.map(a=>a.name).sort();
assert.deepEqual(names,['Attack','Attack2','Block','Climb','Dodge','Fall','Heavy','Hit','Idle','Jump','Land','Run','Skill','Sneak','Sprint','Swim','Walk']);
let meshes=0,bones=0;
hero.scene.traverse(o=>{
 if(o instanceof T.SkinnedMesh){meshes++;assert.ok(o.skeleton.bones.length>=16);assert.ok(o.geometry.getAttribute('skinWeight'));}
 if(o instanceof T.Bone)bones++;
});
assert.ok(meshes>=8&&meshes<=15);assert.ok(bones>=16);
const biomes:Biome[]=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
const landmarks=new Map<Biome,Awaited<ReturnType<typeof read>>>();
for(const theme of biomes){
 const asset=await read('landmark-'+theme);landmarks.set(theme,asset);
 const box=new T.Box3().setFromObject(asset.scene);const size=box.getSize(new T.Vector3());
 assert.ok(size.x>1&&size.y>1&&size.y<3.6&&size.z>.8,theme+' model bounds');
 let parts=0;asset.scene.traverse(o=>{if(o instanceof T.Mesh){parts++;assert.ok(o.geometry.attributes.normal);}});
 assert.ok(parts>=3&&parts<=18,theme+' model batches');
}
const art=new StudioArt({hero,landmarks}),parent=new T.Group(),rig=art.makeHero(parent)!;
const weapon=new T.Group();parent.add(weapon);
const motion={dt:1/60,time:0,speed:5,vy:0,grounded:true,land:0,dodge:0,block:false,strike:0,attackLength:.4,attackType:0};
const start=new T.Vector3(),end=new T.Vector3();rig.grip!.getWorldPosition(start);
for(let i=0;i<20;i++)rig.update(motion,weapon);
rig.grip!.getWorldPosition(end);assert.ok(start.distanceTo(end)>.01,'skeletal animation moves palm');
const knee=rig.root.getObjectByName('ShinR')!;const run=knee.quaternion.clone();
motion.grounded=false;motion.vy=8;for(let i=0;i<20;i++)rig.update(motion,weapon);
assert.ok(run.angleTo(knee.quaternion)>.05,'jump pose actually changes knee');
motion.grounded=true;motion.strike=.4;for(let i=0;i<15;i++)rig.update(motion,weapon);
assert.ok(weapon.position.toArray().every(Number.isFinite),'weapon attachment follows skeleton');
assert.equal(motionClip({...motion,strike:0,speed:2.8}), 'Walk');
assert.equal(motionClip({...motion,strike:0,speed:7}), 'Sprint');
assert.equal(motionClip({...motion,strike:0,locomotion:'climb'}), 'Climb');
assert.equal(motionClip({...motion,strike:0,locomotion:'swim'}), 'Swim');
assert.equal(motionClip({...motion,attackType:1}), 'Heavy');
assert.equal(motionClip({...motion,attackType:2}), 'Skill');
for(const b of biomes)assert.ok(art.landmark(b));
rig.dispose();art.dispose();
console.log('13 Blender GLBs parsed; hero rig, 17 clips, landmark bounds, skinned poses and hand attachment verified.');

const cast=await read('cast');
const workshop=new StudioArt({cast,landmarks:new Map()});
const holder=new T.Group();
for(const id of ['Ranger','Trader','Keeper','Raider','Hexer','Bee','Snail','Pet_owl','Pet_dragon','Pet_bot','Pet_fox',
  ...Array.from(landmarks.keys(),k=>'Hat_'+k)]){
  const obj=workshop.cast(id,holder);
  assert.ok(obj,id);
  const bounds=new T.Box3().setFromObject(obj);
  assert.ok(!bounds.isEmpty()&&bounds.max.y<2&&bounds.min.y>-.25,id);
  obj.traverse(m=>{if(m instanceof T.Mesh)assert.ok(m.geometry.getAttribute('color'),id);});
}
const {WorldArt}=await import('../src/game/worldArt.ts');
const {MountModel}=await import('../src/game/adventureWorld.ts');
const artWithCast=Object.assign(Object.create(WorldArt.prototype),{studio:workshop});
for(const id of ['dragon','beetle','griffin'] as const){
  const a=new MountModel(artWithCast,holder,id),b=new MountModel(artWithCast,holder,id);
  assert.equal(a.tail.name,'Mount_'+id+'_Tail');
  assert.equal(a.legs.length,id==='beetle'?6:4);
  assert.equal(a.wings.length,id==='beetle'?0:2);
  a.tick(1,6,true);
  assert.notEqual(a.tail.rotation.y,b.tail.rotation.y);
  assert.ok(a.legs.every(leg=>leg.rotation.x===-.6));
}
workshop.dispose();
console.log('Vertex-painted NPCs, raiders, pets and independently animated Blender mounts passed.');

const shoulders=new Set<string>();
for(const [actor,feature] of Object.entries({pip:'Tuft',mage:'Braid',ninja:'Knot',robot:'Receiver',dragon:'Tail',titan:'StoneCrest'})){
  const data=actor==='pip'?hero:await read(actor+'-rig');
  const studio=new StudioArt({hero:data,landmarks:new Map()});
  const model=studio.makeHero(new T.Group())!;
  const joint=(name:string)=>model.root.getObjectByName(name)!;
  assert.deepEqual(data.animations.map(a=>a.name).sort(),names);
  assert.ok(joint(feature) instanceof T.Bone);
  assert.ok(joint('Lip') instanceof T.Bone);
  const at=(name:string)=>joint(name).getWorldPosition(new T.Vector3());
  shoulders.add(at('ArmL').distanceTo(at('ArmR')).toFixed(4));
  const start=at('HandR');
  for(let i=0;i<15;i++)model.update({...motion,grounded:true,strike:0,speed:6},weapon);
  assert.ok(at('HandR').distanceTo(start)>.01);
  assert.ok(weapon.position.toArray().every(Number.isFinite));
  let weighted=false;
  model.root.traverse(o=>{
    if(!(o instanceof T.SkinnedMesh))return;
    const index=o.skeleton.bones.indexOf(joint('Lip') as T.Bone);
    const attr=o.geometry.getAttribute('skinIndex');
    for(let i=0;i<attr.count;i++)if(attr.getX(i)===index)weighted=true;
  });
  assert.ok(weighted,actor+' lip has bound geometry');
  model.dispose();studio.dispose();
}
assert.equal(shoulders.size,6);
console.log('Six unique bind poses, facial skin weights, feature bones and hand animation passed.');
