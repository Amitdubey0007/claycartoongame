/// <reference types="vite/client" />
import {rest,type Lips} from './acting.ts';
import {AssetQueue} from './assetQueue.ts';
import {rigCreature,attachCreatureMotion} from './creatureRig.ts';
import {applyClayFinish} from "./clayFinish.ts";
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Biome } from './worldArt';
import type { MotionState } from './cinematic';

const biomes:Biome[]=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
export interface StudioAssets { hero?:GLTF; fetchHero?:(id:string)=>Promise<GLTF|undefined>; cast?:GLTF; landmarks:Map<Biome,GLTF>; biomes?:Map<Biome,GLTF>; bossForms?:Map<Biome,GLTF>; forestDetail?:GLTF;prepare?:(theme:Biome|'all')=>Promise<void>|undefined }
export interface CreatureRig {body:T.Group;arms:T.Object3D[];eyes:T.Object3D[];brows:T.Object3D[]}

// The four classic stages are built together on boot. Generated levels need
// only their own theme. The continuous world needs all regions before batching.
export async function prepareStudioAssets(fetchAsset:(name:string)=>Promise<GLTF|undefined>):Promise<StudioAssets>{
 const queue=new AssetQueue(fetchAsset);
 const landmarks=new Map<Biome,GLTF>(),biomeModels=new Map<Biome,GLTF>(),bossForms=new Map<Biome,GLTF>();
 const ready=new Set<Biome>();
 const prepare=(theme:Biome|'all')=>{
   const missing=(theme==='all'?biomes:[theme]).filter(b=>!ready.has(b));
   if(!missing.length)return;
   return Promise.all(missing.map(async b=>{
     const [landmark,model,forms]=await Promise.all(['landmark-','biome-','boss-forms-'].map(prefix=>queue.load(prefix+b)));
     if(landmark)landmarks.set(b,landmark);
     if(model)biomeModels.set(b,model);
     if(forms)bossForms.set(b,forms);
     ready.add(b);
   })).then(()=>{});
 };
 const [hero,forestDetail,cast]=await Promise.all([queue.load('pip-rig'),queue.load('forest-detail'),queue.load('cast'),prepare('forest'),prepare('ice'),prepare('desert')]);
 return {hero,cast,fetchHero:id=>queue.load(id+'-rig'),landmarks,biomes:biomeModels,bossForms,forestDetail,prepare};
}

// Keep the queue slot and the original ten-second budget across both attempts.
export async function fetchModelBytes(url:URL,request:typeof fetch=fetch,budgetMs=10000){
 const deadline=Date.now()+budgetMs;
 for(let attempt=0; ;attempt++){
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),attempt===0?budgetMs*.7:deadline-Date.now());
   let retryable=true;
   try{
     const response=await request(url,{signal:controller.signal});
     if(response.ok)return await response.arrayBuffer();
     retryable=response.status===408||response.status===429||response.status>=500;
     void response.body?.cancel().catch(()=>{});
     throw Error('Asset '+response.status);
   }catch(error){
     if(attempt||!retryable||Date.now()>=deadline)throw error;
   }finally{clearTimeout(timeout);}
 }
}

export async function loadStudioAssets():Promise<StudioAssets>{
 if(new URLSearchParams(window.location.search).get('compat')==='1')return {landmarks:new Map()};
 const loader=new GLTFLoader();
 return prepareStudioAssets(async name=>{
   const url=new URL(import.meta.env.BASE_URL+'models/'+name+'.glb',window.location.href);
   return loader.parseAsync(await fetchModelBytes(url),'');
 });
}
/** Clay pigment & tiny dents from the local surface, independent of UV seams. */
function finishMaterial(m:T.Material){
 if(!(m instanceof T.MeshStandardMaterial))return;
 m.roughness=.82;m.metalness=0;
 applyClayFinish(m);
}
export class StudioArt {
 readonly geometries=new Set<T.BufferGeometry>();
 readonly materials=new Set<T.Material>();
 private assets:StudioAssets;
 constructor(assets:StudioAssets){
   this.assets=assets;
   this.registerAssets();
 }
 private heroes=new Map<string,GLTF>();
 async prepareHero(id:string){
   if(id==='pip'||this.heroes.has(id)||!this.assets.fetchHero)return;
   const gltf=await this.assets.fetchHero(id);
   if(gltf&&gltf.animations.length&&gltf.scene.getObjectByName('HandR')){
     this.heroes.set(id,gltf);this.registerAssets();
   }
 }
 private registered=new Set<GLTF>();
 prepare(theme:Biome|'all'){
   return this.assets.prepare?.(theme)?.then(()=>this.registerAssets());
 }
 private registerAssets(){
   const assets=this.assets;
   for(const gltf of [...this.heroes.values(),assets.cast,assets.hero,assets.forestDetail,...assets.landmarks.values(),...(assets.biomes?.values()??[]),...(assets.bossForms?.values()??[])]){
     if(!gltf||this.registered.has(gltf))continue;
     this.registered.add(gltf);
     gltf.scene.traverse(o=>{
       if(o instanceof T.Mesh){
         this.geometries.add(o.geometry);o.castShadow=true;o.receiveShadow=true;
         if(o instanceof T.SkinnedMesh)o.frustumCulled=false;
         for(const m of Array.isArray(o.material)?o.material:[o.material])if(!this.materials.has(m)){this.materials.add(m);finishMaterial(m);}
       }
     });
   }
 }
 // The Blender cast shares immutable vertex-painted meshes but not animated transforms.
 cast(name:string,parent:T.Object3D){
   const source=this.assets.cast?.scene.getObjectByName(name);
   if(!source)return;
   const instance=source.clone(true);
   parent.add(instance);
   return instance;
 }
 landmark(b:Biome,variant=0):T.Object3D|undefined{
   if(b==='forest'){
     const names=['AncientTreehouse','WoodlandWell','MushroomCottage'];
     const m=this.assets.forestDetail?.scene.getObjectByName(names[((variant%3)+3)%3]);
     if(m)return m.clone(true);
   }
   return (variant%5!==2?this.assets.biomes?.get(b)?.scene.getObjectByName('Landmark')?.clone(true):undefined)??this.assets.landmarks.get(b)?.scene.clone(true);
 }
 creature(b:Biome,kind:'Boss'|'Enemy'|'Form2'|'Form3'|'Sentinel',parent:T.Object3D):CreatureRig|undefined{
   const source=(kind==='Boss'||kind==='Enemy'?this.assets.biomes:this.assets.bossForms)?.get(b)?.scene.getObjectByName(kind);if(!source)return;
   const body=new T.Group(),{model,bones}=rigCreature(source,kind,g=>this.geometries.add(g));body.add(model);attachCreatureMotion(body,model);
   const bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3());
   if(kind==='Enemy'||kind==='Sentinel'){const scale=Math.min(1,(kind==='Sentinel'?1.34:1.16)/size.y,(kind==='Sentinel'?1.75:1.45)/size.x);model.scale.multiplyScalar(scale);model.position.y-=bounds.min.y*scale;}else if(kind!=='Boss'){model.position.y-=bounds.min.y;}
   parent.add(body);
   const joint=(part:string)=>['L','R'].map(side=>bones.get(part+side)!).filter(Boolean);
   return {body,arms:joint('Arm'),eyes:joint('Eye'),brows:joint('Brow')};
 }
 makeHero(parent:T.Group,id="pip"):StudioHero|undefined{
   const a=id==='pip'?this.assets.hero:this.heroes.get(id);if(!a?.animations.length)return undefined;
   const root=clone(a.scene);parent.add(root);
   return new StudioHero(root,a.animations,parent);
 }
 dispose(){this.geometries.forEach(g=>g.dispose());this.materials.forEach(m=>m.dispose());}
}
export function motionClip(s:MotionState){
 if(s.mounted)return "Block";
 if(s.dodge>0)return 'Dodge';
 if(s.hit&&s.hit>0)return 'Hit';
 if(s.strike>0)return s.attackType===2?'Skill':s.attackType===1?'Heavy':(s.attackSerial??0)%2===0?'Attack2':'Attack';
 if(s.block)return 'Block';
 if(s.locomotion==='climb')return 'Climb';
 if(s.locomotion==='swim')return 'Swim';
 if(!s.grounded)return s.vy<-.8?'Fall':'Jump';
 if(s.land>.6)return 'Land';
 if(s.speed>.22)return s.sneaking?'Sneak':s.speed>5.8?'Sprint':s.speed>4?'Run':'Walk';
 return 'Idle';
}
export class StudioHero {
 readonly mixer:T.AnimationMixer;
 readonly actions=new Map<string,T.AnimationAction>();
 readonly grip:T.Object3D|undefined;
 private current?:T.AnimationAction;
 private name='';
 private lips?:T.Object3D;
 private brows:(T.Object3D|undefined)[]=[];
 face(lips:Lips=rest,mood=0){
   if(this.lips)this.lips.scale.set(lips.wide*(1+.09*mood),1+3*lips.open,1);
   this.brows.forEach((b,i)=>{if(b){b.rotation.z=(i?1:-1)*(-.22*mood);}});
 }
 private gripRest=new T.Quaternion();
 private gripRotation=new T.Quaternion();
 private gripPosition=new T.Vector3();
 private tmp=new T.Quaternion();
 readonly root:T.Object3D;
 private parent:T.Group;
 constructor(root:T.Object3D,clips:T.AnimationClip[],parent:T.Group){
   this.root=root;this.parent=parent;
   this.lips=root.getObjectByName('Lip');
   this.brows=['BrowL','BrowR'].map(n=>root.getObjectByName(n));
   this.mixer=new T.AnimationMixer(root);
   for(const clip of clips){
    const action=this.mixer.clipAction(clip);action.enabled=true;
    if(['Attack','Attack2','Heavy','Skill','Dodge','Hit','Land'].includes(clip.name)){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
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
   const preferred=motionClip(state);const name=this.actions.has(preferred)?preferred:preferred==='Sprint'||preferred==='Walk'||preferred==='Sneak'?'Run':preferred==='Fall'?'Jump':['Attack2','Heavy','Skill'].includes(preferred)?'Attack':'Idle';
   this.transition(name);
   if(this.current){
     if(['Run','Walk','Sprint','Sneak','Climb','Swim'].includes(name)){const nominal=name==='Sprint'?7:name==='Walk'?3:name==='Sneak'?2.3:name==='Climb'?1.6:name==='Swim'?2.5:4.8;this.current.setEffectiveTimeScale(T.MathUtils.clamp(state.speed/nominal,.15,1.65));}
     if(['Attack','Attack2','Heavy','Skill'].includes(name))this.current.setEffectiveTimeScale(this.current.getClip().duration/Math.max(.13,state.attackLength));
   }
   this.mixer.update(state.dt);
   this.face(rest,state.hit||state.strike||state.block?-1:state.grounded?.12:.9);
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
