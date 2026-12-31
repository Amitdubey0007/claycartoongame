import assert from 'node:assert/strict';
import * as T from 'three';
import {DISCOVERY,ABILITIES,emptyDiscovery,markDiscovery,abilityUnlocked,sanitizeDiscovery,freshPuzzle,puzzleAction,puzzleTick,type Challenge} from '../src/game/discovery.ts';
import {discoveryLayout,RegionDiscovery,VaultRoom} from '../src/game/discoveryWorld.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight,SWIM_SITE,START_REGION} from '../src/game/overworld.ts';
import {missionClearance} from '../src/game/collision.ts';
import {findEliteSpot} from '../src/game/tactics.ts';
import {loadProfile} from '../src/game/progress.ts';
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const root=new T.Group(),art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,root);
const save=emptyDiscovery(),pos=(p:{x:number;z:number;h:number})=>new T.Vector3(p.x,p.h,p.z);
assert.equal(Object.keys(DISCOVERY).length,12);assert.equal(new Set(Object.values(DISCOVERY).map(s=>s.title)).size,12);assert.equal(new Set(Object.values(DISCOVERY).map(s=>s.vault)).size,12);
assert.equal(new Set(Object.values(DISCOVERY).map(s=>s.mode)).size,6);
function solve(s:ReturnType<typeof freshPuzzle>,mode:Challenge,key:number[],act:(index:number)=>void,hold:(index:number)=>void){
 if(mode==='dial'){for(let i=0;i<3;i++)for(let n=0;n<key[i];n++)act(i);}
 else if(mode==='hold'){for(let i=0;i<3;i++)hold(i);}
 else for(const i of mode==='sequence'?key:[2,0,1])act(i);
 assert.ok(s.solved,mode+' solved');
}
const reachable=new Set<string>(),queue=[[Math.round(START_REGION.spawn.x),Math.round(START_REGION.spawn.z)]];
for(let i=0;i<queue.length;i++){
 const [x,z]=queue[i],key=x+','+z;if(reachable.has(key))continue;reachable.add(key);
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,nz=z+dz,h=overworldHeight(nx,nz);
  if(!reachable.has(nx+','+nz)&&h>-1&&!map.blocked(nx,nz,h)&&Math.abs(h-overworldHeight(x,z))<.65)queue.push([nx,nz]);
 }
}
for(const region of map.regions){
 const p=region.plan,theme=p.theme,spec=DISCOVERY[theme];
 const reserved=[...p.coins,...p.guards,p.spawn,...missionClearance(region.expedition.plan),{x:p.x+5,z:p.z+2,h:0},{x:p.x+10,z:p.z-6,h:0}];
 const elite=findEliteSpot(p,p.arena,reserved,overworldHeight,(x,z,h)=>map.blocked(x,z,h));
 const court=art.court(region.root,p.arena,theme,true);
 map.solids.addScene(court,[...reserved,...(elite?[elite]:[])]);
 const layout=discoveryLayout(p,(x,z,y)=>map.blocked(x,z,y),[...reserved,...(elite?[elite]:[])]);
 for(const q of [layout.map,layout.entrance,...(theme==='ocean'?[]:layout.tasks)]){
  assert.ok(!map.blocked(q.x,q.z,q.h),theme+' marker not blocked');
  assert.ok([-1,0,1].some(dx=>[-1,0,1].some(dz=>reachable.has((Math.round(q.x)+dx)+','+(Math.round(q.z)+dz)))),theme+' marker reachable');
 }
 const site=new RegionDiscovery(art,region.root,theme,layout);
 assert.equal(site.action(save,pos(layout.map),0,false)?.kind,'map');assert.equal(markDiscovery(save,'maps',theme),true);assert.equal(markDiscovery(save,'maps',theme),false);
 assert.equal(markDiscovery(save,'treasures',theme),false);assert.equal(markDiscovery(save,'vaults',theme),false);
 const marker=()=>site.hud(save,pos(layout.map),1).marker;
 if(theme==='candy'){
  assert.deepEqual(spec.order,[2,0,1]);
  site.action(save,pos(layout.tasks[0]),1,false);
  assert.deepEqual(site.state.done,[]);
 }
 const act=(i:number)=>{
   const {x,z}=layout.tasks[i];
   if(spec.mode==='sequence')assert.deepEqual(marker(),{x,z},theme+' points to next required task');
   const r=site.action(save,pos(layout.tasks[i]),1,theme==='ocean');assert.equal(r?.kind,'task');};
 const hold=(i:number)=>{for(let j=0;j<16;j++)site.update(save,pos(layout.tasks[i]),j*.1,.1,false);};
 if(theme==='ocean'){assert.ok(layout.tasks.every(q=>q.h<-1.8));assert.equal(site.action(save,pos(layout.tasks[0]),0,false)?.message,'Dive below the surface first.');}
 solve(site.state,spec.mode,spec.order,act,hold);
 assert.equal(site.update(save,pos(layout.entrance),2,0,false),true);
 assert.equal(markDiscovery(save,'missions',theme),true);assert.equal(site.action(save,pos(layout.entrance),3,false)?.kind,'treasure');
 assert.equal(markDiscovery(save,'treasures',theme),true);assert.equal(site.action(save,pos(layout.entrance),4,false)?.kind,'vault');
 const vault=new VaultRoom(art,root,theme);
 assert.ok(vault.blocked(0,0)&&vault.blocked(7.6,4));assert.equal(vault.height(0,4),0);assert.equal(vault.height(8,3),-5);
 for(let x=-7;x<=7;x+=.5)assert.ok(vault.blocked(x,0),'closed gate spans whole room');
 // Follow only the current compass marker for each of the twelve vaults.
 for(let n=0;n<10&&!vault.state.solved;n++){
  const hud=vault.hud(save,new T.Vector3(...vault.spawn),n,false);
  const i=vault.points.findIndex(p=>p.x===hud.marker?.x&&p.z===hud.marker.z);
  assert.ok(i>=0&&hud.targetName===spec.runes[i]);
  if(spec.puzzle==='hold')for(let j=0;j<16;j++)vault.tick(pos(vault.points[i]),n+j*.1,.1);
  else assert.ok(vault.action(pos(vault.points[i]),n));
 }
 assert.ok(vault.state.solved,theme+' vault navigation');
 assert.equal(vault.hud(save,new T.Vector3(...vault.spawn),12,false).marker,undefined);
 vault.tick(pos(vault.points[0]),2,0);assert.equal(vault.blocked(0,0),false);assert.ok(vault.action(new T.Vector3(0,0,8.6),3)?.exit);
 assert.equal(markDiscovery(save,'vaults',theme),true);assert.equal(markDiscovery(save,'vaults',theme),false);
 for(const a of ABILITIES)assert.equal(abilityUnlocked(save,a.id),save.vaults.length>=a.requirement);
}
const timed=freshPuzzle();puzzleAction(timed,'timed',[0,1,2],0,1,3);puzzleTick(timed,'timed',5,0);assert.deepEqual(timed.done,[]);assert.equal(timed.deadline,0);
const ordered=freshPuzzle();puzzleAction(ordered,'sequence',[1,0,2],1,0,5);puzzleAction(ordered,'sequence',[1,0,2],2,1,5);assert.deepEqual(ordered.done,[]);
assert.equal(save.vaults.length,12);assert.deepEqual(sanitizeDiscovery(save),save);assert.deepEqual(sanitizeDiscovery({vaults:['forest'],maps:['banana']}),emptyDiscovery());
assert.ok(overworldHeight(SWIM_SITE.x,SWIM_SITE.z)<-3);
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>JSON.stringify({discovery:save})},configurable:true});assert.deepEqual(loadProfile().discovery,save);
console.log('12 reachable map trails, 12 side missions, six mechanics, 12 gated vaults, underwater pearls, ability prerequisites, one-time rewards and save migration verified.');
