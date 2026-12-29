import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader,type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {StudioArt} from '../src/game/studioArt.ts';
import {BOSS_FORMS,SENTINEL_NAMES,transformationPose,transformationDuration} from '../src/game/bossPresentation.ts';
import {BossRevealEffect} from '../src/game/bossEffects.ts';
import type {Biome} from '../src/game/worldArt.ts';
const loader=new GLTFLoader(),assets=new Map<Biome,GLTF>();
const shapes=new Set<string>();let bytes=0;
for(const theme of Object.keys(BOSS_FORMS) as Biome[]){
 const file=new URL('../public/models/boss-forms-'+theme+'.glb',import.meta.url);
 const buf=await readFile(file);bytes+=(await stat(file)).size;
 const asset=await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength) as ArrayBuffer,'');
 assets.set(theme,asset);
 for(const name of ['Form2','Form3','Sentinel'] as const){
  const root=asset.scene.getObjectByName(name);assert.ok(root,theme+' '+name);
  const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3());
  assert.ok(size.y>1.2&&size.y<5.2&&size.x>1&&size.x<7&&Math.abs(bounds.min.y)<.2,theme+' '+name+' bounds');
  let vertices=0,parts=0;
  root.traverse(o=>{if(o instanceof T.Mesh){parts++;vertices+=o.geometry.getAttribute('position').count;assert.ok(o.geometry.getAttribute('normal'));}});
  assert.ok(vertices>2500&&vertices<15000&&parts>=10&&parts<=26,theme+' '+name+' model detail budget');
  shapes.add([vertices,...size.toArray().map(n=>n.toFixed(3))].join(':'));
  for(const p of ['Arm','Eye','Brow'])for(const side of ['L','R'])assert.ok(root.getObjectByName(name+p+side)?.children.length,theme+' '+name+p+side);
 }
}
assert.equal(shapes.size,36,'all sculptures have distinct geometry signatures');
assert.equal(new Set(Object.values(SENTINEL_NAMES)).size,12);
assert.ok(bytes<13_000_000,'mobile asset budget');
const art=new StudioArt({landmarks:new Map(),bossForms:assets});
for(const theme of assets.keys()){
 const parent=new T.Group();
 const awakened=art.creature(theme,'Form2',parent)!,final=art.creature(theme,'Form3',parent)!;
 const elite=art.creature(theme,'Sentinel',parent)!;
 for(const rig of [awakened,final,elite]){
  assert.equal(rig.arms.length,2);assert.equal(rig.eyes.length,2);
  const arm=rig.arms[0],before=new T.Box3().setFromObject(arm);
  arm.rotation.x=.8;const after=new T.Box3().setFromObject(arm);
  assert.ok(before.min.distanceTo(after.min)>.015,theme+' articulated arm');
  const bodyBounds=new T.Box3().setFromObject(rig.body);
  assert.ok(bodyBounds.min.y>-.3,'grounded clone');
 }
 const s=new T.Box3().setFromObject(elite.body).getSize(new T.Vector3());
 assert.ok(s.y<1.60&&s.x<2.1,'sentinel scales to combat size');
 assert.notEqual(awakened.body.children[0].name,final.body.children[0].name);
}
for(const phase of [2,3] as const){
 assert.equal(transformationPose(.45,phase).reveal,false);
 assert.equal(transformationPose(.46,phase).reveal,true);
 const end=transformationPose(1,phase);
 assert.equal(end.height,0);assert.ok(Math.abs(end.tilt)<1e-9);assert.equal(end.arms,0);
 assert.ok(Math.abs(end.scaleY-(phase===3?1.22:1.11))<1e-9);
 for(let i=0;i<=100;i++){
  const p=transformationPose(i/100,phase);
  for(const n of [p.scaleX,p.scaleY,p.height,p.tilt,p.turn,p.arms,p.ring])assert.ok(Number.isFinite(n));
  assert.ok(p.scaleX>.3&&p.scaleY>.3);
 }
 const reduced=transformationPose(.7,phase,true);assert.equal(reduced.height,0);assert.equal(reduced.turn,0);
}
assert.ok(transformationDuration(false)>transformationDuration(true));
const scene=new T.Scene(),fx=new BossRevealEffect(scene);
fx.update(new T.Vector3(2,0,3),.6,0x77ee88);assert.ok(fx.root.visible);assert.equal(fx.root.children.length,17);
fx.root.children.forEach(o=>assert.ok(o.position.toArray().every(Number.isFinite)));
fx.hide();assert.equal(fx.root.visible,false);fx.dispose();assert.equal(scene.children.length,0);
art.dispose();
console.log('36 original Blender sculpts, 216 named joints, unique silhouettes, mobile budgets, articulated poses and cinematic timing verified. '+(bytes/1e6).toFixed(2)+' MB total.');
