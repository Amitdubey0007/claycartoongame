import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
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
for(const theme of biomes.keys()){
 const parent=new T.Group(),rig=art.creature(theme,'Boss',parent)!,second=art.creature(theme,'Boss',parent)!;
 assert.equal(rig.arms.length,2);assert.equal(rig.eyes.length,2);assert.equal(rig.brows.length,2);
 const arm=rig.arms[0],before=new T.Box3().setFromObject(arm);
 arm.rotation.x+=.55;const after=new T.Box3().setFromObject(arm);
 assert.ok(before.min.distanceTo(after.min)>.015,theme+' movable articulated arm');
 assert.notEqual(arm.rotation.x,second.arms[0].rotation.x,'independent clone');
 const enemy=art.creature(theme,'Enemy',new T.Group())!;
 const eb=new T.Box3().setFromObject(enemy.body);
 assert.ok(Math.abs(eb.min.y)<.015&&eb.max.y<=1.165,theme+' scaled enemy');
 assert.ok(art.landmark(theme));
}
art.dispose();
console.log('12 Blender packs, 36 unique sculpts, 144 named joints, fit, clone independence and articulated motion verified.');
