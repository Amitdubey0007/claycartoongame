import assert from 'node:assert/strict';
import * as T from 'three';
import {squadAssignments,detectHero,emptyCombo,comboBonus,confirmCombo,comboActive,nextBossPhase,findEliteSpot,type SquadMember} from '../src/game/tactics.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight} from '../src/game/overworld.ts';
import {missionClearance} from '../src/game/collision.ts';
const squad:SquadMember[]=[{id:0,role:'scout',distance:1,alerted:true,visible:true,ready:true,winding:false},{id:1,role:'shield',distance:.8,alerted:true,visible:true,ready:true,winding:false},{id:2,role:'caster',distance:4,alerted:true,visible:true,ready:true,winding:false},{id:3,role:'elite',distance:2,alerted:true,visible:true,ready:true,winding:false}];
let assignments=squadAssignments(squad);assert.equal([...assignments.values()].filter(x=>x.attack).length,2);assert.ok(assignments.get(1)?.attack&&assignments.get(2)?.attack);
assignments=squadAssignments(squad.map(x=>({...x,winding:x.id===0})));assert.ok(assignments.get(0)?.attack);assert.ok(!assignments.get(1)?.attack);
assert.ok(!detectHero(3,true,-1,true,false),'sneaking behind guard');assert.ok(!detectHero(3,false,1,true,false),'cover hides player');assert.ok(detectHero(3,true,1,true,false),'front view detects');assert.ok(detectHero(3,false,-1,true,true),'sprinting/attack noise alerts');
let c=emptyCombo();assert.equal(comboBonus(c,1,1),0);c=confirmCombo(c,1,0);c=confirmCombo(c,1.5,0);assert.equal(comboBonus(c,2,1),2);c=confirmCombo(c,2,1);assert.equal(c.count,3);assert.equal(c.lights,0);assert.ok(!comboActive(c,4.2));assert.equal(comboBonus(c,4.3,1),0);
assert.equal(nextBossPhase(7,10,1),2);assert.equal(nextBossPhase(3,10,1),2);assert.equal(nextBossPhase(3,10,2),3);assert.equal(nextBossPhase(0,10,3),3);
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,new T.Group());
for(const {plan:p,expedition} of map.regions){
 const reserved=[...p.coins,...p.guards,p.spawn,...missionClearance(expedition.plan),{x:p.x+5,z:p.z+2,h:0},{x:p.x+10,z:p.z-6,h:0}];
 const spot=findEliteSpot(p,p.arena,reserved,overworldHeight,(x,z,h)=>map.blocked(x,z,h));assert.ok(spot,p.theme+' sentinel placement');
 assert.ok(!map.blocked(spot.x,spot.z,spot.h));assert.ok(reserved.every(q=>Math.hypot(spot.x-q.x,spot.z-q.z)>=1.8));
}
console.log('Squad attack slots, stealth sight/noise, confirmed combos/expiry, three boss phases and 12 safe regional sentinel placements verified.');
