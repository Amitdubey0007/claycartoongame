import assert from 'node:assert/strict';
import * as T from 'three';
import {REGION_PLANS,REGION_LAYOUT,REGION_SIZE,WORLD_MIN_X,WORLD_MIN_Z,WORLD_WIDTH,WORLD_DEPTH,overworldHeight,regionAt,regionGeometry,inOverworld,OverworldMap,START_REGION,SWIM_SITE,CLIMB_SITE,traversalAt} from '../src/game/overworld.ts';
import {caveBlocked,expeditionPlan,onSurface} from '../src/game/exploration.ts';
import {createWorldSpecs} from '../src/game/constants.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {defaultProfile,loadProfile} from '../src/game/progress.ts';
assert.equal(REGION_PLANS.length,12);assert.equal(new Set(REGION_PLANS.map(r=>r.theme)).size,12);
assert.equal(WORLD_WIDTH,144);assert.equal(WORLD_DEPTH,108);
const geometries=REGION_PLANS.map(regionGeometry);
for(const [i,r] of REGION_PLANS.entries()){
 const geo=geometries[i],pos=geo.attributes.position,normal=geo.attributes.normal,color=geo.attributes.color,n=REGION_SIZE+1;
 assert.equal(pos.count,n*n);
 for(let j=0;j<pos.count;j++){assert.ok(Math.abs(pos.getY(j)-overworldHeight(pos.getX(j),pos.getZ(j)))<1e-5);assert.ok(normal.getY(j)>0);}
 // Shared vertices at both horizontal and vertical seams have exactly the same position, normals and color.
 for(const [di,axis] of [[1,'x'],[4,'z']] as const){
  if(axis==='x'?r.col===3:r.row===2)continue;
  const neighbor=geometries[i+di];
  for(let j=0;j<n;j++){const a=axis==='x'?j*n+n-1:(n-1)*n+j,b=axis==='x'?j*n:j;
   for(const attr of ['position','normal','color']){
    const p=geo.attributes[attr],q=neighbor.attributes[attr];
    assert.ok(Math.abs(p.getX(a)-q.getX(b))<1e-5&&Math.abs(p.getY(a)-q.getY(b))<1e-5&&Math.abs(p.getZ(a)-q.getZ(b))<1e-5,'terrain seam '+r.theme+' '+attr);
   }
  }
 }
 const r0=regionAt(r.x,r.z);assert.equal(r0.theme,r.theme);
 assert.ok(inOverworld(r.spawn.x,r.spawn.z));assert.equal(overworldHeight(r.spawn.x,r.spawn.z),0);
}
assert.equal(overworldHeight(WORLD_MIN_X-1,0),-5);
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true);
const root=new T.Group(),map=new OverworldMap(art,root);
assert.equal(map.regions.length,12);
assert.equal(traversalAt(SWIM_SITE.x,SWIM_SITE.z),'swim');assert.ok(overworldHeight(SWIM_SITE.x,SWIM_SITE.z)<SWIM_SITE.water-.4);
assert.equal(traversalAt(CLIMB_SITE.x,CLIMB_SITE.z),'climb');assert.ok(overworldHeight(CLIMB_SITE.x,CLIMB_SITE.z)>1.6);
assert.equal(traversalAt(SWIM_SITE.x+5,SWIM_SITE.z),undefined);
assert.equal(traversalAt(CLIMB_SITE.x+5,CLIMB_SITE.z),undefined);
assert.ok(!map.blocked(SWIM_SITE.x,SWIM_SITE.z,SWIM_SITE.water-.19));
assert.ok(!map.blocked(CLIMB_SITE.x,CLIMB_SITE.z,overworldHeight(CLIMB_SITE.x,CLIMB_SITE.z)));
assert.ok(root.getObjectByName('Swimmable tidal pool'));

assert.equal(root.children.filter(o=>o.name.startsWith('terrain-')).length,12);
let totalCoins=0;
for(const r of map.regions){
 totalCoins+=r.plan.coins.length;
 assert.ok(r.plan.coins.every(q=>inOverworld(q.x,q.z)&&Math.abs(q.h-overworldHeight(q.x,q.z))<1e-6));
 const p=r.expedition.plan;const pos=(u:number,v:number,y=0)=>new T.Vector3(p.cave.x+Math.cos(p.angle)*u+Math.sin(p.angle)*v,p.cave.h+y,p.cave.z-Math.sin(p.angle)*u+Math.cos(p.angle)*v);
 // Every point in the enclosed cave is inaccessible from all sides at all jump heights.
 for(const y of [-2,0,1,2,3.7,5,10,50])for(let u=-1.5;u<=1.5;u+=.5)for(let v=-2;v<=1.5;v+=.5){const q=pos(u,v,y);assert.ok(r.expedition.blocked(q.x,q.z,q.y),'sealed cave jump/side bypass');}
 const approach=pos(0,-3.5);
 for(const q of [p.cave,p.gate,p.chest,...p.targets,...p.props]){
  assert.equal(overworldHeight(q.x,q.z),0,r.plan.theme+' buried quest item');
 }
 for(const q of r.plan.coins)assert.ok(!map.blocked(q.x,q.z,q.h),r.plan.theme+' inaccessible coin');
 assert.ok(!map.blocked(approach.x,approach.z,approach.y),r.plan.theme+' blocked approach');
 assert.ok(!r.expedition.blocked(approach.x,approach.z,approach.y),'gate reachable');
 const npc=new T.Vector3(p.npc.x,p.npc.h,p.npc.z);
 r.expedition.act(npc);
 assert.match(r.expedition.act(approach).message,/Cracked/);
 assert.match(r.expedition.act(approach).message,/opened/);
 for(let v=-3.5;v<=1.5;v+=.25){const q=pos(0,v);assert.ok(!r.expedition.blocked(q.x,q.z,q.y),'unsealed front path blocked');}
 for(const q of p.kind==='echo'?p.key.map(i=>p.targets[i]):p.targets){assert.ok(!r.expedition.blocked(q.x,q.z,q.h),'target blocked after open');assert.match(r.expedition.act(new T.Vector3(q.x,q.h,q.z)).message,/objective/);}
 assert.equal(r.expedition.act(npc).reward,p.reward);assert.equal(r.expedition.act(npc).reward,undefined);
 r.expedition.reset(false);
}
// Verify all 96 generated campaign caves and the four original starts use the same sealed footprint.
const starts=[{x:0,z:0,h:0,r:12.35,rz:12.05},{x:0,z:9,h:0,r:9.04,rz:5.2},{x:0,z:9,h:0,r:4.1,rz:4.1},{x:0,z:9,h:0,r:5.5,rz:4.15}];
const allPlans=[...starts.map((s,i)=>expeditionPlan(i+1,i===2?'desert':i===3?'ice':'forest',s)),...createWorldSpecs().map((s,i)=>{const [x,z,r,h]=s.path[0];return expeditionPlan(i+5,s.theme,{x,z,r,h,rz:s.design?.floors[0]?.depth??r,shape:s.design?.floors[0]?.shape});})];
assert.equal(allPlans.length,100);
for(const p of allPlans){
 assert.ok(caveBlocked(p,true,p.cave.x,p.cave.z),'campaign cave not sealed');
 const ax=p.cave.x-Math.sin(p.angle)*3.5,az=p.cave.z-Math.cos(p.angle)*3.5;
 assert.ok(!caveBlocked(p,true,ax,az)&&p.floors.some(f=>onSurface(f,ax,az,.08)),'campaign gate unreachable');
 assert.ok(Math.hypot(ax-p.gate.x,az-p.gate.z)<1.55);
 for(const q of p.targets)assert.ok(caveBlocked(p,true,q.x,q.z)&&!caveBlocked(p,false,q.x,q.z),'campaign target seal');
}
// BFS across the actual map with all caves closed: all regions reachable on foot without teleporting.
const start=[Math.round(START_REGION.spawn.x),Math.round(START_REGION.spawn.z)];
const queue=[start],seen=new Set([start.join(',')]);
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i];
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const xx=x+dx,zz=z+dz,key=xx+','+zz;if(seen.has(key)||map.blocked(xx,zz,overworldHeight(xx,zz))||Math.abs(overworldHeight(x,z)-overworldHeight(xx,zz))>.62)continue;
  seen.add(key);queue.push([xx,zz]);
 }
}
for(const r of REGION_PLANS)assert.ok(seen.has(Math.round(r.spawn.x)+','+Math.round(r.spawn.z)),r.theme+' isolated');
for(const r of map.regions){
 const {gate,angle}=r.expedition.plan;
 const x=Math.round(gate.x-Math.sin(angle)*1.1),z=Math.round(gate.z-Math.cos(angle)*1.1);
 assert.ok(seen.has(x+','+z),r.plan.theme+' isolated cave');
}
assert.ok(map.blocked(WORLD_MIN_X-1,0,2));
map.updateVisibility(START_REGION.x,START_REGION.z);assert.ok(map.regions.some(r=>!r.root.visible));assert.equal(root.children.filter(r=>r.name.startsWith('terrain-')&&r.visible).length,12);
assert.deepEqual(defaultProfile().openWorld.visited,[]);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({coins:23,secretMissions:[8],openWorld:{region:'ice',visited:['forest','ice','forest','fake'],quests:['ice'],bosses:['forest'],coins:['forest:0','forest:0','invalid']}})},configurable:true});
const saved=loadProfile();assert.equal(saved.openWorld.region,'ice');assert.deepEqual(saved.openWorld.visited,['forest','ice']);assert.deepEqual(saved.openWorld.coins,['forest:0']);assert.deepEqual(saved.secretMissions,[8]);assert.equal(saved.coins,23);
console.log('12 shared terrain patches, '+seen.size+' connected ground cells, '+totalCoins+' coins, all 100 campaign cave seals, 12 regional cave quests, all-angle high-jump block and saved open-world progression verified.');
