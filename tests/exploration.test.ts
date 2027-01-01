import assert from 'node:assert/strict';
import * as T from 'three';
import {claimCache,sanitizeCaches} from '../src/game/caveTreasure.ts';
import {cavePoint,caveLocal,coinLayout,expeditionPlan,onSurface,claimQuest,questClaimed,type Surface} from '../src/game/exploration.ts';
import {createWorldSpecs} from '../src/game/constants.ts';
import {WorldArt,type Biome} from '../src/game/worldArt.ts';
import {ExpeditionWorld} from '../src/game/expeditionWorld.ts';
import {defaultProfile,loadProfile} from '../src/game/progress.ts';
const specs=createWorldSpecs(),startSignatures=new Set<string>(),patterns=new Set<number>(),questTypes=new Set<string>();
let totalCoins=0;
const forks=new Set<string>();
for(const [i,spec] of specs.entries()){
 const level=i+5;
 const surfaces:Surface[]=spec.path.map(([x,z,r,h],j)=>({x,z,r,h,rz:spec.design?.floors[j]?.depth??r,shape:spec.design?.floors[j]?.shape,effect:spec.design?.floors[j]?.effect}));
 const coins=coinLayout(level,spec);
 assert.deepEqual(coins,coinLayout(level,spec),'stable placement per level');
 assert.ok(coins.length>0,level+' no coins');
 totalCoins+=coins.length;
 for(const c of coins){
  assert.ok(surfaces.some(f=>Math.abs(f.h-c.h)<.01&&onSurface(f,c.x,c.z,.53)),level+' coin outside walkable surface');
  assert.ok(!spec.design?.walls?.some(([x,z,y,w,d,h])=>c.h>=y-.15&&c.h<y+h&&Math.abs(c.x-x)<w/2+.55&&Math.abs(c.z-z)<d/2+.55),level+' wall coin');
 }
 const start=surfaces[0],first=coins.filter(c=>onSurface(start,c.x,c.z,.53)&&Math.abs(c.h-start.h)<.01);
 patterns.add(first.length);
 startSignatures.add(first.map(c=>[Math.round((c.x-start.x)*4),Math.round((c.z-start.z)*4)]).sort().join('|'));
 if(spec.design?.objective==='coins')assert.ok(first.length>0,'start coin required');
 const plan=expeditionPlan(level,spec.theme,start,surfaces);questTypes.add(plan.kind);
 assert.deepEqual(expeditionPlan(level,spec.theme,start,surfaces),plan,'retry keeps the same cave');
 forks.add(plan.clue.split('.')[0]);
 const fork=plan.floors[0];
 const anchor=surfaces.find(f=>{
   const {u,v}=caveLocal(plan,f.x,f.z),entry=caveLocal(plan,fork.x,fork.z);
   return f.h===fork.h&&Math.abs(u-entry.u)<.01&&Math.abs(v-entry.v+f.r/Math.abs(Math.sin(plan.angle))+.9)<.01;
 });
 assert.ok(anchor&&!anchor.effect,level+' stable anchor');
 const all=[anchor,...plan.floors.slice(0,4)];
 // Walk in small steps along the center of the side path without falling into gaps.
 for(let j=0;j<all.length-1;j++){
  for(let t=0;t<=1;t+=.025){
   const x=all[j].x+(all[j+1].x-all[j].x)*t,z=all[j].z+(all[j+1].z-all[j].z)*t;
   assert.ok(all.some(f=>onSurface(f,x,z,.12)),level+' disconnected side route');
  }
 }
 for(const f of plan.floors)for(const q of surfaces){
  if(q.h!==f.h||q.effect)assert.ok(!onSurface(f,q.x,q.z,0),level+' branch covers another terrace');
 }
 for(const p of [plan.npc,plan.cave,plan.gate,plan.chest,...plan.targets,...plan.props])assert.ok(plan.floors.some(f=>onSurface(f,p.x,p.z,.25)),level+' quest object out of bounds');
}
assert.ok(forks.size>=8,'varied fork clues');
assert.ok(startSignatures.size>=75,'start patterns not varied');assert.ok(patterns.size>=4);assert.equal(questTypes.size,6);
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),false);
const themes:Biome[]=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
for(let i=0;i<themes.length;i++){
 const parent=new T.Group(),site=new ExpeditionWorld(art,parent,i+5,themes[i],{x:0,z:12,h:0,r:4,rz:4});
 const p=site.plan,pos=(point:{x:number;z:number;h:number})=>new T.Vector3(point.x,point.h,point.z);
 assert.ok(site.root.children.length>10);
 assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
 assert.match(site.act(pos(p.targets[0])).message,/guide first/);
 assert.match(site.act(pos(p.npc)).message,/Find|Relight|Smash|Play|Catch|Light/);
 assert.match(site.act(pos(p.targets[0])).message,/entrance first/);
 const track=site.destination(pos(p.npc));
 assert.ok(track?.searching&&track.point.x===p.npc.x);
 assert.match(site.act(pos(p.chest)).message,/Locked/);
 site.update(1,pos(cavePoint(p.cave,p.angle,0,-3.62)));
 assert.equal(site.destination(pos(p.npc))?.label,'Cracked gate');
 assert.match(site.act(pos(p.gate)).message,/Cracked/);
 assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
 assert.match(site.strike(pos(p.gate),1.1,2)!.message,/entrance opened/);
 assert.ok(!site.blocked(p.gate.x,p.gate.z,p.gate.h));
 assert.match(site.act(pos(p.chest)).message,/Locked/);
 for(const u of [-3.46,0,3.46])for(const v of [-1.7,0,3.73]){
  const pt=cavePoint(p.cave,p.angle,u,v);
  assert.ok(!site.blocked(pt.x,pt.z,pt.h));
  site.update(2,pos(pt).setY(pt.h+4),p.angle+Math.PI/2);
  assert.ok(site.cutaway&&!site.shell.roof.visible);
 }
 const wall=cavePoint(p.cave,p.angle,4.25,2);
 assert.ok(site.blocked(wall.x,wall.z,20));
 assert.ok(!site.cameraBlocked(wall.x,1,wall.z));
 assert.ok(site.cameraBlocked(wall.x,1,wall.z,.2,true),'cutaway does not remove combat cover');
 if(p.kind==='echo'){
  site.act(pos(p.targets[p.key[0]]));
  assert.match(site.act(pos(p.targets[p.key[2]])).message,/Wrong note/);
  assert.match(site.status(pos(p.cave)).text,/0\/3/);
 }
 if(p.kind==='rush'){
  site.act(pos(p.targets[0]));
  site.update(14.01,pos(p.cave));
  assert.match(site.status(pos(p.cave)).text,/0\/3/);
 }
 for(const t of p.kind==='echo'?p.key.map(i=>p.targets[i]):p.targets)assert.match(site.act(pos(t)).message,/objective/);
 assert.equal(site.status(pos(p.cave)).room?.label,'Treasure chest');
 assert.equal(site.destination(pos(p.cave))?.label,'Treasure chest');
 assert.ok(site.act(pos(p.chest)).cache);
 assert.ok(!site.act(pos(p.chest)).cache);
 const exit=site.status(pos(p.cave),p.angle).room!;
 assert.equal(exit.label,'Exit');
 assert.ok(exit.opened&&Math.abs(exit.distance-2.75)<.001);
 assert.ok(Math.cos(exit.angle)>.999,'camera faces the exit');
 const door=site.status(pos(p.gate),p.angle+Math.PI).room!;
 assert.ok(door.distance>2&&Math.cos(door.angle)<-.999,'keep going through the gate');
 site.update(17,pos(p.npc));
 assert.equal(site.status(pos(p.npc)).room,undefined);
 site.reset(false,true);
 assert.equal(site.destination(pos(p.cave))?.label,'Return to guide');
 assert.equal(site.act(pos(p.npc)).reward,p.reward);
 assert.equal(site.act(pos(p.npc)).reward,undefined,'no duplicate reward');
 site.reset(true);assert.equal(site.act(pos(p.npc)).reward,undefined,'saved completion prevents farming');
 assert.match(site.act(pos(p.chest)).message,/Locked/);
 site.strike(pos(p.gate),1.2,2);
 assert.ok(site.act(pos(p.chest)).cache,'older cleared quests may still loot the new chest');
 site.reset(true,true);assert.equal(site.destination(pos(p.npc)),undefined);
 site.reset(false);assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
}
assert.deepEqual(claimQuest(claimQuest([],6),6),[6]);assert.ok(questClaimed([6],6));
assert.deepEqual(defaultProfile().secretMissions,[]);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({coins:19,secretMissions:[5,5,'6',0,101,7]})},configurable:true});
assert.deepEqual(loadProfile().secretMissions,[5,7]);assert.equal(loadProfile().coins,19);
const profile=defaultProfile();
assert.match(claimCache(profile,'forest')!,/Acorn/);
assert.equal(claimCache(profile,'forest'),undefined);
assert.match(claimCache(profile,'forest',1)!,/coins/);
assert.equal(profile.coins,16);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify(profile)},configurable:true});
const saved=loadProfile();
assert.deepEqual(saved.caveCaches,profile.caveCaches);
assert.equal(claimCache(saved,'forest'),undefined);
assert.equal(saved.coins,16);
assert.equal(profile.adventure?.materials.wood,6);assert.equal(profile.adventure?.potions,2);
assert.deepEqual(sanitizeCaches([...profile.caveCaches,'region:forest','level:1','level:0','level:101','region:fake','region:__proto__',33]),['region:forest','level:1']);
art.environment.dispose();
console.log(totalCoins+' generated coins grounded; '+startSignatures.size+' distinct start signatures; 96 side routes; twelve biome scenes, all six quest types, gate collision, destruction and one-time rewards verified.');
