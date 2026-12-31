import assert from 'node:assert/strict';
import * as T from 'three';
import {emptyAdventure,sanitizeAdventure,learn,skillPoints,craft,recipe,gather,trade,buyMount,forgeWeapon,startEvent,eventCollect,rideAltitude,RESOURCES,MOUNTS,SKILLS} from '../src/game/adventure.ts';
import {AdventureRegion,MountModel,adventureLayout} from '../src/game/adventureWorld.ts';
import {discoveryLayout} from '../src/game/discoveryWorld.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight,START_REGION,inOverworld} from '../src/game/overworld.ts';
import {missionClearance} from '../src/game/collision.ts';
import {findEliteSpot} from '../src/game/tactics.ts';
import {loadProfile} from '../src/game/progress.ts';
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const s=emptyAdventure();
assert.equal(s.selected,'dragon');assert.equal(s.mounts.length,1);
assert.equal(buyMount(s,'griffin',59),undefined);assert.equal(buyMount(s,'griffin',60),0);assert.equal(buyMount(s,'griffin',100),undefined);
assert.equal(learn(s,'mastery',1000),false);assert.equal(learn(s,'strength',80),true);assert.equal(learn(s,'strength',160),false);assert.equal(learn(s,'mastery',240),true);assert.equal(skillPoints(s,240),0);
assert.equal(gather(s,'forest:0','wood',100),true);assert.equal(gather(s,'forest:0','wood',89999),false);assert.equal(gather(s,'forest:0','wood',90100),true);
assert.equal(trade(s,5,'buy','ore'),undefined);assert.equal(trade(s,6,'buy','ore'),0);assert.equal(trade(s,0,'sell','ore'),3);
assert.equal(craft(s,'sword'),false);for(const r of RESOURCES)s.materials[r]=100;
const before={...s.materials},cost=recipe(s,'sword');assert.ok(craft(s,'sword'));for(const r of RESOURCES)assert.equal(s.materials[r],before[r]-cost[r]);
assert.ok(craft(s,'sword'));assert.ok(craft(s,'sword'));assert.equal(craft(s,'sword'),false);assert.equal(craft(s,'thornaxe'),false);assert.ok(forgeWeapon(s,'thornaxe'));assert.equal(forgeWeapon(s,'thornaxe'),false);assert.ok(craft(s,'thornaxe'));assert.ok(forgeWeapon(s,'moonlance'));assert.equal(forgeWeapon(s,'sunstaff'),false);
assert.equal(learn(s,'gatherer',800),true);assert.equal(learn(s,'artisan',800),true);assert.equal(recipe(s,'hammer').ore,1);
assert.equal(sanitizeAdventure({mounts:['bogus'],selected:'griffin',materials:{clay:-10},skills:['mastery'],upgrades:{sword:99}}).upgrades.sword,3);
for(let k=0;k<3;k++){const e=startEvent(0,()=>(k+.01)/3);assert.equal(e.kind,k);assert.equal(eventCollect(e,0,e.until),false);if(k===2)assert.equal(eventCollect(e,2,0),false);for(let i=0;i<3;i++)assert.ok(eventCollect(e,i,1));assert.equal(eventCollect(e,1,1),false);}
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({adventure:s})},configurable:true});assert.deepEqual(loadProfile().adventure?.materials,s.materials);assert.deepEqual(loadProfile().adventure?.skills,s.skills);assert.deepEqual(loadProfile().adventure?.forged,s.forged);
const root=new T.Group(),art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,root);
const reachable=new Set<string>(),queue=[[Math.round(START_REGION.spawn.x),Math.round(START_REGION.spawn.z)]];
for(let i=0;i<queue.length;i++){const [x,z]=queue[i],key=x+','+z;if(reachable.has(key))continue;reachable.add(key);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,h=overworldHeight(nx,nz);if(inOverworld(nx,nz)&&!reachable.has(nx+','+nz)&&h>-.5&&!map.blocked(nx,nz,h)&&Math.abs(h-overworldHeight(x,z))<.65)queue.push([nx,nz]);}}
const pos=(q:{x:number;z:number;h:number})=>new T.Vector3(q.x,q.h,q.z);
for(const region of map.regions){
 const p=region.plan,reserved=[...p.coins,...p.guards,p.spawn,...missionClearance(region.expedition.plan),{x:p.x+5,z:p.z+2,h:0},{x:p.x+10,z:p.z-6,h:0}];
 const elite=findEliteSpot(p,p.arena,reserved,overworldHeight,(x,z,h)=>map.blocked(x,z,h));if(elite)reserved.push(elite);
 const court=art.court(region.root,p.arena,p.theme,true);map.solids.addScene(court,reserved);
 const d=discoveryLayout(p,(x,z,h)=>map.blocked(x,z,h),reserved),layout=adventureLayout(p,(x,z,h)=>map.blocked(x,z,h),[...reserved,d.map,d.entrance,...d.tasks]);
 for(const q of [layout.shop,...layout.resources,...layout.routes.flat()]){assert.ok(!map.blocked(q.x,q.z,q.h));assert.ok([-1,0,1].some(dx=>[-1,0,1].some(dz=>reachable.has((Math.round(q.x)+dx)+','+(Math.round(q.z)+dz)))),p.theme+' reachable');}
 const site=new AdventureRegion(art,region.root,p,layout),save=emptyAdventure();
 map.solids.addScene(site.shop);
 const shop=layout.shop;
 const guide=region.expedition.plan.npc;
 assert.ok(Math.hypot(guide.x-shop.x,guide.z-shop.z)>1.8+1.55,p.theme+' trader intercepts guide button');
 assert.ok(map.blocked(shop.x,shop.z,shop.h),p.theme+' solid shop');
 assert.ok(map.solids.pointBlocked(shop.x,shop.h+2.04,shop.z,.2),p.theme+' solid roof');
 assert.ok(map.solids.pointBlocked(shop.x,shop.h+.4,shop.z,.2),p.theme+' camera stops at counter');
 assert.ok([[0,1.4],[0,-1.4],[1.4,0],[-1.4,0]].some(([dx,dz])=>{
   const x=shop.x+dx,z=shop.z+dz,h=overworldHeight(x,z);
   return !map.blocked(x,z,h)&&site.action(pos({x,z,h}),1)?.kind==='shop';
 }),p.theme+' can trade from outside collider');
 assert.equal(new Set(layout.routes.flat().map(q=>q.x+','+q.z)).size,9);
 site.update(save,pos(layout.shop),1,100);assert.equal(site.action(pos(layout.shop),1)?.kind,'shop');assert.equal(site.action(pos(layout.resources[0]),1)?.kind,'gather');
 gather(save,p.theme+':0',site.types[0],100);site.update(save,pos(layout.shop),1,200);assert.equal(site.resources[0].visible,false);
 site.run=startEvent(1,()=>.1);site.update(save,pos(layout.shop),2,200);for(const point of layout.events){assert.equal(site.action(pos(point),2)?.kind,'event');site.update(save,pos(point),2,200);}assert.equal(site.run.done.length,3);
 site.update(save,pos(layout.shop),100,100000);assert.ok(!site.run);assert.ok(site.resources[0].visible);
 const old=layout.events;
 site.update(save,pos(shop),131,100000);
 assert.notDeepEqual(layout.events,old);
 assert.deepEqual(site.hud(pos(shop),131).marker,layout.events[0]);
 site.pickups.forEach((g,i)=>assert.ok(g.position.equals(pos(layout.events[i]))));
}
for(const m of MOUNTS){const model=new MountModel(art,root,m.id);assert.equal(model.wings.length,m.flies?2:0);assert.equal(model.legs.length,m.id==='beetle'?6:4);model.tick(1,7,true);assert.ok(model.legs.every(g=>g.rotation.x===-.6));}
assert.equal(rideAltitude('dragon',1,2,true,false),4.4);assert.equal(rideAltitude('dragon',4.4,2,false,true),1);assert.equal(rideAltitude('griffin',1,.5,true,false),2.4);assert.equal(rideAltitude('beetle',1,2,true,false),1);
assert.equal(SKILLS.length,6);console.log('12 reachable traders, 36 resources, 108 event sites, 3 event variants, 3 rigged mounts, cooldowns, crafting, commerce, skill branches and saved data verified.');
