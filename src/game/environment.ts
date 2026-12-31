import {applyFlowFinish,riverGeometry,type FlowKind} from './water.ts';
import {markSolid} from './collision.ts';
import * as T from 'three';
import type { WorldArt, Biome } from './worldArt';
import { applyClayFinish } from './clayFinish.ts';

export type TerrainSurface={x:number;z:number;h:number;r:number;rz:number;shape?:'box'|'ellipse';effect?:string};
type Palette={top:number;edge:number;rock:number;deep:number;accent:number;sky:number;horizon:number;sea:number;fog:number;key:number;fill:number;sun:number;exposure:number};
export const ENVIRONMENT:Record<Biome,Palette>={
 forest:{top:0x82b957,edge:0x588f48,rock:0x996b49,deep:0x624b37,accent:0xe9c87d,sky:0x80bfcf,horizon:0xf6d9b1,sea:0x65b8ae,fog:.012,key:0xffe1ac,fill:0xc6e5ed,sun:2.9,exposure:1.12},
 lava:{top:0x67606a,edge:0x9b5743,rock:0x513849,deep:0x392c3a,accent:0xffa63e,sky:0x66516e,horizon:0xf4b477,sea:0xe8612b,fog:.017,key:0xffb76d,fill:0x9fa8de,sun:3.1,exposure:1.12},
 candy:{top:0xe8a3bc,edge:0xf8decf,rock:0xb7718d,deep:0x975b84,accent:0x91ded2,sky:0xdba4d2,horizon:0xffeadd,sea:0x8ccdd1,fog:.011,key:0xffe0c0,fill:0xdec7ff,sun:2.8,exposure:1.12},
 crystal:{top:0x8881b7,edge:0xadd6d8,rock:0x5f528e,deep:0x393450,accent:0x82ebd9,sky:0x514f8f,horizon:0xbcabdd,sea:0x606da9,fog:.021,key:0xcce8ff,fill:0xb8a4ff,sun:2.8,exposure:1.15},
 sky:{top:0xf3eedc,edge:0xc9e5ee,rock:0x99bdcf,deep:0x739bb8,accent:0xf0ba57,sky:0x7ebde4,horizon:0xffe9ce,sea:0xb6d7e6,fog:.010,key:0xffe5bc,fill:0xcbe7ff,sun:2.9,exposure:1.1},
 castle:{top:0xc8b18a,edge:0xd8c4a3,rock:0x95796c,deep:0x5e5964,accent:0xe4b74f,sky:0x87b8d0,horizon:0xffd8ab,sea:0x79aaa5,fog:.011,key:0xffdbad,fill:0xc1d9ef,sun:3,exposure:1.13},
 ice:{top:0xe3f0eb,edge:0xaad8e3,rock:0x769fbc,deep:0x486b9f,accent:0x9de7de,sky:0x8aafe1,horizon:0xe8f2f4,sea:0x78aacd,fog:.016,key:0xe9f6ff,fill:0xb7c7ff,sun:2.8,exposure:1.17},
 desert:{top:0xe4ba7f,edge:0xf6d49a,rock:0xb58051,deep:0x835c4b,accent:0x4d9a88,sky:0x8dbecb,horizon:0xffd5a2,sea:0xcba278,fog:.015,key:0xffdb9d,fill:0xc1ddea,sun:3.1,exposure:1.12},
 ocean:{top:0x94c9aa,edge:0xf2d4a8,rock:0x629b9b,deep:0x367781,accent:0xf09e85,sky:0x5296bd,horizon:0xb9ebe1,sea:0x439bb6,fog:.017,key:0xc8f6e2,fill:0x94cde9,sun:2.8,exposure:1.15},
 haunted:{top:0x858d71,edge:0x6d7980,rock:0x57576b,deep:0x38394d,accent:0xf5bf69,sky:0x333b61,horizon:0x888cae,sea:0x4b6674,fog:.019,key:0xc8d9ff,fill:0xb0a1df,sun:2.25,exposure:1.15},
 prehistoric:{top:0x8cb257,edge:0x588c46,rock:0xab8658,deep:0x635542,accent:0xf3bd67,sky:0x8ec7c4,horizon:0xf3dfac,sea:0x73a9a0,fog:.014,key:0xffdeaa,fill:0xc6e2bf,sun:3,exposure:1.12},
 space:{top:0x9b91be,edge:0x797fae,rock:0x625d8b,deep:0x383851,accent:0x7ee4d8,sky:0x202646,horizon:0x66577c,sea:0x484d76,fog:.013,key:0xc4d2ff,fill:0xf2abd9,sun:2.6,exposure:1.16},
};
const smooth=(x:number)=>x*x*(3-2*x);
function hash(n:number){const v=Math.sin(n*127.1+41.77)*43758.5453;return v-Math.floor(v);}
function shade(c:number,n:number){return new T.Color(c).multiplyScalar(n);}
/** A rounded hand-cut terrain chunk. Top vertices preserve the actual floor height and
 * full collider footprint; irregularity is restricted to the sides below y=0. */
export function terrainGeometry(f:TerrainSurface,theme:Biome,seed:number,segments=64){
 const style=ENVIRONMENT[theme],depth=Math.max(.86,f.h+.86),n=segments;
 const pos:number[]=[],colors:number[]=[],index:number[]=[];
 const rings:[number,number,number][]=[
  [0,0,style.top],[.54,0,style.top],[.88,0,style.top],[1,0,style.top],
  [1.015,-.12,style.edge],[.99,-.28,style.edge],[.975,-.40,style.rock],
  [.95,-depth*.65,style.rock],[.83,-depth*.84,style.deep],[.68,-depth,style.deep]
 ];
 for(let k=0;k<rings.length;k++){
  const [r,y,color]=rings[k];
  for(let i=0;i<n;i++){
   const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a),div=f.shape==='box'?Math.max(Math.abs(c),Math.abs(s)):1;
   const rough=k>=4?(.022*Math.sin(a*5+seed*.5)+.016*Math.sin(a*9-seed))*(k===4?.7:1):0;
   const vertY=k>=5?y+Math.sin(a*3+seed)*.027*Math.min(depth,2):y;
   pos.push(c/div*(r+rough)*f.r,vertY,s/div*(r+rough)*f.rz);
   const brightness=1+.085*(hash(i*3.7+k*.45+seed)-.5)+(k<4?.04*Math.sin(a*2+seed):0);
   const tint=shade(color,brightness);colors.push(tint.r,tint.g,tint.b);
  }
 }
 for(let k=0;k<rings.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n,c=a+n,d=b+n;if(k===0)index.push(a,d,c);else index.push(a,b,c,b,d,c);}
 const bottom=pos.length/3;pos.push(0,-depth,0);const bottomTint=shade(style.deep,.94);colors.push(bottomTint.r,bottomTint.g,bottomTint.b);
 for(let i=0;i<n;i++)index.push(bottom,(rings.length-1)*n+i,(rings.length-1)*n+(i+1)%n);
 // Top and lower surfaces use opposite orientation; the top must face +Y.
 // Ring winding around the XZ plane yields +Y for (inner,nextOuter,outer).
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(index);
 geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}

type Animation={root:T.Object3D;tick:(t:number)=>void};
const tempColor=new T.Color();
export class EnvironmentArt{
 private states=new WeakMap<T.Object3D,Animation[]>();
 private terrainCount=new WeakMap<T.Object3D,number>();
 readonly terrainMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0});
 private glowMaterials=new Map<number,T.MeshStandardMaterial>();
 private flowMaterials=new Map<string,T.MeshStandardMaterial>();
 private windStrength=1;
 private skyTextures=new Map<Biome,T.DataTexture>();
 private art:WorldArt;
 private low:boolean;
 constructor(art:WorldArt,low=false){this.art=art;this.low=low;applyClayFinish(this.terrainMat);}
 terrain(root:T.Object3D,f:TerrainSurface,theme:Biome,index:number){
  // Adjacent floor colliders may intentionally overlap at the same height.
  // Tiny render-only staggering prevents their coplanar caps from z-fighting.
  const slot=this.terrainCount.get(root)||0;this.terrainCount.set(root,slot+1);
  const g=this.art.group(root,f.x,f.h-slot*.003,f.z),geo=terrainGeometry(f,theme,index,this.low?32:64),m=new T.Mesh(geo,this.terrainMat);
  m.castShadow=true;m.receiveShadow=true;g.add(m);return g;
 }
 private anim(root:T.Object3D,o:T.Object3D,tick:(t:number)=>void){const list=this.states.get(root)||[];list.push({root:o,tick});this.states.set(root,list);}
 animated(root:T.Object3D){return (this.states.get(root)||[]).map(a=>a.root);}
 update(root:T.Object3D|null,t:number,wind=1){
  if(!root)return;this.windStrength=wind;
  for(const a of this.states.get(root)||[])a.tick(t);
  // First level keeps its decor in a dedicated batchable child root.
  for(const child of root.children)if(child.visible)for(const a of this.states.get(child)||[])a.tick(t);
 }
 release(root:T.Object3D){this.states.delete(root);this.terrainCount.delete(root);}
 get materials(){return [this.terrainMat,...this.glowMaterials.values(),...this.flowMaterials.values()];}
 private fluid(kind:FlowKind,c:number,plane:'xy'|'xz',fall=false){
  const key=kind+':'+c+':'+plane+':'+fall;
  let m=this.flowMaterials.get(key);if(!m){
   m=new T.MeshStandardMaterial({color:c,roughness:kind==='lava'?.58:.30,metalness:0,side:T.DoubleSide,envMapIntensity:1});
   applyFlowFinish(m,kind,plane,fall?'fall':'surface');this.flowMaterials.set(key,m);
  }return m;
 }
 /** Shallow surface streams trace the existing heightfield (walkable decorative water). */
 river(root:T.Object3D,points:[number,number][],theme:Biome,height:(x:number,z:number)=>number){
  const bankGeo=riverGeometry(points,1.55,(x,z)=>height(x,z)-.012),waterGeo=riverGeometry(points,1.05,height);
  const bank=new T.Mesh(bankGeo,this.art.mat(theme==='ocean'?0xd8c69c:0xb3a77b));bank.receiveShadow=true;root.add(bank);
  const water=new T.Mesh(waterGeo,this.fluid('water',theme==='ocean'?0x4ca4ba:0x5db8b5,'xz'));water.name='Shallow clay stream';water.receiveShadow=true;root.add(water);
  return water;
 }
 private glow(c:number){let m=this.glowMaterials.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.42,roughness:.55});this.glowMaterials.set(c,m);}return m;}
 /** Local gradient sky, no remote textures. A small equirectangular panorama has no seams. */
 sky(theme:Biome){
  const existing=this.skyTextures.get(theme);if(existing)return existing;
  const p=ENVIRONMENT[theme],w=256,h=128,data=new Uint8Array(w*h*4),top=new T.Color(p.sky),horizon=new T.Color(p.horizon);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const elevation=Math.sin((y/(h-1)-.5)*Math.PI);
    const blend=smooth(Math.min(1,Math.abs(elevation)*1.55));
    tempColor.copy(horizon).lerp(top,blend*(elevation>0?1:.63));
    if(theme==='space'||theme==='haunted'){
      const star=hash(x+y*w);
      if(elevation>.04&&star>.997)tempColor.lerp(new T.Color(0xfff1c4),.75);
    }else{
      // One warm sun patch rather than perfectly flat sky.
      const dx=Math.min(Math.abs(x-174),w-Math.abs(x-174))/w,dy=(y-96)/h;
      const spot=Math.exp(-(dx*dx+dy*dy)*58)*.22;tempColor.lerp(new T.Color(0xfff1cb),spot);
    }
    const offset=(y*w+x)*4;data[offset]=Math.round(T.MathUtils.clamp(tempColor.r,0,1)*255);data[offset+1]=Math.round(T.MathUtils.clamp(tempColor.g,0,1)*255);data[offset+2]=Math.round(T.MathUtils.clamp(tempColor.b,0,1)*255);data[offset+3]=255;
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.LinearSRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;this.skyTextures.set(theme,tex);return tex;
 }
 private plant(g:T.Object3D,x:number,z:number,s=.65,color=0x537d42,flower=0xf6bb61,windRoot?:T.Object3D){
  const a=this.art,p=a.group(g,x,0,z);p.scale.setScalar(s);
  for(let j=0;j<3;j++){const leaf=a.ball(p,color,(j-1)*.15,.28,0,.115,.33,.057);leaf.rotation.z=(1-j)*.56;}
  a.branch(p,color,[0,.05,0],[.045,.55,0],.039);
  for(let i=0;i<5;i++){const q=i*Math.PI*2/5; a.ball(p,flower,Math.cos(q)*.12,.57,Math.sin(q)*.12,.09,.04,.078);}
  a.ball(p,0xf6d67e,0,.61,0,.075,.055,.075);if(windRoot&&!this.low)this.anim(windRoot,p,t=>{p.rotation.z=Math.sin(t*1.65+x*2+z)*.08*this.windStrength;p.rotation.x=Math.cos(t*1.21+z)*.035*this.windStrength;});return p;
 }
 /** Small pressed-clay foliage, decorative and below collision height. */
 foliagePatch(root:T.Object3D,x:number,y:number,z:number,index:number,theme:Biome){
  const g=this.art.group(root,x,y,z),a=this.art;
  const tones=theme==='prehistoric'?[0x547a42,0xe8c374]:[0x4d8646,0xef9d68];
  a.ball(g,0x71934c,0,.006,0,.38,.025,.30);
  for(let j=0;j<3;j++){const q=j*2.399+index;this.plant(g,Math.cos(q)*.23,Math.sin(q)*.19,.37+.13*hash(index+j),tones[0],j%2?tones[1]:0xf1d78b,index%4===0&&j===0?root:undefined);}
 }
 private pine(g:T.Object3D,s=1,ice=false){
  const a=this.art;g.scale.setScalar(s);a.branch(g,0x826449,[0,0,0],[.08,2.1,0],.14);
  for(let i=0;i<4;i++){const m=a.taper(g,ice?0x84b5bd:0x4b8054,0,.68+i*.46,0,.74-i*.14,.48,.65-i*.12);m.rotation.z=(i%2?.055:-.04);
    if(ice)a.taper(g,0xe8f3f1,.01,.82+i*.46,0,.67-i*.14,.36,.59-i*.12);}
  a.taper(g,ice?0xf0f8f4:0x659b54,0,2.48,0,.16,.32,.16);
 }
 private tree(g:T.Object3D,s=1,ancient=false,windRoot?:T.Object3D){
  const a=this.art;g.scale.setScalar(s);const bark=ancient?0x795c46:0x8b6041;
  a.branch(g,bark,[0,0,0],[-.16,1.4,.05],.28);
  for(let j=0;j<5;j++){const q=j*1.257;a.branch(g,bark,[0,.19,0],[Math.cos(q)*.58,.02,Math.sin(q)*.58],.12);}
  const canopy=a.group(g,0,1.88,0);
  for(let i=0;i<5;i++){const q=i*2.4;a.branch(g,bark,[-.1,.83,0],[Math.cos(q)*.65,1.85+(i%2)*.34,Math.sin(q)*.47],.10);
   a.ball(canopy,i%2?0x759a4a:0x467c48,Math.cos(q)*.52,(i%2)*.31,Math.sin(q)*.50,.68,.57,.60);}
  a.ball(canopy,0x8ab75b,-.13,.61,-.15,.64,.60,.60);
  if(windRoot&&!this.low)this.anim(windRoot,canopy,t=>{canopy.rotation.z=Math.sin(t*1.1+g.position.x*.31)*.045*this.windStrength;canopy.rotation.x=Math.cos(t*.88+g.position.z*.3)*.032*this.windStrength;});
  if(ancient)for(let j=0;j<5;j++){const q=j*1.25;a.branch(g,0x598152,[Math.cos(q)*.58,1.74,Math.sin(q)*.6],[Math.cos(q)*.7,.65+hash(j)*.35,Math.sin(q)*.65],.045);}
 }
 private lantern(g:T.Object3D,c=0xf6c276){
  const a=this.art;a.branch(g,0x604d48,[0,0,0],[0,1.28,0],.06);
  a.branch(g,0x604d48,[0,1.24,0],[.27,1.34,0],.06);
  a.ball(g,this.glow(c),.26,1.1,0,.14,.22,.14);a.cube(g,0x604d48,.26,1.34,0,.18,.06,.18);a.cube(g,0x604d48,.26,.9,0,.15,.045,.15);
 }
 private arch(g:T.Object3D,color=0xd0af82,roof=false){
  const a=this.art;
  for(const side of [-1,1]){for(let j=0;j<4;j++)a.cube(g,j%2?color:0xbda18a,side*.72,.22+j*.41,0,.25,.20,.30);
    a.cube(g,color,side*.72,.08,0,.34,.075,.36);}
  for(let j=0;j<=8;j++){const q=j*Math.PI/8,m=a.cube(g,color,Math.cos(q)*.73,1.48+Math.sin(q)*.72,0,.225,.19,.30);m.rotation.z=q+Math.PI/2;}
  if(roof){a.cube(g,0x805f6a,0,2.34,0,1.02,.11,.45);for(let j=-2;j<=2;j++)a.cube(g,color,j*.39,2.57,0,.13,.17,.26);}
 }
 private castle(g:T.Object3D,variant:number){
  const a=this.art,stone=0xc5a286,roof=variant%2?0x437e88:0xa25c55;
  const tower=(x:number,z:number,h:number,r:number)=>{
   a.drum(g,stone,x,h*.50,z,r,h*.50,r);a.drum(g,0xd8ba93,x,h,z,r*1.13,.12);
   for(let j=0;j<5;j++){const q=j*Math.PI*2/5;a.cube(g,stone,x+Math.cos(q)*r*.86,h+.20,z+Math.sin(q)*r*.86,.13,.22,.14);}
   for(let j=0;j<3;j++){a.ball(g,0x557d83,x,h*.42+j*.41,z+r*.95,.12,.17,.04);a.cube(g,0xe0c09b,x,h*.39+j*.41,z+r*1.01,.17,.035,.04);}
   a.taper(g,roof,x,h+.56,z,r*1.07,.57,r*1.04);a.ball(g,0xe9bb57,x,h+1.12,z,.08);
  };
  tower(-.78,.11,1.85,.37);tower(.79,.06,2.24,.43);
  a.cube(g,stone,0,.64,-.10,.76,.64,.45);a.ball(g,0x63534a,0,.39,.36,.28,.37,.045);
  for(let j=-2;j<=2;j++)a.cube(g,stone,j*.30,1.41,.18,.105,.14,.13);
  for(let j=0;j<5;j++)a.cube(g,0x9f785e,(j-2)*.092,.32,.41,.025,.23,.019);
 }
 private market(g:T.Object3D,variant:number){
  const a=this.art,roof=variant%2?0x597f83:0xb95f57;
  a.cube(g,0x966c4b,0,.17,0,.64,.17,.42);
  for(const x of [-.54,.54])for(const z of [-.28,.28])a.branch(g,0x73503e,[x,.22,z],[x,1.18,z],.052);
  for(let j=-2;j<=2;j++){const p=a.cube(g,j%2?0xf3dfae:roof,j*.26,1.19,0,.14,.075,.49);p.rotation.x=.12;}
  for(let i=0;i<4;i++){a.ball(g,i%2?0xc75d4b:0x709d50,(i-1.5)*.25,.49,.16,.12);}
  a.cube(g,0xab7951,0,.43,0,.61,.075,.42);
 }
 private waterfall(root:T.Object3D,g:T.Object3D,x:number,z:number,h:number,theme:Biome){
  if(h<.55)return;
  const a=this.art,flow=a.group(g,x,-.13,z),isLava=theme==='lava',c=isLava?0xff8c37:theme==='ice'?0x9bdce9:0x82dcd6,drop=Math.min(h+.65,2.7);
  // Sculpted stream at the outside edge, below jumping surface.
  const stream=a.ball(flow,this.fluid(isLava?'lava':theme==='ice'?'ice':'water',c,'xy',true),0,-drop*.44,0,.30,drop*.55,.12);stream.castShadow=false;
  const streaks:T.Mesh[]=[];
  for(let i=0;i<(this.low?3:5);i++){const m=a.ball(flow,isLava?0xffd175:0xd6f5e5,(i-2)*.1,-i*.16,.09,.033,.19,.025);m.castShadow=false;streaks.push(m);}
  const foam:T.Mesh[]=[];
  for(let i=0;i<5;i++){const m=a.ball(flow,isLava?0xef8f32:0xd1eee2,(i-2)*.13,-drop+.08,.13,.15,.055,.13);m.castShadow=false;foam.push(m);}
  this.anim(root,flow,t=>{for(let i=0;i<streaks.length;i++)streaks[i].position.y=-((t*1.3+i*.21)%1)*drop;
   for(let i=0;i<foam.length;i++){foam[i].scale.x=.15*(1+.28*Math.sin(t*3+i));foam[i].scale.z=.13*(1+.22*Math.cos(t*3+i));}
  });
 }
 /** Unique architecture/plant kit, chosen by the island's role rather than a repeated landmark. */
 feature(root:T.Object3D,g:T.Object3D,theme:Biome,index:number,major:boolean){
  const a=this.art,p=ENVIRONMENT[theme],v=(index+7)%5;
  g.name='setpiece-'+theme+'-'+v;markSolid(g);
  if(major&&index===0&&a.modelLandmark(g,theme,.88,0))return;
  if(theme==='forest'&&v===2&&a.modelLandmark(g,theme,.83,2))return;
  if(theme==='forest'&&v===4&&a.modelLandmark(g,theme,.78,1))return;
  switch(theme){
   case 'forest':
    if((major&&index===0)||v===0){a.prop(g,'forest',.82,v===0?0:2);this.plant(g,.76,.35,.8,0x5e954e,0xffd373);}
    else if(v===1||v===3)this.tree(g,.85,v===3,root);
    else{a.mushroom(g,0xe77e57,-.24,-.15,.65,true);a.mushroom(g,0xf2bf66,.45,.15,.38);this.plant(g,.58,-.3,.7);}
    break;
   case 'castle':
    if(v===0||(major&&index===0)){
      this.castle(g,index);
      a.branch(g,0x83674d,[.78,2.88,.06],[.78,3.42,.06],.029);
      const pennant=a.group(g,.79,3.26,.06);
      for(let j=0;j<3;j++)a.cube(pennant,j===2?0xd3ab68:0xa65455,.1+j*.12,-j*.025,0,.065,.12-j*.018,.028);
      this.anim(root,pennant,t=>pennant.rotation.y=Math.sin(t*2+index)*.34);
    }
    else if(v===1)this.market(g,index);
    else if(v===2){this.arch(g,0xd4b894,true);this.lantern(a.group(g,.97,0,.28));}
    else if(v===3){a.drum(g,0x987e68,0,.10,0,.64,.13);a.drum(g,0x8fc4bf,0,.21,0,.52,.06);a.drum(g,0xc9ad87,0,.49,0,.15,.28);a.ball(g,0xdce8cf,0,.83,0,.23,.12,.23);}
    else{a.drum(g,0xa68470,0,.17,0,.43,.18);this.tree(a.group(g,0,.14,0),.66);this.market(a.group(g,.76,0,-.34),1);}
    break;
   case 'lava':
    if((major&&index===0)||v===0){a.prop(g,theme,.9,0);}
    else if(v===1){a.cube(g,0x52444b,0,.5,0,.60,.50,.52);a.ball(g,this.glow(0xffa244),0,.44,.54,.34,.29,.07);a.drum(g,0x776268,.39,1.24,-.2,.22,.61);a.drum(g,0xb56c4b,.39,1.87,-.2,.28,.10);}
    else{for(let j=0;j<5;j++){const q=j*2.4;const m=a.gem(g,j%2?0x66505d:0xb45443,Math.cos(q)*.43,.48+(j%3)*.2,Math.sin(q)*.37,.23,.67,.22);m.rotation.z=Math.sin(q)*.3;}a.ball(g,this.glow(0xffaf3c),0,.22,.35,.30,.06,.23);}
    break;
   case 'candy':
    if((major&&index===0)||v===0)a.prop(g,theme,.92,0);
    else if(v===1||v===3){for(let i=0;i<3;i++){const x=(i-1)*.47,h=1.1+i%2*.4;a.branch(g,0xf2e4c7,[x,0,0],[x,h,0],.069);a.ball(g,i%2?0xf0b458:0x86d7c4,x,h,0,.31,.31,.12);for(let j=0;j<5;j++){const q=j*1.257;let s=a.ball(g,0xffeee0,x+Math.cos(q)*.17,h+Math.sin(q)*.17,.105,.095,.035,.025);s.rotation.z=q;}}}
    else{a.cube(g,0xb77d60,0,.40,0,.63,.4,.46);a.ball(g,0xffd9d5,0,.85,0,.69,.25,.51);this.market(a.group(g,.62,0,.35),0);}
    break;
   case 'crystal':
    if((major&&index===0)||v<2)a.prop(g,theme,.96,0);
    else{for(let i=0;i<6;i++){const q=i*2.4;const m=a.gem(g,i%2?0x77ddd6:0xb69cde,Math.cos(q)*.47,.65+(i%3)*.28,Math.sin(q)*.46,.18+(i%2)*.08,.62+(i%3)*.23,.22);m.rotation.z=.4*Math.sin(q);}
      a.drum(g,0x6d628c,0,.10,0,.60,.11);a.ball(g,this.glow(0x9ce8d9),0,.18,.52,.15,.06,.12);}
    break;
   case 'sky':
    if((major&&index===0)||v===0){a.drum(g,0xe9d3b2,0,.59,0,.41,.59);a.taper(g,0x739ebb,0,1.47,0,.55,.35,.55);
      const rotor=a.group(g,0,1.03,.46);for(let i=0;i<4;i++){let q=i*Math.PI/2,m=a.cube(rotor,0xf8e8c6,Math.cos(q)*.48,Math.sin(q)*.48,0,.43,.10,.035);m.rotation.z=q;}a.ball(rotor,0xd0a05f,0,0,.055,.13);this.anim(root,rotor,t=>rotor.rotation.z=t*.58);}
    else if(v===1){this.arch(g,0xe0c7a2);a.ball(g,0xe6b963,0,2.33,0,.24,.18,.15);}
    else{for(let j=0;j<5;j++)a.ball(g,0xf4e9d9,Math.sin(j*2)*.43,.28+(j%2)*.2,Math.cos(j*2)*.38,.47,.38,.43);a.branch(g,0xb58b62,[0,.51,0],[0,1.76,0],.052);a.ball(g,0x80b0c9,0,1.77,0,.36,.21,.31);}
    break;
   case 'ice':
    if((major&&index===0)||v===0)a.prop(g,theme,.87,0);
    else if(v===1||v===3)this.pine(g,.78,true);
    else{a.cube(g,0x9d7f66,0,.47,0,.55,.47,.43);const roof=a.cube(g,0xe5efef,0,1.02,0,.71,.14,.56);roof.rotation.z=.06;a.ball(g,0x4a6b83,0,.61,.45,.15,.19,.038);this.pine(a.group(g,.63,0,-.25),.46,true);}
    break;
   case 'desert':
    if((major&&index===0)||v===0)a.prop(g,theme,.87,0);
    else if(v===1||v===3){this.arch(g,0xe1bb7d);for(let j=0;j<3;j++)a.cube(g,0xba8c5d,.89+j*.16,.17,-.22,.16,.16,.18);}
    else{a.ball(g,0x518e72,0,.06,0,.67,.08,.53);a.branch(g,0x96724d,[0,0,0],[.17,1.52,0],.14);for(let j=0;j<6;j++){const q=j*1.047,m=a.ball(g,0x669d58,.17+Math.cos(q)*.59,1.51,Math.sin(q)*.51,.64,.075,.17);m.rotation.y=-q;}a.ball(g,0x8acbd0,-.33,.10,.22,.33,.06,.25);}
    break;
   case 'ocean':
    if((major&&index===0)||v===0)a.prop(g,theme,.89,0);
    else if(v===1||v===3){for(let j=0;j<5;j++){const x=(j-2)*.19,h=.65+(j%3)*.3;a.branch(g,j%2?0xdf8b7c:0x9d7bbc,[x,.03,0],[x*1.4,h,.08],.09);a.ball(g,0xf4c4a0,x*1.4,h,.08,.13,.07,.13);}}
    else{a.ball(g,0xe99e8e,0,.20,0,.58,.18,.44);a.ball(g,0xe6b4ab,0,.59,-.12,.58,.36,.23);a.ball(g,this.glow(0xf4e4b9),0,.41,.21,.16);}
    break;
   case 'haunted':
    if((major&&index===0)||v===0)a.prop(g,theme,.88,0);
    else if(v===1){this.lantern(g);for(let j=0;j<3;j++){a.cube(g,0x777a84,(j-1)*.36,.27,-.3,.115,.28,.08);}}
    else{a.branch(g,0x62564d,[0,0,0],[-.18,1.63,0],.13);for(let j=0;j<4;j++)a.branch(g,0x62564d,[-.08,.58+j*.24,0],[(j%2?1:-1)*.64,.9+j*.27,.06],.065);this.lantern(a.group(g,.65,0,.26));}
    break;
   case 'prehistoric':
    if((major&&index===0)||v===0)a.prop(g,theme,.85,0);
    else if(v===1||v===3)this.tree(g,.93,true,root);
    else{for(let j=0;j<3;j++)a.ball(g,0xe5d5ac,(j-1)*.35,.32,0,.23,.31,.22);for(let j=0;j<4;j++){a.branch(g,0x71974e,[0,0,-.36],[Math.cos(j*1.57)*.65,.47,Math.sin(j*1.57)*.65-.36],.08);}}
    break;
   case 'space':
    if((major&&index===0)||v===0)a.prop(g,theme,.88,0);
    else if(v===1||v===3){a.drum(g,0x796f94,0,.33,0,.49,.33);a.ball(g,0xd5d8e1,0,.65,0,.57,.35,.53);a.ball(g,0x79cfd0,0,.77,.38,.32,.16,.11);
      const dish=a.group(g,0,1.13,0);a.ball(dish,0xbecad9,0,0,0,.43,.10,.43).rotation.z=.38;a.branch(dish,0x646a89,[0,0,0],[0,.35,0],.055);this.anim(root,dish,t=>dish.rotation.y=t*.45);}
    else{a.cube(g,0x535877,0,.21,0,.59,.21,.4);for(const side of [-1,1]){a.cube(g,0x5a91ad,side*.63,.65,0,.39,.06,.49);for(let j=0;j<3;j++)a.cube(g,0x91d8d7,side*.63,.72,(j-1)*.28,.33,.013,.10);}a.branch(g,0xbac2ce,[0,.41,0],[0,1.4,0],.05);a.ball(g,this.glow(p.accent),0,1.4,0,.13);}
    break;
  }
 }
 dress(root:T.Object3D,f:TerrainSurface,theme:Biome,index:number,major:boolean){
  if(f.effect)return;
  const a=this.art,p=ENVIRONMENT[theme],g=a.group(root,f.x,f.h,f.z);
  const count=this.low?8:major?16:11;
  for(let i=0;i<count;i++){
   const q=i*2*Math.PI/count+index*.41,c=Math.cos(q),s=Math.sin(q),div=f.shape==='box'?Math.max(Math.abs(c),Math.abs(s)):1;
   const xx=c/div*f.r*.94,zz=s/div*f.rz*.94;
   // Edge segments use the actual terrain palette; no floating coloured pebbles.
   if(theme==='castle'||theme==='desert'||theme==='space'){
    const stone=a.cube(g,i%3===0?p.edge:p.rock,xx,-.38,zz,.36,.18,.13);stone.rotation.y=-q+Math.PI/2;
    if(f.h>.8&&i%2===0){const m=a.cube(g,p.rock,xx*.975,-.78,zz*.975,.33,.16,.11);m.rotation.y=-q+Math.PI/2;}
   }else{
    const rock=a.ball(g,i%3===0?p.edge:p.rock,xx,-.36-(i%3)*.05,zz,.26+hash(i+index)*.12,.22+.055*(i%3),.25);rock.rotation.y=q;
   }
   if(i%2===0){
    const x=xx*.83,z=zz*.83;
    if(theme==='forest'||theme==='prehistoric'||theme==='desert')this.plant(g,x,z,.48+hash(i+index)*.31,theme==='desert'?0x608c66:0x4c9148,theme==='forest'?0xe99b66:0xf3c660,i%4===0?root:undefined);
    else if(theme==='ice'||theme==='crystal'||theme==='space'){const m=a.gem(g,i%4?p.accent:p.edge,x,.12,z,.095,.24,.105);m.rotation.z=.24*Math.sin(q);}
    else if(theme==='ocean'){for(let j=0;j<3;j++)a.branch(g,j%2?0xe59086:0xb285ab,[x,.01,z],[x+(j-1)*.12,.24+j*.10,z+.05],.055);}
    else if(theme==='lava'){a.ball(g,this.glow(0xffa345),x,.023,z,.17,.03,.10);}
    else if(theme==='candy'){a.ball(g,i%4?0xf7dfb4:0x94daca,x,.105,z,.09,.11,.095);}
    else{a.cube(g,p.edge,x,.017,z,.17,.023,.10);}
   }
  }
  // Tall cliffs have terraced side structure, not featureless blocks.
  if(f.h>.55&&(theme==='castle'||theme==='desert'||theme==='space')){
    const depth=f.h+.86,rows=Math.min(7,Math.floor(depth/.46)),sides=this.low?10:16;
    for(let row=0;row<rows;row++){
      const y=-.52-row*.44,t=Math.abs(y)/depth,k=t<.65?.965:.965-(t-.65)*.72;
      for(let j=0;j<sides;j++){
        // alternating staggered courses around the exact square/elliptical edge
        const q=(j+(row%2)*.5)*Math.PI*2/sides,c=Math.cos(q),s=Math.sin(q),div=f.shape==='box'?Math.max(Math.abs(c),Math.abs(s)):1;
        const color=theme==='castle'?(row%3===0?0xc7aa8b:j%4===0?0xa88a77:0xb69a80):row%3===0?p.edge:p.rock;
        const brick=a.cube(g,color,c/div*f.r*k,y,s/div*f.rz*k,.28+(j%2)*.06,.18,.095);
        brick.rotation.y=-q+Math.PI/2;
      }
    }
  }else if(f.h>.7&&(theme==='forest'||theme==='prehistoric'||theme==='ocean')){
    for(let i=0;i<5;i++){
     const q=i*2.399+index,c=Math.cos(q),s=Math.sin(q),x=c*f.r*.97,z=s*f.rz*.97;
     a.branch(g,theme==='ocean'?0x7aa497:0x718b56,[x,-.19,z],[x*.91,-Math.min(f.h,.95),z*.91],.065);
     for(let j=0;j<3;j++){const leaf=a.ball(g,theme==='ocean'?0x8cc3b4:0x739c58,x*(.98-j*.025),-.31-j*.24,z*(.98-j*.025),.10,.16,.06);leaf.rotation.z=(j%2?1:-1)*.45;}
    }
  }
  // Central path is an inlaid low-profile walkway, never a collision obstacle.
  for(let i=0;i<Math.min(7,Math.floor(f.rz*1.6));i++){
   const z=(i-(Math.min(7,Math.floor(f.rz*1.6))-1)/2)*.58,x=Math.sin(i*.61+index)*.21;
   if(theme==='castle'||theme==='desert'||theme==='space'){const m=a.cube(g,i%2?p.edge:p.rock,x,.012,z,.34,.018,.21);m.rotation.y=(hash(i+index)-.5)*.2;}
   else a.ball(g,i%2?p.edge:p.accent,x,.005,z,.17,.013,.13);
  }
  if(theme==='castle'&&f.r>=2.7){
   for(const side of [-1,1]){
     a.ball(g,0x7f9e65,side*f.r*.61,.006,f.rz*.60,.47,.026,.29);
     for(let j=0;j<3;j++)this.plant(g,side*f.r*.61+(j-1)*.15,f.rz*.60,.36,0x658f55,j%2?0xdca06e:0xf0ce77);
   }
  }
  // Keep the main path open: tall features only on ample peripheral space.
  if(f.r>=2.5&&f.rz>=2.15){
   const side=index%2?1:-1,loc=a.group(g,side*f.r*.75,0,-f.rz*.14);loc.scale.setScalar(major?1.02:.78);
   this.feature(root,loc,theme,index,major);
   if(major&&f.r>3.5){const other=a.group(g,-side*f.r*.77,0,-f.rz*.38);other.scale.setScalar(.65);this.feature(root,other,theme,index+2,false);}
   if(!this.low&&index%3===0&&f.h>.55&&['forest','ocean','ice','lava'].includes(theme))this.waterfall(root,g,side*f.r*.94,0,f.h,theme);
  }
 }
 /** Distant landscape masses, distinct silhouettes instead of repeated tiny islands. */
 skyline(root:T.Object3D,theme:Biome,seed:number,room?:{x:number;z:number}){
  const a=this.art;
  const n=this.low?6:10;
  for(let i=0;i<n;i++){
   const q=i*Math.PI*2/n+.11*(seed%5),distance=29+(i%3)*6;
   // Background islands must stay beyond the newly playable side branches.
   const r=room&&Math.hypot(Math.cos(q)*distance-room.x,Math.sin(q)*distance-room.z)<17
     ?Math.hypot(room.x,room.z)+17:distance;
   const x=Math.cos(q)*r,z=Math.sin(q)*r;
   const g=a.group(root,x,-1.25,z);g.rotation.y=-q;
   const s=2.8+(i%3)*.72,h=5+(i%4)*1.5;
   if(theme==='forest'||theme==='prehistoric'){
    a.ball(g,0x6d9e79,0,.6,0,s*1.9,1.3,s*1.25);
    for(let j=0;j<4;j++){const tree=a.group(g,(j-1.5)*2.1,.55,Math.sin(j*2)*1.2);this.tree(tree,1.4+hash(i*4+j)*.9,theme==='prehistoric');}
   }else if(theme==='castle'){
    a.ball(g,0x8bb397,0,.15,0,s*1.9,1.1,s*1.4);
    if(i%4===0){const c=a.group(g,0,.9,0);c.scale.setScalar(2.45);this.castle(c,i);for(const side of [-1,1]){const wall=a.group(g,side*4.1,1.0,0);wall.scale.setScalar(1.3);this.arch(wall,0xc0a98c,true);}}
    else if(i%2===0){for(let j=-1;j<=1;j++){const m=a.group(g,j*2.0,.9,0);m.scale.setScalar(1.6);this.arch(m,0xd0b38c,true);}a.cube(g,0xd0ac82,0,4.5,0,4,.16,.53);}

    else{for(let j=0;j<3;j++){const t=a.group(g,(j-1)*2.6,.7,-.8);this.pine(t,1.35,false);}}
   }else if(theme==='ice'){
    for(let j=0;j<3;j++){const xx=(j-1)*s*.86,hh=h*(j===1?1:.68);a.taper(g,0x89adc9,xx,hh*.48,0,s*.9,hh*.50,s*.8);a.taper(g,0xe6f2f2,xx,hh*.86,0,s*.48,hh*.22,s*.44);}
    this.pine(a.group(g,s*.8,.4,1),1.35,true);
   }else if(theme==='lava'){
    a.taper(g,0x584656,0,h*.48,0,s*1.24,h*.53,s);a.drum(g,0xff9f40,0,h*.98,0,s*.36,.15);
    for(let j=0;j<3;j++)a.branch(g,0xd96c3d,[j*.21-.2,h*.85,0],[j*.7-.7,.5,s*.67],.12);
    for(let j=0;j<3;j++)a.ball(g,0x8a6c79,j*.38,h+1.0+j*.52,0,.65+j*.15,.5,.60);
   }else if(theme==='desert'){
    a.ball(g,0xe1b57a,0,.3,0,s*2.1,1.1,s*1.35);
    if(i%2===0)for(let j=0;j<6;j++)a.cube(g,j%2?0xc39161:0xf1c990,0,.7+j*.65,0,s*(1-j*.14),.37,s*.83*(1-j*.14));
    else for(let j=0;j<3;j++)a.ball(g,0xd6a46c,(j-1)*s,.95-j*.02,0,s,1.1+j*.3,s*.83);
   }else if(theme==='crystal'){
    for(let j=0;j<5;j++){const m=a.gem(g,j%2?0x7f8cbe:0x9bcdd0,(j-2)*s*.62,h*.42,Math.sin(j)*s*.39,s*.43,h*.71,s*.43);m.rotation.z=Math.sin(j*2)*.31;}
   }else if(theme==='ocean'){
    a.ball(g,0x629b9c,0,.55,0,s*1.7,1.2,s*1.15);
    for(let j=0;j<6;j++){const xx=(j-2.5)*.93,hh=2.5+(j%3)*1.2;a.branch(g,j%2?0xca8da6:0xf0b39b,[xx,.3,0],[xx*1.25,hh,.4],.25);a.ball(g,j%2?0xeac8bc:0x9ad0bd,xx*1.25,hh,.4,.44,.17,.44);}
   }else if(theme==='candy'){
    a.ball(g,0xd79dbb,0,.8,0,s*1.6,1.1,s*1.26);for(let j=0;j<3;j++){const m=a.group(g,(j-1)*2.8,.9,0);m.scale.setScalar(1.55);this.feature(root,m,theme,j+1,false);}
   }else if(theme==='sky'){
    for(let j=0;j<6;j++)a.ball(g,0xe1edf0,(j-2.5)*1.5,3.4+Math.sin(j)*.5,Math.cos(j)*.7,1.5,1.05,1.1);
    if(i%2===0){const m=a.group(g,0,4.3,0);m.scale.setScalar(1.8);this.feature(root,m,theme,0,true);}
   }else if(theme==='haunted'){
    a.ball(g,0x60687a,0,.4,0,s*1.8,1.2,s*1.2);for(let j=0;j<3;j++){const m=a.group(g,(j-1)*2.4,.7,0);m.scale.setScalar(1.65);this.feature(root,m,theme,j+1,false);}
   }else{
    a.ball(g,0x6e739b,0,4+(i%3)*2,0,s, s,s);if(i%3===0){const ring=a.hoop(g,0xc3a7cb,0,4+(i%3)*2,0,s*1.48,s*1.48,s*.09);ring.rotation.x=1.04;ring.rotation.z=.2;}
    if(i%2===0){const m=a.group(g,0,.35,0);m.scale.setScalar(1.9);this.feature(root,m,theme,2,false);}
   }
   // distant silhouettes use atmospheric perspective, no expensive shadow casting
   g.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  }
  if(!this.low)this.ambient(root,theme);
 }
 /** Individually shaped, non-interactive miniature inhabitants and moving props. */
 private ambient(root:T.Object3D,theme:Biome){
  const a=this.art,g=a.group(root,-9,2.7,0),body=a.group(g),wings:T.Group[]=[];
  const flight=(color:number,wingColor:number,stretch=.32)=>{
   a.ball(body,color,0,0,0,.19,.17,.30);a.ball(body,0x4a4140,.075,.045,.25,.034);a.ball(body,0x4a4140,-.075,.045,.25,.034);
   for(const side of [-1,1]){const w=a.group(body,side*.14,0,0);a.ball(w,wingColor,side*.20,.03,0,stretch,.055,.17);wings.push(w);}
  };
  let motion:'fly'|'float'|'orbit'='fly';
  switch(theme){
   case 'forest':
    // Butterfly, rolled clay wings with two lobes and tiny antennae.
    a.ball(body,0x775247,0,0,0,.08,.08,.23);
    for(const side of [-1,1]){const w=a.group(body,side*.07,0,0);
      a.ball(w,0xf3b568,side*.25,.03,.09,.23,.05,.20);a.ball(w,0xe68a79,side*.20,.03,-.15,.17,.045,.15);
      a.ball(w,0xffe1a4,side*.30,.08,.10,.055,.02,.05);wings.push(w);
      a.branch(body,0x775247,[side*.025,.01,.20],[side*.10,.10,.30],.014);}
    break;
   case 'lava':
    motion='float';for(let i=0;i<5;i++)a.ball(body,this.glow(i%2?0xffbf5c:0xed7640),Math.sin(i*2)*.12,i*.10,Math.cos(i*2)*.10,.13,.16,.13);break;
   case 'candy':
    flight(0xeabc61,0xf5e7de,.26);for(let i=0;i<3;i++)a.ball(body,0x775b4b,0,0,-.14+i*.12,.20,.16,.031);break;
   case 'crystal':
    motion='orbit';a.gem(body,0x9cd9e3,0,0,0,.20,.36,.20);for(const side of [-1,1])a.gem(body,0xbda3e6,side*.31,0,0,.09,.19,.09);break;
   case 'sky':
    flight(0xe4eee7,0xc8dbdf,.39);a.taper(body,0xe9b563,0,0,.34,.08,.13,.079).rotation.x=Math.PI/2;break;
   case 'castle':
    flight(0x9bb7bd,0x6d909d,.32);a.ball(body,0xc3d3d0,0,.075,.22,.12,.14,.11);break;
   case 'ice':
    flight(0xe4f0ec,0xa8c9d9,.29);a.ball(body,0xe3ae61,0,0,.31,.08,.045,.075);break;
   case 'desert':
    flight(0x5d9c8b,0xd9b476,.25);a.ball(body,0x3c786d,0,.06,-.08,.17,.12,.18);break;
   case 'ocean':
    motion='float';a.ball(body,0xf0a077,0,0,0,.18,.25,.35);a.ball(body,0xffe1a2,0,.13,.06,.17,.07,.12);
    for(const side of [-1,1])a.ball(body,0x4c454a,side*.16,.07,.18,.03);
    {const w=a.group(body,0,0,-.28);a.ball(w,0xf2bb8a,0,.12,-.17,.055,.19,.15);a.ball(w,0xf0b989,0,-.12,-.17,.055,.19,.15);wings.push(w);}break;
   case 'haunted':
    motion='float';a.ball(body,0xd7d9e5,0,.12,0,.22,.3,.19);for(let j=-1;j<=1;j++)a.ball(body,0xd7d9e5,j*.13,-.16,0,.10,.15,.16);
    for(const side of [-1,1])a.ball(body,0x6c6585,side*.076,.19,.17,.04,.065,.026);a.ball(body,0x6c6585,0,.09,.18,.045,.04,.023);break;
   case 'prehistoric':
    flight(0xb38a5a,0x9aaf63,.44);a.branch(body,0x8b6b4f,[0,.034,-.21],[0,-.03,-.49],.035);break;
   case 'space':
    motion='orbit';a.ball(body,0xb9c6d9,0,0,0,.21,.21,.24);a.ball(body,this.glow(0x8ad9d5),0,.045,.22,.11,.095,.045);
    for(const side of [-1,1]){a.branch(body,0x8294a7,[side*.16,0,0],[side*.37,0,0],.035);a.cube(body,0x648ba9,side*.43,0,0,.18,.025,.23);}break;
  }
  const altitude=theme==='ocean'?1.3:theme==='haunted'?2.2:3.5;
  this.anim(root,g,t=>{
   const q=t*(motion==='orbit'?.26:.43);
   g.position.set(-9+Math.sin(q)*2.1,altitude+Math.sin(t*1.5)*.33,Math.cos(q)*4);
   g.rotation.y=q+(motion==='float'?.2:0);body.rotation.z=motion==='orbit'?Math.sin(t*.7)*.22:0;
   wings.forEach((w,i)=>{if(theme==='ocean')w.rotation.y=Math.sin(t*6)*.42;else w.rotation.z=(i?1:-1)*Math.sin(t*8)*.62;});
  });

 }
 dispose(){this.terrainMat.dispose();this.glowMaterials.forEach(m=>m.dispose());this.flowMaterials.forEach(m=>m.dispose());this.skyTextures.forEach(t=>t.dispose());}
}
