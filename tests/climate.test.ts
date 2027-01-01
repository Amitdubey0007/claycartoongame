import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CLIMATE,climateAt,formatWorldTime,DAY_LENGTH,WEATHER_LENGTH,qualityClimate,WorldClimate} from '../src/game/climate.ts';
import {applyFlowFinish,riverGeometry,flowClock,flowQuality,seaKind} from '../src/game/water.ts';
import {ENVIRONMENT} from '../src/game/environment.ts';
import {WorldArt,type Biome} from '../src/game/worldArt.ts';
import {StudioArt} from '../src/game/studioArt.ts';
import {OverworldMap,REGION_PLANS,overworldHeight,START_REGION,regionAt} from '../src/game/overworld.ts';
import {DEFAULT_WARDROBE} from '../src/game/constants.ts';
const themes=Object.keys(CLIMATE) as Biome[];
assert.equal(themes.length,12);
for(const theme of themes){
 const a=climateAt(theme,0),b=climateAt(theme,DAY_LENGTH);
 assert.equal(a.hour,b.hour);
 assert.ok(climateAt(theme,0,'day').day>.9&&climateAt(theme,0,'night').day<.05);
 assert.ok(climateAt(theme,0,'night').sun>.3,'night stays readable');
 let peak=0;
 for(let t=0;t<=WEATHER_LENGTH;t+=.5){
  const c=climateAt(theme,t);
  const next=climateAt(theme,t+.01);
  assert.ok(c.intensity>=0&&c.intensity<=1&&c.sun>0&&c.fog>=ENVIRONMENT[theme].fog);
  assert.ok(Math.abs(c.intensity-next.intensity)<.015,'weather continuity');
  assert.equal(climateAt(theme,t,'cycle',true).pulse,0);
  peak=Math.max(peak,c.intensity);
 }
 assert.ok(peak>.95,theme+' weather cycle reaches peak');
 assert.ok(formatWorldTime(a.hour).match(/^\d{2}:\d{2}$/));
}
assert.equal(climateAt('forest',0).weather,'clear');
assert.equal(climateAt('forest',52).weather,'rain');
assert.equal(climateAt('sky',40).weather,'storm');
assert.equal(climateAt('ice',0).weather,'snow');
assert.equal(climateAt('lava',0).weather,'embers');
assert.equal(seaKind('lava'),'lava');assert.equal(seaKind('desert'),'sand');assert.equal(seaKind('ocean'),'water');
assert.equal(DEFAULT_WARDROBE.lighting,'cycle');
assert.equal(qualityClimate('low').particles,0);assert.ok(qualityClimate('high').shadow>qualityClimate('medium').shadow);
const scene=new T.Scene();scene.fog=new T.FogExp2(0xffffff,.01);const sun=new T.DirectionalLight(),rim=new T.DirectionalLight(),hemi=new T.HemisphereLight(),camera=new T.PerspectiveCamera(41,1,.1,180);
camera.position.set(3,5,6);const center=new T.Vector3(20,0,-5);
const texture=new T.Texture(),fakeRenderer={shadowMap:{enabled:true},extensions:{has:()=>true},toneMappingExposure:1} as unknown as T.WebGLRenderer;
const system=new WorldClimate(scene,sun,rim,hemi,fakeRenderer,()=>texture);
system.configure('high');system.update('forest',52,'day',center,camera,false,1);
assert.ok(system.rain.visible&&!system.points.visible);assert.equal(system.rain.geometry.drawRange.count,1080);assert.equal(scene.environment,texture);
assert.equal(sun.shadow.mapSize.x,2048);assert.equal(system.sky.position.distanceTo(camera.position),0);assert.equal(sun.target.position.x,center.x);
system.configure('high',true);
system.update('forest',52,'day',center,camera,false,1);
assert.equal(sun.shadow.mapSize.x,1024);
assert.ok(Math.abs(sun.shadow.camera.left+22)<=22/1024);
assert.ok(sun.target.position.equals(center));
system.configure('high');
const midday=sun.intensity;system.update('ice',52,'night',center,camera,false,1);
assert.ok(system.points.visible&&!system.rain.visible);assert.ok(sun.intensity<midday);
const outdoorNight=hemi.intensity;
const baselineRim=rim.intensity,baseDir=rim.position.clone();
system.update('ice',52,'night',center,camera,false,2,false,'hero');
assert.ok(rim.intensity>baselineRim+.5&&rim.position.distanceTo(baseDir)>1);
system.update('ice',52,'night',center,camera,true,2,false,'guide');
assert.ok(Math.abs(rim.intensity-baselineRim)<.05);
system.update('ice',52,'night',center,camera,false,2,true);
assert.ok(hemi.intensity>2&&fakeRenderer.toneMappingExposure>1.17);
assert.ok(!system.points.visible&&!system.rain.visible);
system.update('ice',52,'night',center,camera,false,2);
assert.ok(system.points.visible&&hemi.intensity<outdoorNight+.05);
const positions=system.points.geometry.getAttribute('position');assert.ok(Array.from(positions.array).every(Number.isFinite));
assert.equal((system.points.material as T.ShaderMaterial).uniforms.snow.value,1);
assert.ok(system.points.geometry.drawRange.count>100);
assert.ok((system.points.material as T.ShaderMaterial).fragmentShader.includes('crystal'));
system.configure('low');system.update('ice',52,'day',center,camera,false,1);assert.ok(system.points.visible&&system.points.geometry.drawRange.count>60);
system.configure('low');system.update('forest',52,'day',center,camera,true,1);
assert.ok(!system.rain.visible&&!system.points.visible&&!system.sky.visible);assert.equal(scene.environment,null);assert.equal(fakeRenderer.shadowMap.enabled,false);
system.dispose();assert.equal(scene.children.length,0);
for(const [plane,direction] of [['xy','surface'],['xz','surface'],['xy','fall']] as const){
 const mat=new T.MeshStandardMaterial(),ctl=applyFlowFinish(mat,'water',plane,direction);
 const shader={...T.ShaderLib.standard,uniforms:{...T.ShaderLib.standard.uniforms}};
 mat.onBeforeCompile(shader,{} as T.WebGLRenderer);
 assert.equal(shader.uniforms.clayFlowTime,flowClock);assert.equal(shader.uniforms.clayFlowQuality,flowQuality);
 ctl.setKind('lava');assert.equal(shader.uniforms.clayFlowMode.value,1);
 assert.ok(shader.fragmentShader.includes('float clayNoise(vec3 p);'));
 assert.ok(shader.fragmentShader.includes('totalEmissiveRadiance+='));
 assert.ok(shader.fragmentShader.includes('normal=normalize(normal+mat3(viewMatrix)'));
 assert.equal(shader.fragmentShader.match(/float flowField/g)?.length,1);
}
const geo=riverGeometry([[0,0],[1,2],[2,4]],1,(x,z)=>x*.1+z*.05);
const p=geo.getAttribute('position'),n=geo.getAttribute('normal');
for(let i=0;i<p.count;i++){assert.ok(Math.abs(p.getY(i)-(p.getX(i)*.1+p.getZ(i)*.05+.026))<1e-5);assert.ok(n.getY(i)>0);}
geo.dispose();
Object.defineProperty(globalThis,'document',{value:{createElement:()=>({width:64,height:64,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})},configurable:true});
const bytes=await readFile(new URL('../public/models/forest-detail.glb',import.meta.url)),asset=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,'');
assert.ok(bytes.length<1_600_000);
for(const name of ['AncientTreehouse','MushroomCottage','WoodlandWell']){
 const root=asset.scene.getObjectByName(name);assert.ok(root);
 const bounds=new T.Box3().setFromObject(root);const size=bounds.getSize(new T.Vector3());assert.ok(Math.abs(bounds.min.y)<.1&&size.x<3&&size.y<3.5&&size.z<2.1);
 let vertices=0;root.traverse(o=>{if(o instanceof T.Mesh)vertices+=o.geometry.getAttribute('position').count;});assert.ok(vertices>5000);
}
const studio=new StudioArt({landmarks:new Map(),forestDetail:asset}),art=new WorldArt(c=>new T.MeshStandardMaterial({color:c}),true,studio);
assert.equal(studio.landmark('forest',0)?.name,'AncientTreehouse');assert.equal(studio.landmark('forest',1)?.name,'WoodlandWell');assert.equal(studio.landmark('forest',2)?.name,'MushroomCottage');
const world=new T.Group(),map=new OverworldMap(art,world);
assert.equal(world.children.filter(o=>o.name.startsWith('terrain-')).length,12);
let riverCount=0;world.traverse(o=>{if(o.name==='Shallow clay stream'){riverCount++;const mesh=o as T.Mesh, pos=mesh.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){assert.ok(Math.abs(pos.getY(i)-overworldHeight(pos.getX(i),pos.getZ(i))-.026)<1e-4);assert.ok(regionAt(pos.getX(i),pos.getZ(i)).theme===regionAt(pos.getX(0),pos.getZ(0)).theme);}
}});
assert.equal(riverCount,3);
for(const r of REGION_PLANS){assert.ok(!map.blocked(r.spawn.x,r.spawn.z,r.spawn.h));for(const q of r.coins)assert.ok(!map.solids.blocked(q.x,q.z,q.h));}
const start=[Math.round(START_REGION.spawn.x),Math.round(START_REGION.spawn.z)],queue=[start],seen=new Set([start.join(',')]);
for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,key=xx+','+zz;if(seen.has(key)||map.blocked(xx,zz,overworldHeight(xx,zz))||Math.abs(overworldHeight(x,z)-overworldHeight(xx,zz))>.62)continue;seen.add(key);queue.push([xx,zz]);}}
for(const r of REGION_PLANS)assert.ok(seen.has(Math.round(r.spawn.x)+','+Math.round(r.spawn.z)),r.theme+' still reachable with forest detailed models');
studio.dispose();art.environment.dispose();
console.log('12 weather profiles, clock, motion-safe storms, active particle geometry, tier controls, fluid shaders, 3 detailed Blender landmarks and '+seen.size+' connected traversable cells verified.');
