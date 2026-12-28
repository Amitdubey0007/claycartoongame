import assert from 'node:assert/strict';
import * as T from 'three';
import {awayImpulse,dampImpulse,slideMove,clipCamera,DebrisField} from '../src/game/physics.ts';
import {markSolid,SceneryColliders} from '../src/game/collision.ts';
import {WorldArt} from '../src/game/worldArt.ts';
import {OverworldMap,overworldHeight} from '../src/game/overworld.ts';
const root=new T.Group(),mat=new T.MeshStandardMaterial({color:0xba7146});
const obstacle=markSolid(new T.Mesh(new T.BoxGeometry(2,3,2),mat));obstacle.position.set(0,1.5,3);
root.add(obstacle);const colliders=new SceneryColliders();colliders.addScene(root);
const origin=new T.Vector3(0,1.3,0),desired=new T.Vector3(0,1.3,8);
const testPoint=(x:number,y:number,z:number)=>colliders.pointBlocked(x,y,z);
const camera=clipCamera(origin,desired,testPoint);
assert.ok(camera.z>1.5&&camera.z<2,'boom stops in front of house');
assert.ok(!testPoint(camera.x,camera.y,camera.z),'camera does not enter wall');
assert.deepEqual(clipCamera(origin,new T.Vector3(8,1.3,0),testPoint).toArray(),[8,1.3,0]);
assert.deepEqual(clipCamera(new T.Vector3(0,5,0),new T.Vector3(0,5,8),testPoint).toArray(),[0,5,8],'above rooftop clear');
const v=awayImpulse(0,1,0,0,5);assert.equal(v.vz,5);assert.equal(v.vx,0);
let pos={x:0,z:1};for(let i=0;i<25;i++){pos=slideMove(pos.x,pos.z,v.vx*.03,v.vz*.03,(x,z)=>!colliders.blocked(x,z,0));dampImpulse(v,.03);}
assert.ok(pos.z>1&&pos.z<1.75,'enemy impulse travels away and stops before wall');
assert.ok(Math.hypot(v.vx,v.vz)<.1,'knockback decays');
assert.deepEqual(slideMove(0,0,4,0,(x)=>x<.9),{x:.8999999999999999,z:0});
const debris=new DebrisField(16),scene=new T.Group();
let seed=31;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
debris.spawn(scene,new T.Vector3(0,.7,0),[mat],awayImpulse(0,1,0,0,4),30,rand);
assert.equal(debris.fragments.length,16);assert.equal(scene.children.length,16);
const first=debris.fragments[0],start=first.mesh.position.clone();
for(let i=0;i<80;i++)debris.update(.025,()=>0,()=>false);
assert.ok(first.mesh.position.distanceTo(start)>.1,'fragments translate');
assert.ok(debris.fragments.every(f=>f.mesh.position.y>=f.size-.001),'debris bounce on ground, no sinking');
for(let i=0;i<100;i++)debris.update(.025,()=>0,()=>false);
assert.equal(scene.children.length,0,'fragments expire and are removed');
debris.dispose();
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true),map=new OverworldMap(art,new T.Group());
let movedCount=0;
for(const region of map.regions){
 const site=region.expedition,p=site.plan,initial=p.props[0];
 const prop=site.root.children.find(g=>Math.hypot(g.position.x-initial.x,g.position.z-initial.z)<.001&&Math.abs(g.position.y-initial.h)<.001)!;
 assert.ok(prop,'ambient crate scene group exists');
 let moved=false;
 for(let d=0;d<16&&!moved;d++){
  site.reset(false);const a=d*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a),
   player=new T.Vector3(initial.x-dx*.71,initial.h,initial.z-dz*.71);
  for(let n=0;n<7;n++){
   if(site.push(player,dx*.11,dz*.11,.035,overworldHeight,(x,z,h)=>map.solids.blocked(x,z,h))){player.x+=dx*.075;player.z+=dz*.075;}
   site.physicsTick(.035,player,overworldHeight,(x,z,h)=>map.solids.blocked(x,z,h));
  }
  moved=prop.position.distanceTo(new T.Vector3(initial.x,initial.h,initial.z))>.20;
 }
 assert.ok(moved,region.plan.theme+' accessible crate can move');movedCount++;
 // The interaction and collision follow the moved visual, and a broken item produces themed debris.
 const movedAt=prop.position.clone();assert.ok(site.objectBlocked(movedAt.x,movedAt.z,movedAt.y));
 const event=site.act(movedAt);assert.equal(event.debris?.kind,'crate');assert.ok(!prop.visible);
 assert.ok(!site.objectBlocked(movedAt.x,movedAt.z,movedAt.y));
 site.reset(false);assert.ok(prop.visible);assert.ok(prop.position.distanceTo(new T.Vector3(initial.x,initial.h,initial.z))<.001);
 const gate=p.gate;
 assert.ok(site.cameraBlocked(gate.x,gate.h+1,gate.z),'closed gate camera block');
 assert.ok(!site.cameraBlocked(gate.x,gate.h+6,gate.z),'camera can look over cave');
}
console.log('Camera boom clipping, roof clearance, swept knockback, friction, fragment cap/ground bounce/cleanup, '+movedCount+' regional movable crates and reset/destruction verified.');
