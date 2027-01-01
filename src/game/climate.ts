import * as T from 'three';
import {ENVIRONMENT} from './environment.ts';
import {BIOME_ART,type Biome} from './worldArt.ts';
import type {GraphicsQuality,LightingMode} from './types';

export type WeatherKind='clear'|'rain'|'storm'|'snow'|'embers'|'dust'|'mist'|'sparkles'|'stars'|'bubbles';
type WeatherProfile={kind:WeatherKind;minimum:number;offset:number;color:number;fall:number;wind:number};
export const CLIMATE:Record<Biome,WeatherProfile>={
 forest:{kind:'rain',minimum:0,offset:0,color:0xc3e5ec,fall:8,wind:.8},
 lava:{kind:'embers',minimum:.42,offset:15,color:0xffb257,fall:-1.5,wind:1.2},
 candy:{kind:'sparkles',minimum:.14,offset:28,color:0xffe2da,fall:.5,wind:.35},
 crystal:{kind:'sparkles',minimum:.24,offset:48,color:0xb4f6ee,fall:.45,wind:.22},
 sky:{kind:'storm',minimum:0,offset:12,color:0xd2e8ff,fall:10,wind:2.5},
 castle:{kind:'rain',minimum:0,offset:33,color:0xc3dff3,fall:8,wind:.9},
 ice:{kind:'snow',minimum:.35,offset:18,color:0xf5fcff,fall:1.05,wind:.7},
 desert:{kind:'dust',minimum:.12,offset:45,color:0xf0cc91,fall:.12,wind:3.4},
 ocean:{kind:'storm',minimum:0,offset:55,color:0xaee9f4,fall:9.5,wind:2.1},
 haunted:{kind:'mist',minimum:.37,offset:24,color:0xc2d8e3,fall:-.12,wind:.45},
 prehistoric:{kind:'rain',minimum:0,offset:66,color:0xcde8d8,fall:8.5,wind:1.4},
 space:{kind:'stars',minimum:.23,offset:41,color:0xe0d5ff,fall:-.2,wind:.35},
};
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const wrap=(x:number,n:number)=>((x%n)+n)%n;
const rand=(i:number)=>{const x=Math.sin(i*127.1+78.233)*43758.5453;return x-Math.floor(x);};
export const DAY_LENGTH=360;
export const WEATHER_LENGTH=105;
export function climateAt(theme:Biome,time:number,mode:LightingMode='cycle',reduced=false){
 const t=Number.isFinite(time)?Math.max(0,time):0,p=CLIMATE[theme],base=ENVIRONMENT[theme];
 const hour=mode==='day'?11:mode==='dusk'?17.65:mode==='night'?22:wrap(9+t*24/DAY_LENGTH,24);
 const solar=(hour-6)/24*Math.PI*2,elevation=Math.sin(solar);
 // Night is still readable in a game, never pitch black.
 const day=smooth(-.24,.25,elevation),twilight=Math.exp(-Math.pow(elevation/.29,2))*(.3+.7*(1-day*.3));
 const phase=wrap(t+p.offset,WEATHER_LENGTH),event=smooth(22,36,phase)*(1-smooth(69,88,phase));
 const intensity=p.minimum+(1-p.minimum)*event;
 const wet=p.kind==='rain'||p.kind==='storm',overcast=wet?intensity*.72:p.kind==='snow'?intensity*.38:p.kind==='dust'||p.kind==='mist'?intensity*.26:0;
 // One gradual, low-amplitude glow in a storm, not a screen strobe.
 const pulse=p.kind==='storm'&&!reduced?Math.pow(Math.max(0,Math.cos((phase-52)*.42)),16)*smooth(.75,.98,event)*.19:0;
 const weather=intensity>.19?p.kind:'clear';
 return {hour,day,twilight,elevation,weather,intensity,overcast,pulse,wind:p.wind*(.45+intensity*.55),fog:base.fog*(1+overcast*1.2+(p.kind==='mist'?intensity*.6:0)),
  label:weather==='clear'?'Clear':weather==='storm'?'Thunderstorm':weather==='rain'?'Rain':weather==='snow'?'Snowfall':weather==='embers'?'Embers':weather==='dust'?'Dust wind':weather==='mist'?'Silver mist':weather==='stars'?'Stardust':theme==='crystal'?'Crystal shimmer':'Sugar dust',
  sun:base.sun*(.24+.76*day)*(1-overcast*.35)+pulse,ambient:(.78+.55*day)*(1-overcast*.12)+pulse*.3,rim:(.64+.47*day)*(1-overcast*.21),
  exposure:base.exposure*(.94+.06*day)};
}
export function formatWorldTime(hour:number){const mins=Math.floor(wrap(hour,24)*60);return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');}
export const qualityClimate=(q:GraphicsQuality)=>q==='low'?{particles:0,reflections:false,shadow:0,radius:24}:q==='medium'?{particles:220,reflections:true,shadow:1024,radius:22}:{particles:540,reflections:true,shadow:2048,radius:22};
const color=(v:number)=>new T.Color(v);
const MAX_PARTICLES=540;
const SKY_VERTEX=`varying vec3 vDirection;
void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SKY_FRAGMENT=`varying vec3 vDirection;
uniform vec3 skyTop,skyHorizon,solarDirection,moonDirection;
uniform float dayAmount,cloudCover,twilight,time,starsEnabled;
float starHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
void main(){
 vec3 d=normalize(vDirection);
 float elevation=max(0.,d.y);
 vec3 c=mix(skyHorizon,skyTop,smoothstep(0.,.8,elevation));
 float s=max(0.,dot(d,solarDirection)),m=max(0.,dot(d,moonDirection));
 c+=vec3(1.,.66,.31)*(pow(s,16.)*.22+smoothstep(.9984,.9994,s)*1.2)*dayAmount*(1.-cloudCover);
 c+=vec3(.56,.67,.93)*(pow(m,42.)*.12+smoothstep(.9987,.99955,m)*.62)*(1.-dayAmount)*(1.-cloudCover*.65);
 vec3 cell=floor(d*220.);float star=step(.9981,starHash(cell));
 vec3 local=fract(d*220.)-.5;star*=1.-smoothstep(.12,.48,length(local));
 c+=vec3(.81,.87,1.)*star*(1.-dayAmount)*smoothstep(.03,.25,elevation)*starsEnabled*(1.-cloudCover);
 c=mix(c,c*vec3(.67,.73,.82),cloudCover*.36);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** One atmosphere system for every biome. It only changes rendering, never
 * collider positions, enemies, collectibles, missions, or saved progress. */
export class WorldClimate{
 private portrait=0;
 private edge=new T.Vector3(-11,12,-12);
 private edgeAim=new T.Vector3();
 private peach=new T.Color(0xffdcb3);
 private steel=new T.Color(0xa4caff);
 private skyGeometry=new T.SphereGeometry(165,32,18);
 private skyMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{
  skyTop:{value:color(ENVIRONMENT.forest.sky)},skyHorizon:{value:color(ENVIRONMENT.forest.horizon)},solarDirection:{value:new T.Vector3(-.6,.8,.2)},moonDirection:{value:new T.Vector3(.6,.8,-.2)},
  dayAmount:{value:1},cloudCover:{value:0},twilight:{value:0},time:{value:0},starsEnabled:{value:1}
 },vertexShader:SKY_VERTEX,fragmentShader:SKY_FRAGMENT});
 readonly sky=new T.Mesh(this.skyGeometry,this.skyMaterial);
 private geo=new T.BufferGeometry();
 private rainGeo=new T.BufferGeometry();
 private particles=new Float32Array(MAX_PARTICLES*3);
 private drops=new Float32Array(MAX_PARTICLES*6);
 private seeds=Array.from({length:MAX_PARTICLES},(_,i)=>[rand(i*7+1),rand(i*7+4),rand(i*7+6)]);
 private pointMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tint:{value:new T.Color()},opacity:{value:0},size:{value:4},snow:{value:0},clock:{value:0}},vertexShader:`uniform float size;uniform float snow;attribute float flake;varying float fade;varying float grain;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;grain=flake;gl_PointSize=clamp(size*70./max(1.,-v.z)*mix(1.,.55+flake*1.25,snow),1.,mix(17.,26.,snow));fade=smoothstep(1.,3.,-v.z)*(1.-smoothstep(24.,42.,-v.z));}`,fragmentShader:`uniform vec3 tint;uniform float opacity;uniform float snow;uniform float clock;varying float fade;varying float grain;
 void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float a=atan(p.y,p.x)+grain*6.283+clock*(grain-.5)*1.2;
 float ray=abs(sin(a*3.));float stem=1.-smoothstep(.10,.29,ray);
 float forks=(1.-smoothstep(.10,.26,abs(sin(a*6.))))*smoothstep(.18,.26,r)*(1.-smoothstep(.34,.43,r));
 float crystal=max(1.-smoothstep(.055,.13,r),max(stem*(1.-smoothstep(.39,.49,r)),forks));
 float puff=1.-smoothstep(.08,.48,r);
 float alpha=mix(puff,mix(crystal,puff,step(.47,grain)*.85),snow)*opacity*fade;gl_FragColor=vec4(tint,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 private lineMaterial=new T.LineBasicMaterial({transparent:true,depthWrite:false,opacity:0,color:0xd5ecf3});
 readonly points=new T.Points(this.geo,this.pointMaterial);
 readonly rain=new T.LineSegments(this.rainGeo,this.lineMaterial);
 private q:GraphicsQuality='medium';
 private lastSize=0;
 private tmp=new T.Vector3();private moon=new T.Vector3();private top=new T.Color();private horizon=new T.Color();private lightColor=new T.Color();private fillColor=new T.Color();private nightSky=color(0x24365a);private nightHorizon=color(0x61738c);private duskColor=color(0xf9ae78);private moonColor=color(0x9bbcff);private groundColor=new T.Color();
 private lastTheme?:Biome;
 private initialized=false;
 private reflectionSupport=false;
 private lightRight=new T.Vector3();
 private lightUp=new T.Vector3();
 private disposed=false;
 constructor(private scene:T.Scene,private key:T.DirectionalLight,private rim:T.DirectionalLight,private hemi:T.HemisphereLight,private renderer:T.WebGLRenderer,private skyTexture:(theme:Biome)=>T.Texture){
  this.sky.frustumCulled=false;this.sky.renderOrder=-1000;this.sky.name='Living sky';
  this.geo.setAttribute('flake',new T.BufferAttribute(Float32Array.from(this.seeds,s=>s[0]),1));
  this.geo.setAttribute('position',new T.BufferAttribute(this.particles,3).setUsage(T.DynamicDrawUsage));
  this.rainGeo.setAttribute('position',new T.BufferAttribute(this.drops,3).setUsage(T.DynamicDrawUsage));
  this.points.frustumCulled=false;this.rain.frustumCulled=false;this.points.renderOrder=3;this.rain.renderOrder=3;
  scene.add(this.sky,this.points,this.rain);
 }
 configure(q:GraphicsQuality,mobile=false){
  this.q=q;const quality=qualityClimate(q);this.reflectionSupport=quality.reflections&&this.renderer.extensions.has('EXT_color_buffer_float');
  this.sky.visible=q!=='low';this.lastTheme=undefined;
  this.geo.setDrawRange(0,quality.particles);this.rainGeo.setDrawRange(0,quality.particles*2);
  this.renderer.shadowMap.enabled=q!=='low';
  if(mobile)quality.shadow=Math.min(1024,quality.shadow);
  if(!quality.shadow){
   this.key.shadow.map?.dispose();this.key.shadow.map=null;this.lastSize=0;
  }else if(this.lastSize!==quality.shadow){
   this.lastSize=quality.shadow;this.key.shadow.map?.dispose();this.key.shadow.map=null;this.key.shadow.mapSize.set(quality.shadow,quality.shadow);
  }
  const camera=this.key.shadow.camera,r=quality.radius;
  Object.assign(camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:80});camera.updateProjectionMatrix();
  if(!this.reflectionSupport)this.scene.environment=null;
 }
 update(theme:Biome,t:number,mode:LightingMode,center:T.Vector3,camera:T.PerspectiveCamera,reduced:boolean,dt=1/60,indoors=false,shot?:'guide'|'hero'|'boss'|'vista'){
  if(this.disposed)return;
  const c=climateAt(theme,t,mode,reduced),p=ENVIRONMENT[theme],w=CLIMATE[theme],quality=qualityClimate(this.q);
  const blend=this.initialized?1-Math.exp(-Math.max(0,dt)*3.8):1;this.initialized=true;
  const nightBias=theme==='space'||theme==='haunted'?.36:0;
  const day=c.day*(1-nightBias);
  this.top.setHex(p.sky).lerp(this.nightSky,(1-day)*.77).lerp(this.duskColor,c.twilight*.17);
  this.horizon.setHex(p.horizon).lerp(this.nightHorizon,(1-day)*.73).lerp(this.duskColor,c.twilight*.21);
  this.lightColor.setHex(p.key).lerp(this.moonColor,1-day).lerp(this.duskColor,c.twilight*.35);
  this.fillColor.setHex(p.fill).lerp(this.moonColor,(1-day)*.67);
  // Reuse the existing lights on mobile. Blend back to the live outdoor
  // clock when leaving the chamber, without changing the chosen time mode.
  if(indoors){
   this.lightColor.setHex(0xffda99);
   this.fillColor.setHex(0xffefd9);
   c.sun=2.05;c.ambient=2.15;c.rim=1.1;c.exposure=1.22;c.fog=.003;
  }
  // Roll the existing fill around the subject without adding a shadow pass.
  const close=!reduced&&shot!==undefined&&shot!=='vista';
  this.portrait=T.MathUtils.lerp(this.portrait,close?1:0,blend);
  const strength=this.portrait;
  this.lightColor.lerp(this.peach,.28*strength);
  this.fillColor.lerp(this.steel,.46*strength);
  c.rim+=strength*(shot==='boss'?.97:.64);
  c.ambient+=strength*(.20+.18*(1-day));
  c.exposure*=1+.04*strength;
  this.key.color.lerp(this.lightColor,blend);this.key.intensity=T.MathUtils.lerp(this.key.intensity,c.sun,blend);
  this.rim.color.lerp(this.fillColor,blend);this.rim.intensity=T.MathUtils.lerp(this.rim.intensity,c.rim,blend);
  this.hemi.color.lerp(this.fillColor,blend);this.groundColor.setHex(BIOME_ART[theme].ground).multiplyScalar(.64+.36*day);if(indoors)this.groundColor.setHex(0xbf9182);this.hemi.groundColor.lerp(this.groundColor,blend);this.hemi.intensity=T.MathUtils.lerp(this.hemi.intensity,c.ambient,blend);
  const angle=(c.hour-12)*Math.PI/12;
  // Light follows the local player, while direction changes only with the world clock.
  this.tmp.set(Math.sin(angle+.61)*.72,Math.max(.36,Math.abs(c.elevation)*.80+.24),Math.cos(angle+.61)*.72).normalize();
  this.key.target.position.set(center.x,Math.max(0,center.y*.3),center.z);
  // Snap only the two axes projected onto the shadow atlas. Sub-texel
  // camera movements otherwise cause the edges of leaves to sparkle.
  if(this.lastSize){
   const step=2*quality.radius/this.lastSize;
   const target=this.key.target.position;
   const right=this.lightRight.set(this.tmp.z,0,-this.tmp.x).normalize();
   const up=this.lightUp.crossVectors(this.tmp,right);
   const x=target.dot(right),y=target.dot(up);
   const dx=Math.round(x/step)*step-x,dy=Math.round(y/step)*step-y;
   const atlas=this.key.shadow.camera,r=quality.radius;
   atlas.left=dx-r;atlas.right=dx+r;atlas.top=dy+r;atlas.bottom=dy-r;
   atlas.updateProjectionMatrix();
  }
  this.key.position.copy(this.key.target.position).addScaledVector(this.tmp,28);this.key.target.updateMatrixWorld();
  this.edgeAim.set(-11,12,-12);
  if(close){
    const x=camera.position.x-center.x,z=camera.position.z-center.z;
    const dist=Math.max(.01,Math.hypot(x,z));
    this.edgeAim.set((-14*x+9*z)/dist,8,(-14*z-9*x)/dist);
  }
  this.edge.lerp(this.edgeAim,blend);
  this.rim.position.copy(this.edge).add(this.key.target.position);this.rim.target.position.copy(this.key.target.position);this.rim.target.updateMatrixWorld();
  const fog=this.scene.fog;if(fog instanceof T.FogExp2){fog.color.lerp(this.horizon,blend);fog.density=T.MathUtils.lerp(fog.density,c.fog,blend);}
  this.renderer.toneMappingExposure=T.MathUtils.lerp(this.renderer.toneMappingExposure,c.exposure,blend);
  this.scene.background=this.scene.background instanceof T.Color?this.scene.background:new T.Color();(this.scene.background as T.Color).lerp(this.horizon,blend);
  if(this.lastTheme!==theme){this.lastTheme=theme;if(this.reflectionSupport)this.scene.environment=this.skyTexture(theme);}
  this.scene.environmentIntensity=.22+.26*day;this.scene.environmentRotation.y=angle*.3;
  this.sky.position.copy(camera.position);this.skyMaterial.uniforms.skyTop.value.lerp(this.top,blend);this.skyMaterial.uniforms.skyHorizon.value.lerp(this.horizon,blend);
  this.skyMaterial.uniforms.solarDirection.value.copy(this.tmp);this.moon.copy(this.tmp);this.moon.x*=-1;this.moon.z*=-1;this.skyMaterial.uniforms.moonDirection.value.copy(this.moon);
  this.skyMaterial.uniforms.dayAmount.value=T.MathUtils.lerp(this.skyMaterial.uniforms.dayAmount.value,day,blend);this.skyMaterial.uniforms.cloudCover.value=T.MathUtils.lerp(this.skyMaterial.uniforms.cloudCover.value,c.overcast,blend);this.skyMaterial.uniforms.twilight.value=c.twilight;this.skyMaterial.uniforms.time.value=t;this.skyMaterial.uniforms.starsEnabled.value=theme==='space'?1.7:1;
  const snow=w.kind==='snow',budget=snow?Math.max(120,quality.particles):quality.particles;
  const precip=!indoors&&c.weather!=='clear'&&budget>0;
  const wet=w.kind==='rain'||w.kind==='storm';
  this.points.visible=precip&&!wet;this.rain.visible=precip&&wet;
  if(precip){
   const wind=c.wind*(reduced?.28:1),speed=t*(reduced?.45:1),count=Math.min(budget,Math.ceil(budget*(snow?.63+c.intensity*.37:c.intensity)));
   const spread=snow?15:20,high=snow?11:15;
   for(let i=0;i<count;i++){
    const [sx,sy,sz]=this.seeds[i],x=wrap(sx*spread+speed*wind,spread)-spread/2+center.x,z=wrap(sz*spread+speed*wind*.37,spread)-spread/2+center.z,y=wrap(sy*high-speed*w.fall*(snow?.45+sz*.45:1),high)+center.y-1;
    if(wet){const j=i*6,len=.48+.30*sy;this.drops[j]=x;this.drops[j+1]=y;this.drops[j+2]=z;this.drops[j+3]=x-wind*.035;this.drops[j+4]=y+len;this.drops[j+5]=z-wind*.013;}
    else{const j=i*3;this.particles[j]=x+Math.sin(speed*(snow?.8+sx*.45:.8)+i)*(snow?.65:.14);this.particles[j+1]=y;this.particles[j+2]=z+(snow?Math.cos(speed*.77+i)*.46:0);}
   }
   if(wet){this.rainGeo.setDrawRange(0,count*2);this.rainGeo.attributes.position.needsUpdate=true;this.lineMaterial.color.setHex(w.color);this.lineMaterial.opacity=.25+c.intensity*.36;}
   else{this.geo.setDrawRange(0,count);this.geo.attributes.position.needsUpdate=true;this.pointMaterial.uniforms.tint.value.setHex(w.color);this.pointMaterial.uniforms.snow.value=snow?1:0;this.pointMaterial.uniforms.clock.value=speed;this.pointMaterial.uniforms.opacity.value=snow?.75+c.intensity*.22:.24+c.intensity*.44;this.pointMaterial.uniforms.size.value=snow?3.8:w.kind==='mist'?8:w.kind==='dust'?2.5:1.3;}
  }
 }
 dispose(){this.disposed=true;this.sky.removeFromParent();this.points.removeFromParent();this.rain.removeFromParent();this.scene.environment=null;this.geo.dispose();this.rainGeo.dispose();this.skyGeometry.dispose();this.skyMaterial.dispose();this.pointMaterial.dispose();this.lineMaterial.dispose();}
}
