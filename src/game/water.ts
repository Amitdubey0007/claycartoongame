import * as T from 'three';
import {applyClayFinish} from './clayFinish.ts';
import type {Biome} from './worldArt';
export type FlowKind='water'|'lava'|'sand'|'ice'|'space';
const kinds:Record<FlowKind,number>={water:0,lava:1,sand:2,ice:3,space:4};
export function seaKind(theme:Biome):FlowKind{return theme==='lava'?'lava':theme==='desert'?'sand':theme==='ice'?'ice':theme==='space'?'space':'water';}
/** Shared clock means waterfalls, rivers and the ocean animate without allocating
 * textures or modifying their physical geometry. */
export const flowClock={value:0};
export const flowQuality={value:1};
export function applyFlowFinish(material:T.MeshStandardMaterial,kind:FlowKind='water',plane:'xy'|'xz'='xy',direction:'surface'|'fall'='surface'){
 applyClayFinish(material,'water');
 const original=material.onBeforeCompile,mode={value:kinds[kind]};
 material.onBeforeCompile=(shader,renderer)=>{
  original(shader,renderer);
  shader.uniforms.clayFlowTime=flowClock;shader.uniforms.clayFlowQuality=flowQuality;shader.uniforms.clayFlowMode=mode;
  const coord=plane==='xy'?'vClaySurface.xy':'vClaySurface.xz';
  const advect=direction==='fall'?'vec2(.06,clayFlowTime*.65*clayFlowQuality)':'vec2(clayFlowTime*.18*clayFlowQuality,clayFlowTime*.075*clayFlowQuality)';
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 uniform float clayFlowTime,clayFlowMode,clayFlowQuality;
 float clayNoise(vec3 p);
 float flowField(vec2 p){
  return clayNoise(vec3(p*.74,.71))*.66+clayNoise(vec3(p*1.86+vec2(13.,-7.),2.1))*.34;
 }`)
  .replace('#include <color_fragment>',`#include <color_fragment>
 vec2 flowXY=${coord}+${advect};
 float flow=clayFlowQuality>.1?flowField(flowXY):.5;
 float isLava=1.-step(.5,abs(clayFlowMode-1.));
 float isSand=1.-step(.5,abs(clayFlowMode-2.));
 float isIce=1.-step(.5,abs(clayFlowMode-3.));
 float isSpace=1.-step(.5,abs(clayFlowMode-4.));
 float shimmer=smoothstep(.60,.85,flow)*(1.-isSand)*(1.-isSpace);
 diffuseColor.rgb*=.90+flow*.19;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.28,shimmer*.39*clayFlowQuality);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.31,.028),isLava*smoothstep(.49,.78,flow)*.66);
 `)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor+(flow-.5)*.18,.12,1.);
 `)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(clayFlowQuality>.1&&isSand<.5&&isSpace<.5){
  float dx=flowField(flowXY+vec2(.045,0.))-flow;
  float dz=flowField(flowXY+vec2(0.,.045))-flow;
  vec3 delta=${direction==='fall'?'vec3(dx,dz,0.)':'vec3(dx,0.,dz)'};
  normal=normalize(normal+mat3(viewMatrix)*delta*clayFlowQuality*(1.-isIce*.5)*1.7);
 }`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=vec3(.85,.18,.015)*isLava*smoothstep(.48,.84,flow)*.85;
 `);
 };
 material.customProgramCacheKey=()=>`clay-flow-v1-${plane}-${direction}`;
 return {setKind(k:FlowKind){mode.value=kinds[k];}};
}
/** A shallow decorative ribbon follows the exact triangulated ground height.
 * No terrain or collider is moved. */
export function riverGeometry(points:readonly [number,number][],width:number,height:(x:number,z:number)=>number){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 const steps=(points.length-1)*10;
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
 const p=new T.Vector3(),t=new T.Vector3();
 for(let i=0;i<=steps;i++){
  const f=i/steps;curve.getPoint(f,p);curve.getTangent(f,t);
  const len=Math.hypot(t.x,t.z)||1,w=width*(.87+.13*Math.sin(f*13));
  for(const side of [-1,1]){const x=p.x+side*t.z/len*w*.5,z=p.z-side*t.x/len*w*.5;pos.push(x,height(x,z)+.026,z);uv.push(side===-1?0:1,f);}
  if(i<steps){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();return geo;
}
