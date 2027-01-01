import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import type {GraphicsQuality} from './types';

/** Quality-tiered cinema pipeline. Low/compat bypasses all offscreen passes. */
export class CinemaRenderer{
 private composer:EffectComposer;
 private ao?:SSAOPass;
 private grade:ShaderPass;
 private output=new OutputPass();
 private fxaa=new ShaderPass(FXAAShader);
 private renderPass:RenderPass;
 private active=false;
 private high=false;
 private previous=new T.Matrix4();
 private history=false;
 private current=new T.Matrix4();
 private previousEye=new T.Vector3();
 private previousAim=new T.Quaternion();
 constructor(private renderer:T.WebGLRenderer,private scene:T.Scene,private camera:T.PerspectiveCamera){
   // Avoid excessive offscreen resolution on high-DPI/mobile screens.
   this.composer=new EffectComposer(renderer);
   this.renderPass=new RenderPass(scene,camera);this.composer.addPass(this.renderPass);
   this.grade=new ShaderPass({
     uniforms:{inverseVP:{value:new T.Matrix4()},previousVP:{value:new T.Matrix4()},shutter:{value:0},aperture:{value:1},tDiffuse:{value:null},tDepth:{value:null},texel:{value:new T.Vector2(1/800,1/500)},focus:{value:8.5},depthOn:{value:0},bloomOn:{value:0},time:{value:0},camNear:{value:camera.near},camFar:{value:camera.far}},
     vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`uniform mat4 inverseVP,previousVP;uniform float shutter,aperture;uniform sampler2D tDiffuse,tDepth;uniform vec2 texel;uniform float focus,depthOn,bloomOn,time,camNear,camFar;varying vec2 vUv;
     float viewDepth(float z){return camNear*camFar/(camFar-z*(camFar-camNear));}
     void main(){
       vec3 c=texture2D(tDiffuse,vUv).rgb;
       if(depthOn>.5){
         float z=texture2D(tDepth,vUv).x;
         float d=viewDepth(z);
         // Twelve-tap golden angle disk. Depth rejection keeps background colours off silhouettes.
         float coc=clamp((abs(d-focus)-max(1.05,focus*.22))/max(.05,d),0.,1.);
         float radius=aperture*sqrt(coc);
         if(radius>.38){
           vec3 sum=c;float weight=1.;
           vec2 spoke=vec2(.96,.28);
           for(int i=0;i<12;i++){
             spoke=mat2(-.737,.676,-.676,-.737)*spoke;
             vec2 uv=vUv+spoke*texel*radius*sqrt((float(i)+.5)/12.);
             float other=viewDepth(texture2D(tDepth,uv).x);
             float w=1.-smoothstep(.10,.36,abs(other-d)/max(d,.1));
             sum+=texture2D(tDiffuse,uv).rgb*w;weight+=w;
           }
           c=mix(c,sum/weight,smoothstep(.38,1.45,radius)*.88);
         }
         if(shutter>0.){
           vec4 world=inverseVP*vec4(vUv*2.-1.,z*2.-1.,1.);
           vec4 old=previousVP*world;
           vec2 velocity=(old.xy/max(old.w,.001)*.5+.5-vUv)*shutter;
           velocity*=min(1.,7./max(length(velocity/texel),.001));
           // Retain the focused centre and limit smearing past depth edges.
           velocity*=smoothstep(.06,.43,length(vUv-.5));
           if(length(velocity/texel)>.7){
             vec3 trail=c*2.;float total=2.;
             for(int j=1;j<=4;j++){
               vec2 uv=vUv+velocity*(float(j)*.25);
               float sampleZ=viewDepth(texture2D(tDepth,uv).x);
               float w=1.-smoothstep(.06,.22,abs(sampleZ-d)/max(d,.1));
               trail+=texture2D(tDiffuse,uv).rgb*w;total+=w;
             }
             c=trail/total;
           }
         }
       }
       // A restrained high-tier optical highlight, not fog covering the whole scene.
       if(bloomOn>.5){
         vec2 r=texel*3.4;
         vec3 glow=(max(texture2D(tDiffuse,vUv+vec2(r.x,0.)).rgb-vec3(1.05),vec3(0.))+
                    max(texture2D(tDiffuse,vUv-vec2(r.x,0.)).rgb-vec3(1.05),vec3(0.))+
                    max(texture2D(tDiffuse,vUv+vec2(0.,r.y)).rgb-vec3(1.05),vec3(0.))+
                    max(texture2D(tDiffuse,vUv-vec2(0.,r.y)).rgb-vec3(1.05),vec3(0.)))*.25;
         c+=glow*.14;
       }
       // Gently separate blue-green shade from sunlit honey highlights.
       float l=dot(c,vec3(.2126,.7152,.0722));
       vec3 grade=mix(vec3(.956,1.004,1.046),vec3(1.035,1.007,.965),smoothstep(.045,.74,l));
       // Boost muted midtones while protecting saturated costumes and coins.
       float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
       float vibrance=(1.-smoothstep(.06,.55,chroma))*smoothstep(.025,.20,l);
       c=max(vec3(0.),mix(vec3(l),c,1.02+.085*vibrance))*grade;
       c+=vec3(.003,.005,.007)*(1.-smoothstep(.025,.26,l));
       vec2 q=(vUv-.5)*vec2(1.,.84);float edge=smoothstep(.16,.72,length(q));
       c*=1.-edge*.09;
       float grain=fract(sin(dot(gl_FragCoord.xy+floor(time*12.),vec2(12.9898,78.233)))*43758.5453)-.5;
       c+=grain*.002*(.5+min(l,1.));
       gl_FragColor=vec4(max(c,vec3(0.)),1.);
     }`
   });
   this.composer.addPass(this.grade);this.composer.addPass(this.output);this.composer.addPass(this.fxaa);
 }
 private releaseDepth(){
   if(!this.ao)return;
   this.composer.removePass(this.ao);
   this.grade.uniforms.tDepth.value=null;
   this.ao.dispose();this.ao.ssaoMaterial.dispose();this.ao.noiseTexture?.dispose();
   this.ao=undefined;
 }
 configure(q:GraphicsQuality,w:number,h:number,mobile=false){
   this.history=false;
   this.active=q!=='low'&&this.renderer.extensions.has('EXT_color_buffer_float');
   this.high=this.active&&q==='high';
   // Allocate the three depth/occlusion targets only for High.
   if(this.high&&!this.ao){
     this.ao=new SSAOPass(this.scene,this.camera,320,200,mobile?6:12);
     this.ao.kernelRadius=5;this.ao.minDistance=.003;this.ao.maxDistance=.055;
     this.composer.insertPass(this.ao,1);
     this.grade.uniforms.tDepth.value=this.ao.normalRenderTarget.depthTexture;
   }else if(!this.high)this.releaseDepth();
   this.grade.uniforms.depthOn.value=this.high?1:0;this.grade.uniforms.bloomOn.value=this.high?1:0;
   const ratio=Math.min(1.15,this.renderer.getPixelRatio(),Math.sqrt((mobile?850000:1500000)/(w*h)));
   this.composer.setPixelRatio(ratio);this.composer.setSize(w,h);
   this.grade.uniforms.texel.value.set(1/(w*ratio),1/(h*ratio));
   this.fxaa.uniforms.resolution.value.set(1/(w*ratio),1/(h*ratio));
 }
 draw(scene:T.Scene,dt:number,time:number,focus:number,still=false,cinematic=false){
   if(!this.active){this.renderer.render(scene,this.camera);return;}
   if(this.high&&this.ao){
     const cam=this.camera,u=this.grade.uniforms;
     cam.updateMatrixWorld();
     this.current.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
     const cut=!this.history||this.previousEye.distanceTo(cam.position)>2.6||this.previousAim.angleTo(cam.quaternion)>.44;
     u.inverseVP.value.copy(this.current).invert();u.previousVP.value.copy(this.previous);
     u.shutter.value=still||cut||dt<=0?0:Math.min(.6,.008/dt);
     u.aperture.value=cinematic?5.1:2.65;
     this.previous.copy(this.current);this.previousEye.copy(cam.position);this.previousAim.copy(cam.quaternion);this.history=true;
     this.ao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix);
     this.ao.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse);
   }
   this.grade.uniforms.focus.value=focus;this.grade.uniforms.time.value=time;
   this.composer.render(dt);
 }
 dispose(){
   this.releaseDepth();
   this.grade.dispose();this.fxaa.dispose();this.output.dispose();this.composer.dispose();
 }
}
export const smooth=(t:number)=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
export const damp=(a:number,b:number,dt:number,speed=12)=>a+(b-a)*(1-Math.exp(-dt*speed));

export interface MotionState{
 dt:number;time:number;speed:number;vy:number;grounded:boolean;land:number;dodge:number;block:boolean;strike:number;attackLength:number;attackType:number;locomotion?:'climb'|'swim';sneaking?:boolean;mounted?:boolean;hit?:number;attackSerial?:number;
}
/** Blended pose targets: animation state only, never moves the physical collision root. */
export class HeroMotion{
 private gait=0;private air=0;private phase=0;private blink=0;private nextBlink=2.7;
 constructor(private body:T.Group,private arms:T.Group[],private elbows:T.Group[],private legs:T.Group[],private knees:T.Group[],private eyes:T.Group[],private brows:T.Object3D[],private mouth:T.Object3D,private scarf:T.Object3D){}
 reset(){this.gait=this.air=this.phase=this.blink=0;this.nextBlink=2.7;for(const p of [...this.arms,...this.elbows,...this.legs,...this.knees])p.rotation.set(0,0,0);this.body.rotation.set(0,0,0);this.body.scale.setScalar(1);this.body.position.y=0;}
 update(s:MotionState){
   const {dt,time,speed,vy,grounded,land,dodge,block,strike,attackLength,attackType}=s;
   this.gait=damp(this.gait,Math.min(1.32,speed/4.8),dt,10);
   this.air=damp(this.air,grounded?0:1,dt,14);
   this.phase+=dt*(5+this.gait*7.7);
   const g=this.gait,a=this.air,p=this.phase,up=T.MathUtils.clamp(vy/8,-1,1),run=Math.min(1,g);
   const attack=strike>0?T.MathUtils.clamp(1-strike/Math.max(.01,attackLength),0,1):0;
   const strikeWeight=strike>0?Math.sin(Math.PI*attack):0;
   const dodgeWeight=dodge>0?Math.sin(Math.PI*Math.min(1,dodge/.23)):0;
   const pose=(obj:T.Object3D,x:number,y:number,z:number)=>{obj.rotation.x=damp(obj.rotation.x,x,dt,19);obj.rotation.y=damp(obj.rotation.y,y,dt,19);obj.rotation.z=damp(obj.rotation.z,z,dt,19);};
   for(let i=0;i<2;i++){
     const side=i?1:-1,q=p+i*Math.PI,swing=Math.sin(q),lift=Math.max(0,Math.cos(q));
     let hip=-swing*.72*g*(1-a)+a*(i?.24:-.45)*(1-up*.30);
     let knee=lift*.74*g*(1-a)+a*(.6+.22*up);
     let shoulder=swing*.68*g*(1-a)-a*(.40+.24*up);
     let elbow=-.24-.36*lift*g-a*.36;
     let spread=side*(.16+a*.36);
     if(s.locomotion==='climb'){shoulder=-1.9+swing*.55;elbow=-.5-.4*lift;hip=-.55+swing*.55;knee=.65+.3*lift;spread=side*.22;}
     if(s.locomotion==='swim'){shoulder=-1.2+swing*.8;elbow=-.5;hip=swing*.35;knee=.27+.2*lift;spread=side*.6;}
     if(s.mounted){hip=-.60;knee=.75;shoulder=-1.0;elbow=-.48;spread=side*.26;}
     if(block&&!s.mounted){shoulder=-1.12;elbow=-.72;spread=side*.32;hip*=.35;knee=.26;}
     if(i===1&&strike>0){shoulder=-.45-1.1*strikeWeight;spread=.12-1.06*strikeWeight;elbow=-.28-.70*strikeWeight; }
     if(i===0&&strike>0){shoulder=.45*strikeWeight;spread=-.38;}
     if(dodge>0){hip+=.9*dodgeWeight;knee+=.75*dodgeWeight;shoulder=.55*dodgeWeight;}
     pose(this.legs[i],hip,0,side*(s.mounted?.42:.025));pose(this.knees[i],knee,0,0);
     pose(this.arms[i],shoulder, i===1&&strike>0?-.32*strikeWeight:0,spread);pose(this.elbows[i],elbow,0,0);
   }
   const breath=Math.sin(time*2.8)*.012;
   this.body.position.y=damp(this.body.position.y,(Math.abs(Math.sin(p))*run*.072+breath)*(1-a)+.035*a-.06*land-(s.mounted?.20:0),dt,16);
   this.body.scale.y=damp(this.body.scale.y,1+breath+a*.055-.19*land-.14*dodgeWeight,dt,17);
   this.body.scale.x=this.body.scale.z=damp(this.body.scale.x,1-.022*a+.09*land+.07*dodgeWeight,dt,17);
   pose(this.body,(s.locomotion==='swim'?-.65:s.locomotion==='climb'?-.19:0)+(-g*.075)+(block?.13:0)+dodgeWeight*.65+strikeWeight*.13+up*a*-.08,strikeWeight*(attackType>0?.44:.24),Math.sin(p)*run*.047*(1-a));
   this.scarf.rotation.z=damp(this.scarf.rotation.z, .3+Math.sin(p*.7)*.12+g*.22,dt,8);
   this.nextBlink-=dt;
   if(this.nextBlink<=0){this.blink=.16;this.nextBlink=2.8+(Math.sin(time*1.17)+1)*1.05;}
   this.blink=Math.max(0,this.blink-dt);
   const close=this.blink>0?Math.sin(this.blink/.16*Math.PI):0;
   for(let i=0;i<this.eyes.length;i++){
     this.eyes[i].scale.y=damp(this.eyes[i].scale.y,1-.94*close,dt,32);
     this.brows[i].rotation.z=damp(this.brows[i].rotation.z,(i?1:-1)*(.08+strikeWeight*.32+(block?.24:0)),dt,10);
   }
   this.mouth.scale.y=damp(this.mouth.scale.y,1+a*.65+strikeWeight*.7,dt,12);
 }
}
