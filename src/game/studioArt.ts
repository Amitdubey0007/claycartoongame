/// <reference types="vite/client" />
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Biome } from './worldArt';
import type { MotionState } from './cinematic';

const biomes:Biome[]=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
export interface StudioAssets { hero?:GLTF; landmarks:Map<Biome,GLTF> }

/** Local, original Blender exports. No remote asset server or dependency on an AI API. */
export async function loadStudioAssets():Promise<StudioAssets>{
 const loader=new GLTFLoader(),landmarks=new Map<Biome,GLTF>();
 if(new URLSearchParams(window.location.search).get('compat')==='1')return {landmarks};
 const load=async(name:string)=>{
   try{
     const url=new URL(import.meta.env.BASE_URL+'models/'+name+'.glb',window.location.href);
     const response=await fetch(url,{signal:AbortSignal.timeout(10000)});
     if(!response.ok)throw Error('Asset '+response.status);
     return await loader.parseAsync(await response.arrayBuffer(),'');
   }catch(e){console.warn('Clay model fallback:',name,e);return undefined;}
 };
 const [hero]=await Promise.all([load('pip-rig'),...biomes.map(async b=>{const a=await load('landmark-'+b);if(a)landmarks.set(b,a);})]);
 return {hero,landmarks};
}
/** Clay pigment & tiny dents from the local surface, independent of UV seams. */
function finishMaterial(m:T.Material){
 if(!(m instanceof T.MeshStandardMaterial))return;
 m.roughness=.82;m.metalness=0;
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSculpt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSculpt=position;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSculpt;').replace('#include <color_fragment>',`#include <color_fragment>
  float fleck=sin(vSculpt.x*16.+sin(vSculpt.z*13.))*sin(vSculpt.y*19.-vSculpt.z*7.);
  float ridge=sin(95.*length(vSculpt.xy+vec2(.13,.22))+2.*sin(vSculpt.z*14.));
  diffuseColor.rgb*=1.+.045*fleck+.016*ridge;
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  float relief=.006*fleck+.0015*ridge;
  vec3 xS=dFdx(vViewPosition),yS=dFdy(vViewPosition);
  vec3 r1=cross(yS,normal),r2=cross(normal,xS);
  float det=dot(xS,r1);
  normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2)+vec3(0.,0.,.00001));
  `);
 };
 m.customProgramCacheKey=()=> 'studio-clay-1';
}
export class StudioArt {
 readonly geometries=new Set<T.BufferGeometry>();
 readonly materials=new Set<T.Material>();
 private assets:StudioAssets;
 constructor(assets:StudioAssets){
   this.assets=assets;
   for(const gltf of [assets.hero,...assets.landmarks.values()]){
     gltf?.scene.traverse(o=>{
       if(o instanceof T.Mesh){
         this.geometries.add(o.geometry);o.castShadow=true;o.receiveShadow=true;
         if(o instanceof T.SkinnedMesh)o.frustumCulled=false;
         for(const m of Array.isArray(o.material)?o.material:[o.material])if(!this.materials.has(m)){this.materials.add(m);finishMaterial(m);}
       }
     });
   }
 }
 landmark(b:Biome):T.Object3D|undefined{return this.assets.landmarks.get(b)?.scene.clone(true);}
 makeHero(parent:T.Group):StudioHero|undefined{
   const a=this.assets.hero;if(!a?.animations.length)return undefined;
   const root=clone(a.scene);parent.add(root);
   return new StudioHero(root,a.animations,parent);
 }
 dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
export class StudioHero {
 readonly mixer:T.AnimationMixer;
 readonly actions=new Map<string,T.AnimationAction>();
 readonly grip:T.Object3D|undefined;
 private current?:T.AnimationAction;
 private name='';
 private gripRest=new T.Quaternion();
 private gripRotation=new T.Quaternion();
 private gripPosition=new T.Vector3();
 private tmp=new T.Quaternion();
 readonly root:T.Object3D;
 private parent:T.Group;
 constructor(root:T.Object3D,clips:T.AnimationClip[],parent:T.Group){
   this.root=root;this.parent=parent;
   this.mixer=new T.AnimationMixer(root);
   for(const clip of clips){
    const action=this.mixer.clipAction(clip);action.enabled=true;
    if(clip.name==='Attack'||clip.name==='Dodge'){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
    this.actions.set(clip.name,action);
   }
   root.updateWorldMatrix(true,true);
   this.grip=root.getObjectByName('HandR');
   if(this.grip){this.grip.getWorldQuaternion(this.gripRest);this.parent.getWorldQuaternion(this.tmp);this.gripRest.premultiply(this.tmp.invert());}
   this.transition('Idle',0);
 }
 private transition(name:string,fade=.12){
   if(name===this.name)return;
   const next=this.actions.get(name)||this.actions.get('Idle');if(!next)return;
   const old=this.current;this.name=name;this.current=next;
   next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
   if(old&&old!==next){if(fade)next.crossFadeFrom(old,fade,false);else old.stop();}
 }
 update(state:MotionState,weapon:T.Object3D){
   const name=state.dodge>0?'Dodge':state.strike>0?'Attack':state.block?'Block':!state.grounded?'Jump':state.speed>.22?'Run':'Idle';
   this.transition(name);
   if(this.current){
     if(name==='Run')this.current.setEffectiveTimeScale(T.MathUtils.clamp(state.speed/4.8,.45,1.65));
     if(name==='Attack')this.current.setEffectiveTimeScale(this.current.getClip().duration/Math.max(.13,state.attackLength));
   }
   this.mixer.update(state.dt);
   if(this.grip){
     this.grip.updateWorldMatrix(true,false);this.grip.getWorldPosition(this.gripPosition);this.parent.worldToLocal(this.gripPosition);
     this.grip.getWorldQuaternion(this.gripRotation);this.parent.getWorldQuaternion(this.tmp);
     this.gripRotation.premultiply(this.tmp.invert()).multiply(this.gripRest.clone().invert());
     // Grip extends into the palm of the right mitten, not the elbow.
     weapon.position.copy(this.gripPosition).add(new T.Vector3(0,-.04,.08).applyQuaternion(this.gripRotation));weapon.quaternion.copy(this.gripRotation);
   }
 }
 colors(skin:T.Color,coat:T.Color){
   this.root.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
     if(m instanceof T.MeshStandardMaterial){if(m.name==='HeroSkin')m.color.copy(skin);if(m.name==='HeroCoat')m.color.copy(coat);}
   }});
 }
 reset(){this.mixer.stopAllAction();this.name='';this.current=undefined;this.transition('Idle',0);this.mixer.update(0);}
 dispose(){this.mixer.stopAllAction();this.mixer.uncacheRoot(this.root);}
}
