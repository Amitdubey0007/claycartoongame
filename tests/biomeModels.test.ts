import {markSolid,SceneryColliders} from '../src/game/collision.ts';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {assertSkinnedMotion} from './rigAssertions.ts';
import {StudioArt} from '../src/game/studioArt.ts';
import {BIOME_ART,type Biome} from '../src/game/worldArt.ts';
const loader=new GLTFLoader(),biomes=new Map<Biome,GLTF>();
const signatures=new Set<string>();
for(const theme of Object.keys(BIOME_ART) as Biome[]){
 const bytes=await readFile(new URL('../public/models/biome-'+theme+'.glb',import.meta.url));
 const asset=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');
 biomes.set(theme,asset);
 for(const name of ['Boss','Enemy','Landmark']){
  const root=asset.scene.getObjectByName(name);assert.ok(root,theme+name);
  const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());
  assert.ok(Math.abs(bounds.min.y)<.15&&size.y>.7&&size.y<4,theme+name+' grounded bounds');
  let parts=0,vertices=0;
  root.traverse(o=>{if(o instanceof T.Mesh){parts++;vertices+=o.geometry.attributes.position.count;assert.ok(o.geometry.attributes.normal);}});
  assert.ok(parts>=3&&vertices>250,theme+name+' actual sculpt');
  signatures.add(name+':'+vertices+'-'+size.toArray().map(n=>n.toFixed(2)).join(','));
  if(name!=='Landmark')for(const part of ['Arm','Eye','Brow'])for(const side of ['L','R']){
   const joint=root.getObjectByName(name+part+side);assert.ok(joint&&joint.children.length,theme+name+part+side);
  }
 }
}
assert.equal(biomes.size,12);assert.equal(signatures.size,36);
const art=new StudioArt({landmarks:new Map(),biomes});
// The Starfall antenna, console and base share merged material meshes.
const consoleModel=markSolid(art.landmark('space')!);
consoleModel.rotation.y=.91;
consoleModel.scale.setScalar(1.65);
consoleModel.position.set(54,1.6,-36);
const world=new SceneryColliders();
world.addScene(consoleModel);
function height(x:number,z:number){
 const p=consoleModel.localToWorld(new T.Vector3(x,0,z));
 return world.support(p.x,p.z,6);
}
assert.equal(height(.8,.6),-Infinity,'clear air beside Starfall console');
assert.ok(Math.abs(height(.8,0)-(1.6+.527*1.65))<.01,'side console below antenna');
assert.ok(height(0,0)>4.3,'antenna supports directly above it');
for(const theme of biomes.keys()){
 const parent=new T.Group(),rig=art.creature(theme,'Boss',parent)!,second=art.creature(theme,'Boss',parent)!;
 assert.equal(rig.arms.length,2);assert.equal(rig.eyes.length,2);assert.equal(rig.brows.length,2);
 assertSkinnedMotion(rig.body,'Boss');
 rig.arms[0].rotation.x=.55;assert.notEqual(rig.arms[0].rotation.x,second.arms[0].rotation.x,'independent clone');
 const enemy=art.creature(theme,'Enemy',new T.Group())!;
 const eb=new T.Box3().setFromObject(enemy.body);
 assert.ok(Math.abs(eb.min.y)<.015&&eb.max.y<=1.165,theme+' scaled enemy');
 assertSkinnedMotion(enemy.body,'Enemy');assert.ok(art.landmark(theme));
}
art.dispose();
console.log('12 Blender packs, 36 unique sculpts, 24 combat rigs: GPU weights, leg/arm deformation, all motion states, fit, clone independence and reset verified.');
