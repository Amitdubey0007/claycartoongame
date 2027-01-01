import assert from 'node:assert/strict';
import * as T from 'three';
import {markSolid,SceneryColliders,sweptBlocked} from '../src/game/collision.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight} from '../src/game/overworld.ts';
const root=new T.Group(),material=new T.MeshStandardMaterial();
function box(x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D=root){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;
}
markSolid(box(0,1.5,0,2,3,2)); // house
markSolid(box(4,.25,0,.8,.5,.8)); // boulder
markSolid(box(7,2.4,0,2,.6,2)); // overhead ledge
markSolid(box(10,1,0,.15,2,.15)); // narrow trunk
markSolid(box(12,.03,0,1,.06,1)); // grass/path detail
const group=markSolid(new T.Group());root.add(group);group.position.set(15,0,0);group.rotation.y=Math.PI/4;box(0,1,0,2,2,1,group);
const obstructed=markSolid(box(20,1,0,2,2,2));
const solids=new SceneryColliders();solids.addScene(root,[{x:20,z:0,h:0}]);
assert.equal(obstructed.parent,null,'object overlapping required pickup is omitted');
assert.equal(solids.count,5);
assert.ok(solids.blocked(0,0,0));assert.ok(solids.blocked(1.15,0,0),'capsule radius');assert.ok(!solids.blocked(1.5,0,0));
assert.ok(solids.blocked(0,0,2));assert.ok(!solids.blocked(0,0,3.1),'jump above roof');
assert.ok(solids.blocked(4,0,0));assert.ok(!solids.blocked(4,0,.65),'jump over low rock');
assert.equal(solids.support(4,0,.8),.5);assert.equal(solids.support(4,0,0),-Infinity);
assert.ok(!solids.blocked(7,0,0),'walk below elevated ledge');assert.ok(solids.ceiling(7,0,.6,1.4)<1.4,'head collision');
assert.ok(sweptBlocked(9,0,11,0,0,(x,z,y)=>solids.blocked(x,z,y)),'no tunneling with dodge');
assert.ok(!solids.blocked(12,0,0));assert.ok(solids.blocked(15,0,0),'transformed footprint');
assert.ok(!solids.blocked(20,0,0));
assert.equal(solids.support(1.001,0,3),-Infinity,'capsule margin is not a ledge');
assert.equal(solids.support(.999,0,3),3);
assert.equal(solids.support(15.8,.8,3),-Infinity,'empty corner of rotated bounds');
assert.equal(solids.support(15,0,3),2);
const edge=new T.Vector3(1.01,2.5,0);
assert.ok(!solids.blocked(1.05,0,edge.y,edge),'can finish walking off the edge');
assert.ok(solids.blocked(.98,0,edge.y,edge),'cannot slide back inside the wall');
const dome=markSolid(new T.Mesh(new T.SphereGeometry(1,32,24),material));
dome.position.set(-4,1,0);
solids.addScene(dome);
assert.equal(solids.support(-3.2,.8,3),-Infinity,'outside curved silhouette');
assert.ok(Math.abs(solids.support(-3.4,0,3)-1.8)<.01,'rounded surface height');
assert.equal(solids.support(-4,0,.5),-Infinity,'no snap from below');
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,new T.Group());
assert.ok(map.solids.count>200,'real scenery produces colliders');
for(const r of map.regions){
 const p=r.plan,site=r.expedition;
 let blocked=0;
 for(let dx=-16;dx<=16;dx+=.5)for(let dz=-16;dz<=16;dz+=.5){
  const x=p.x+dx,z=p.z+dz;if(map.solids.blocked(x,z,overworldHeight(x,z)))blocked++;
 }
 assert.ok(blocked>5,p.theme+' has solid scenery');
 assert.ok(!map.blocked(p.spawn.x,p.spawn.z,p.spawn.h),p.theme+' spawn obstructed');
 for(const q of p.coins)assert.ok(!map.solids.blocked(q.x,q.z,q.h),p.theme+' coin obstructed');
 const npc=site.plan.npc;assert.ok(site.objectBlocked(npc.x,npc.z,npc.h));
 const prop=site.plan.props[0];assert.ok(site.objectBlocked(prop.x,prop.z,prop.h),'intact destructible solid');
 const angle=site.plan.angle-.2;
 const crateTop=(d:number)=>site.objectSupport(prop.x+d*Math.cos(angle),prop.z-d*Math.sin(angle),prop.h+2);
 assert.ok(crateTop(0)>prop.h+.7);
 assert.equal(crateTop(.46),-Infinity,'no support past a rotated crate');
 site.act(new T.Vector3(prop.x,prop.h,prop.z));site.act(new T.Vector3(prop.x,prop.h,prop.z));
 assert.equal(crateTop(0),-Infinity);
 assert.ok(!site.objectBlocked(prop.x,prop.z,prop.h),'destroyed object no longer solid');
}
console.log('Solid houses, low rocks, narrow trunks, head clearance, landing surface, swept dodge, 12 biome collisions, NPC and destructible states, and unobstructed starts/coins verified; '+map.solids.count+' scenery bounds.');
