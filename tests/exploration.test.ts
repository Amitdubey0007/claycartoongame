import assert from 'node:assert/strict';
import * as T from 'three';
import {coinLayout,expeditionPlan,onSurface,claimQuest,questClaimed,type Surface} from '../src/game/exploration.ts';
import {createWorldSpecs} from '../src/game/constants.ts';
import {WorldArt,type Biome} from '../src/game/worldArt.ts';
import {ExpeditionWorld} from '../src/game/expeditionWorld.ts';
import {defaultProfile,loadProfile} from '../src/game/progress.ts';
const specs=createWorldSpecs(),startSignatures=new Set<string>(),patterns=new Set<number>(),questTypes=new Set<string>();
let totalCoins=0;
for(const [i,spec] of specs.entries()){
 const level=i+5;
 const surfaces:Surface[]=spec.path.map(([x,z,r,h],j)=>({x,z,r,h,rz:spec.design?.floors[j]?.depth??r,shape:spec.design?.floors[j]?.shape}));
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
 const plan=expeditionPlan(level,spec.theme,start);questTypes.add(plan.kind);
 const all=[start,...plan.floors];
 // Walk in small steps along the center of the side path without falling into gaps.
 for(let j=0;j<all.length-1;j++){
  for(let t=0;t<=1;t+=.025){
   const x=all[j].x+(all[j+1].x-all[j].x)*t,z=all[j].z+(all[j+1].z-all[j].z)*t;
   assert.ok(all.some(f=>onSurface(f,x,z,.12)),level+' disconnected side route');
  }
 }
 for(const p of [plan.npc,plan.cave,plan.gate,...plan.targets,...plan.props])assert.ok(plan.floors.some(f=>onSurface(f,p.x,p.z,.25)),level+' quest object out of bounds');
}
assert.ok(startSignatures.size>=75,'start patterns not varied');assert.ok(patterns.size>=4);assert.equal(questTypes.size,3);
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),false);
const themes:Biome[]=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
for(let i=0;i<themes.length;i++){
 const parent=new T.Group(),site=new ExpeditionWorld(art,parent,i+5,themes[i],{x:0,z:12,h:0,r:4,rz:4});
 const p=site.plan,pos=(point:{x:number;z:number;h:number})=>new T.Vector3(point.x,point.h,point.z);
 assert.ok(site.root.children.length>10);
 assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
 assert.match(site.act(pos(p.targets[0])).message,/guide first/);
 assert.match(site.act(pos(p.npc)).message,/Find|Relight|Smash/);
 assert.match(site.act(pos(p.targets[0])).message,/entrance first/);
 assert.match(site.act(pos(p.gate)).message,/Cracked/);
 assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
 assert.match(site.strike(pos(p.gate),1.1,2)!.message,/entrance opened/);
 assert.ok(!site.blocked(p.gate.x,p.gate.z,p.gate.h));
 for(const t of p.targets)assert.match(site.act(pos(t)).message,/objective/);
 assert.equal(site.act(pos(p.npc)).reward,p.reward);
 assert.equal(site.act(pos(p.npc)).reward,undefined,'no duplicate reward');
 site.reset(true);assert.equal(site.act(pos(p.npc)).reward,undefined,'saved completion prevents farming');
 site.reset(false);assert.ok(site.blocked(p.gate.x,p.gate.z,p.gate.h));
}
assert.deepEqual(claimQuest(claimQuest([],6),6),[6]);assert.ok(questClaimed([6],6));
assert.deepEqual(defaultProfile().secretMissions,[]);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({coins:19,secretMissions:[5,5,'6',0,101,7]})},configurable:true});
assert.deepEqual(loadProfile().secretMissions,[5,7]);assert.equal(loadProfile().coins,19);
art.environment.dispose();
console.log(totalCoins+' generated coins grounded; '+startSignatures.size+' distinct start signatures; 96 side routes; twelve biome scenes, all three quest types, gate collision, destruction and one-time rewards verified.');
