import assert from 'node:assert/strict';
import * as T from 'three';
import {ENVIRONMENT,terrainGeometry} from '../src/game/environment.ts';
import {createWorldSpecs} from '../src/game/constants.ts';
import {WorldArt,type Biome} from '../src/game/worldArt.ts';
// Headless canvas substitute: only needed for the legacy shadow texture initializer.
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),false);
const themes=Object.keys(ENVIRONMENT) as Biome[];
assert.equal(themes.length,12);
const skylines=new Set<string>(),shapeCounts=new Set<number>();
for(const theme of themes){
 for(const shape of ['box','ellipse'] as const){
  const f={x:0,z:0,h:2,r:3,rz:2.5,shape};
  const geo=terrainGeometry(f,theme,4);
  const p=geo.attributes.position,n=geo.attributes.normal;
  assert.equal(geo.boundingBox!.max.y,0);
  assert.ok(geo.boundingBox!.min.y<=-2.5);
  assert.ok(Array.from(p.array).every(Number.isFinite));
  for(let i=0;i<p.count;i++)if(p.getY(i)===0){assert.ok(Math.abs(p.getX(i))<=f.r+.001&&Math.abs(p.getZ(i))<=f.rz+.001);assert.ok(n.getY(i)>0);}
  if(shape==='box')assert.ok(Array.from({length:p.count},(_,i)=>Math.abs(p.getX(i)-f.r)<.001&&Math.abs(p.getZ(i)-f.rz)<.001&&p.getY(i)===0).some(Boolean),'exact box corner');
  geo.dispose();
 }
 const root=new T.Group();
 art.environment.terrain(root,{x:0,z:0,h:0,r:4,rz:4},theme,3);
 art.dress(root,{x:0,z:0,h:0,r:4,rz:4},theme,0,true);
 art.dress(root,{x:1,z:-7,h:2,r:3,rz:2.6},theme,3,false);
 art.skyline(root,theme,5);
 let count=0;root.traverse(o=>{if(o instanceof T.Mesh)count++;});
 shapeCounts.add(count);assert.ok(count>45&&count<1400,theme+' visual complexity '+count);
 const dynamic=art.environment.animated(root);assert.ok(dynamic.length>0,theme+' motion');
 const before=dynamic.map(o=>o.position.clone());art.environment.update(root,2);
 assert.ok(dynamic.some((o,i)=>o.position.distanceTo(before[i])>.001)||dynamic.some(o=>Math.abs(o.rotation.x)+Math.abs(o.rotation.y)+Math.abs(o.rotation.z)>0));
 const sky=art.environment.sky(theme);assert.equal(sky.image.width,256);assert.equal(sky.image.height,128);
 const colors=sky.image.data as Uint8Array;skylines.add(Array.from(colors.slice(0,64)).join('-'));
 art.environment.release(root);assert.equal(art.environment.animated(root).length,0);
 console.log(theme,count,'meshes before batching,',dynamic.length,'animated groups');
}
assert.equal(skylines.size,12);
assert.ok(shapeCounts.size>=8);
let testedFloors=0;
for(const spec of createWorldSpecs()){
 const root=new T.Group();
 const floors=spec.path;
 for(let i=0;i<floors.length;i++){
  const [x,z,r,h]=floors[i],f={x,z,r,h,rz:spec.design?.floors[i].depth??r,shape:spec.design?.floors[i].shape};
  const child=art.environment.terrain(root,f,spec.theme,i);
  assert.equal(child.position.x,x);assert.equal(child.position.z,z);
  assert.ok(Math.abs(child.position.y-h)<.025);
  assert.equal((child.children[0] as T.Mesh).geometry.boundingBox!.max.y,0);
  (child.children[0] as T.Mesh).geometry.dispose();testedFloors++;
 }
 art.environment.release(root);
}
assert.ok(testedFloors>450);
console.log(testedFloors,'campaign visual floor dimensions verified');
art.environment.dispose();
console.log('12 distinct biome scenes, terrain bounds/normals, animated roots and skies pass.');
