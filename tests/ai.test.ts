import assert from 'node:assert/strict';
import * as T from 'three';
import {clearWalk,findRoute,navMemory,nextWaypoint,type Walkable,type NavPoint} from '../src/game/navigation.ts';
import {BOSS_PROFILES,MOVE_LABEL,attackRadius,attackDuration,bossMove,shotWaves,zoneHit} from '../src/game/bossAI.ts';
import {SceneryColliders,markSolid} from '../src/game/collision.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight} from '../src/game/overworld.ts';
const root=new T.Group(),mat=new T.MeshStandardMaterial();
const wall=markSolid(new T.Mesh(new T.BoxGeometry(1,3,4),mat));wall.position.set(0,1.5,0);root.add(wall);
const solids=new SceneryColliders();solids.addScene(root);
const walk:Walkable=(_a,b)=>Math.abs(b.x)<10&&Math.abs(b.z)<10&&!solids.blocked(b.x,b.z,0);
const start={x:-3,z:0},goal={x:3,z:0};
assert.ok(!clearWalk(start,goal,walk));
const path=findRoute(start,goal,walk);assert.ok(path.length>=2,'detours around wall');
assert.ok(path.some(p=>Math.abs(p.z)>2.2),'goes around actual mesh bounds');assert.deepEqual(path.at(-1),goal);
let p=start;for(const q of path){assert.ok(clearWalk(p,q,walk));p=q;}
const memory=navMemory();p=start;
for(let i=0;i<240&&Math.hypot(p.x-goal.x,p.z-goal.z)>.23;i++){
 const q=nextWaypoint(memory,p,goal,i*.04,walk);assert.ok(q);
 const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),k=Math.min(1,.095/d);const n={x:p.x+dx*k,z:p.z+dz*k};
 assert.ok(clearWalk(p,n,walk),'navigation never enters obstacle');p=n;
}
assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<.3,'cached pursuit reaches player behind wall');
// Water gap must never be crossed; with a bridge, the planner detours onto it.
const gap:Walkable=(_a,b)=>Math.abs(b.x)>1||Math.abs(b.z-3)<.6;
const bridge=findRoute(start,goal,gap);assert.ok(bridge.some(q=>q.z>2.4));p=start;for(const q of bridge){assert.ok(clearWalk(p,q,gap));p=q;}assert.deepEqual(bridge.at(-1),goal);
const sea:Walkable=(_a,b)=>Math.abs(b.x)>1;
const unreachable=findRoute(start,goal,sea,{budget:300});assert.ok(unreachable.every(q=>q.x< -1),'no imaginary path across water');
const changed=navMemory();const before=nextWaypoint(changed,start,goal,0,walk);assert.ok(before);
const dynamic:Walkable=(a,b)=>walk(a,b)&&!(b.x>-2.9&&b.x<.2&&b.z>0&&b.z<5);
const next=nextWaypoint(changed,start,goal,.6,dynamic);
if(next)assert.ok(clearWalk(start,next,dynamic),'replanned path avoids newly placed obstruction');
const profiles=Object.values(BOSS_PROFILES);assert.equal(profiles.length,12);
assert.equal(new Set(profiles.map(b=>b.sequence[0])).size,12,'every world has its own signature attack');
for(const b of profiles)for(const rage of [false,true]){
 const moves=Array.from({length:6},(_,i)=>bossMove(b,i,rage,1));
 assert.ok(moves.every(m=>MOVE_LABEL[m]&&attackDuration(m)>0));
 for(const move of moves){const waves=shotWaves(move,0,rage);assert.ok(waves.every(w=>w.at<attackDuration(move)&&w.angles.length>0&&w.speed>0));}
 assert.equal(moves[0],rage?b.rage[0]:b.sequence[0]);
}
assert.ok(zoneHit('beam',0,4,0,0,1));assert.ok(!zoneHit('beam',1.1,4,0,0,1));
assert.ok(zoneHit('sweep',0,2,0,3,0));assert.ok(!zoneHit('sweep',0,-2,0,3,0));
assert.ok(zoneHit('frost',0,2.2,0,4,0));assert.ok(!zoneHit('frost',0,.6,0,4,0));assert.ok(!zoneHit('frost',0,2.2,0,4,1));
assert.ok(zoneHit('slam',1,1,0,attackRadius('slam',false),0));assert.ok(!zoneHit('slam',1,1,0,3,1.2));
assert.ok(shotWaves('spiral',0,false).length>shotWaves('fan',0,false).length);
assert.ok(shotWaves('volley',0,true).flatMap(w=>w.angles).length>shotWaves('volley',0,false).flatMap(w=>w.angles).length);
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,new T.Group());
let detours=0;
for(const region of map.regions){
 const x=region.plan.x,z=region.plan.z;
 const pass:Walkable=(a,b)=>Math.abs(overworldHeight(a.x,a.z)-overworldHeight(b.x,b.z))<.21&&!map.blocked(b.x,b.z,overworldHeight(b.x,b.z));
 let found=false;
 for(let dx=-14;dx<14&&!found;dx+=2)for(let dz=-13;dz<13&&!found;dz+=2){
  const s={x:x+dx,z:z+dz},t={x:x+dx+3,z:z+dz+2};
  if(!pass(s,s)||!pass(t,t)||clearWalk(s,t,pass))continue;
  const route=findRoute(s,t,pass,{budget:420});
  if(route.length<2||Math.hypot(route.at(-1)!.x-t.x,route.at(-1)!.z-t.z)>.65)continue;
  let prev:NavPoint=s;for(const q of route){assert.ok(clearWalk(prev,q,pass));prev=q;}found=true;detours++;
 }
 assert.ok(found,region.plan.theme+' has traversable navigation detour');
}
console.log('A* detour, cached pursuit, bridge vs water, dynamic obstacle replanning, '+detours+' actual biome-scene detours and 12 distinct boss signatures, wave counts, telegraph durations and damage geometry verified.');
