import type {StudioArt} from './studioArt';
import * as T from 'three';
import {sculptGeometry,clayTube,type ClayVolume} from './sculpt';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {WorldSpec} from './types';

export type Biome=WorldSpec['theme'];
type Surface={x:number;z:number;h:number;r:number;rz:number;shape?:'box'|'ellipse';effect?:string};
// Set dressing compositions chosen separately for each world, not just palette variations.
const VISTA:Record<Biome,[number,number,number,number][]> = {
 forest:[[-16,-19,1.7,.3],[15,-23,2.0,-.4],[-22,7,1.3,.75]],
 lava:[[-20,-17,2.8,.1],[17,-23,2.2,.8],[25,1,1.7,-.4]],
 candy:[[-17,-19,2.4,.4],[18,-17,2.1,-.4],[0,-30,1.5,.2]],
 crystal:[[-17,-18,2.6,0],[18,-19,2.4,.9],[1,-28,2.9,1.6]],
 sky:[[-21,-15,2.5,.35],[19,-23,2.0,-.3],[24,5,1.9,.25]],
 castle:[[-17,-22,2.0,.1],[0,-30,2.7,0],[17,-22,2.0,-.1]],
 ice:[[-15,-21,2.2,.4],[18,-19,1.7,-.6],[-24,4,1.4,.8]],
 desert:[[-18,-24,2.1,.14],[2,-29,2.8,0],[19,-22,1.8,-.2]],
 ocean:[[-19,-16,2.2,.6],[20,-20,2.3,-.6],[0,-30,2.7,.1]],
 haunted:[[-20,-20,2.5,.35],[21,-18,1.8,-.5],[0,-31,2.2,.12]],
 prehistoric:[[-17,-19,2.3,.4],[19,-22,2.3,.8],[23,2,1.65,-.6]],
 space:[[-20,-22,2.6,.3],[19,-21,2.3,-.4],[24,3,1.65,.7]],
};
type Profile={name:string;hero:string;boss:string;key:number;fill:number;ground:number;fog:number;colors:[number,number,number,number,number]};
export const BIOME_ART:Record<Biome,Profile>={
 forest:{name:'Mushroom woodland',hero:'Sprout ranger',boss:'Mushroom stag',key:0xffdbab,fill:0xbce4d1,ground:0x536f58,fog:.017,colors:[0x9c543e,0xf3c74f,0x447e49,0xf2e3bc,0xe68a6b]},
 lava:{name:'Volcanic forge',hero:'Forge adventurer',boss:'Magma golem',key:0xffab56,fill:0x95a6cc,ground:0x652f3f,fog:.023,colors:[0x4d4249,0xf6a13c,0x9b4c36,0xf3c85c,0xdc5c3f]},
 candy:{name:'Sugar village',hero:'Cupcake courier',boss:'Cupcake monarch',key:0xffe2bc,fill:0xbdb4ee,ground:0x976d92,fog:.014,colors:[0xe9a0b5,0x9edac6,0xbc7c59,0xfff1d2,0xef657f]},
 crystal:{name:'Crystal cavern',hero:'Gem miner',boss:'Crystal beetle',key:0xc5e9ff,fill:0xb6a0f0,ground:0x4d4776,fog:.024,colors:[0x585080,0x70dcd9,0x9f79c8,0xc1f6f2,0xef9bc9]},
 sky:{name:'Cloud kingdom',hero:'Cloud aviator',boss:'Storm griffin',key:0xffe5bd,fill:0xc4e5ff,ground:0x7995ba,fog:.012,colors:[0xb3c8d5,0xecc46a,0x7297c5,0xfff5df,0xca9260]},
 castle:{name:'Royal citadel',hero:'Clay knight',boss:'Armored colossus',key:0xffd39d,fill:0xc2c8ee,ground:0x675469,fog:.016,colors:[0x917b81,0xd9a94c,0x694f7c,0xf7dfb5,0xb85858]},
 ice:{name:'Frozen village',hero:'Polar explorer',boss:'Snow mammoth',key:0xe2f4ff,fill:0xa4d5ed,ground:0x638ea8,fog:.022,colors:[0x7dabc9,0x7bd4dd,0x527b9f,0xf4f8e9,0xa9c7df]},
 desert:{name:'Sun temple',hero:'Dune archaeologist',boss:'Sandstone sphinx',key:0xffd38a,fill:0xbcd1e8,ground:0x9b654c,fog:.020,colors:[0xb67d4f,0xe6b251,0x506f68,0xf5d9a1,0xb26049]},
 ocean:{name:'Coral sanctuary',hero:'Coral diver',boss:'Pearl kraken',key:0xb7f2e4,fill:0x76bed9,ground:0x356777,fog:.027,colors:[0x4c8e94,0xf09383,0xa077b4,0xf6e5c4,0xc9d36d]},
 haunted:{name:'Lantern graveyard',hero:'Lantern keeper',boss:'Moon wraith',key:0xc6c8ff,fill:0x769e9c,ground:0x292b47,fog:.028,colors:[0x55546a,0xe9b26c,0x776083,0xb8cbd0,0x789b7d]},
 prehistoric:{name:'Amber jungle',hero:'Fossil ranger',boss:'Amber rex',key:0xffda91,fill:0x9fba8b,ground:0x536048,fog:.021,colors:[0x8e6447,0xdda34f,0x497d4b,0xf2ddb0,0xbb6549]},
 space:{name:'Starfall colony',hero:'Star pilot',boss:'Shadow automaton',key:0xb9caff,fill:0xf1a9d8,ground:0x292b53,fog:.018,colors:[0x555779,0x74d9d4,0x9c77c0,0xd9e9ef,0xe8ac65]},
};

/** Shared low-poly-count clay sculptures, all original, rendered as actual 3D geometry. */
export class WorldArt{
 readonly geometries:T.BufferGeometry[];
 private sculptCache=new Map<string,T.BufferGeometry>();
 private lowDetail:boolean;
 readonly materials=new Map<number,T.MeshStandardMaterial>();
 readonly sphere:T.SphereGeometry;
 readonly box:RoundedBoxGeometry;
 readonly cone:T.ConeGeometry;
 readonly cylinder:T.CylinderGeometry;
 readonly ring:T.TorusGeometry;
 readonly crystal:T.OctahedronGeometry;
 readonly shadowPlane=new T.PlaneGeometry(2,2);
 readonly shadowMaterial:T.MeshBasicMaterial;
 constructor(private matFactory:(color:number)=>T.MeshStandardMaterial,lowDetail=false,private studio?:StudioArt){
   this.lowDetail=lowDetail;
   this.sphere=new T.SphereGeometry(1,lowDetail?16:24,lowDetail?12:16);
   const a=this.sphere.attributes.position;
   for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);const d=1+.026*Math.sin(7*x+3*y)*Math.cos(5*z-4*y)+.011*Math.sin(13*x+9*z);a.setXYZ(i,x*d,y*d,z*d);}
   this.sphere.computeVertexNormals();
   this.box=new RoundedBoxGeometry(2,2,2,2,.18);
   this.cone=new T.ConeGeometry(1,2,22);
   this.cylinder=new T.CylinderGeometry(1,1,2,24);
   this.ring=new T.TorusGeometry(1,.105,8,28);
   this.crystal=new T.OctahedronGeometry(1);
   this.geometries=[this.sphere,this.box,this.cone,this.cylinder,this.ring,this.crystal,this.shadowPlane];
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
   const cx=canvas.getContext('2d')!,grad=cx.createRadialGradient(32,32,0,32,32,32);
   grad.addColorStop(0,'rgba(30,20,30,.52)');grad.addColorStop(.45,'rgba(30,20,30,.28)');grad.addColorStop(1,'rgba(30,20,30,0)');
   cx.fillStyle=grad;cx.fillRect(0,0,64,64);
   this.shadowMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.82,polygonOffset:true,polygonOffsetFactor:-1});

 }
 mat(c:number){let m=this.materials.get(c);if(!m){m=this.matFactory(c);this.materials.set(c,m)}return m;}
 group(p:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 mesh(p:T.Object3D,geo:T.BufferGeometry,c:number|T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){
   const m=new T.Mesh(geo,typeof c==='number'?this.mat(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;p.add(m);return m;
 }
 ball(p:T.Object3D,c:number|T.Material,x:number,y:number,z:number,sx:number,sy=sx,sz=sx){return this.mesh(p,this.sphere,c,x,y,z,sx,sy,sz);}
 cube(p:T.Object3D,c:number|T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){return this.mesh(p,this.box,c,x,y,z,sx,sy,sz);}
 taper(p:T.Object3D,c:number,x:number,y:number,z:number,sx:number,sy:number,sz:number){return this.mesh(p,this.cone,c,x,y,z,sx,sy,sz);}
 drum(p:T.Object3D,c:number|T.Material,x:number,y:number,z:number,sx:number,sy:number,sz=sx){return this.mesh(p,this.cylinder,c,x,y,z,sx,sy,sz);}
 hoop(p:T.Object3D,c:number,x:number,y:number,z:number,sx:number,sy=sx,sz=sx){return this.mesh(p,this.ring,c,x,y,z,sx,sy,sz);}
 gem(p:T.Object3D,c:number,x:number,y:number,z:number,sx:number,sy:number,sz=sx){return this.mesh(p,this.crystal,c,x,y,z,sx,sy,sz);}
 branch(p:T.Object3D,c:number,a:[number,number,number],b:[number,number,number],r:number){
   const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av),mid=av.clone().add(bv).multiplyScalar(.5);
   const m=this.ball(p,c,mid.x,mid.y,mid.z,r,d.length()*.60,r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
 }
 sculpt(p:T.Object3D,c:number,parts:ClayVolume[],detail=36,blend=.10){
   const key=JSON.stringify([parts,detail,blend]);let g=this.sculptCache.get(key);
   if(!g){g=sculptGeometry(parts,this.lowDetail?Math.max(20,detail-10):detail,blend,.011);this.sculptCache.set(key,g);this.geometries.push(g);}
   return this.mesh(p,g,c,0,0,0,1,1,1);
 }
 tube(p:T.Object3D,c:number,points:[number,number,number][],radii:number[]){
   const key=JSON.stringify([points,radii]);let g=this.sculptCache.get(key);
   if(!g){g=clayTube(points,radii,this.lowDetail?14:26,this.lowDetail?8:16);this.sculptCache.set(key,g);this.geometries.push(g);}
   return this.mesh(p,g,c,0,0,0,1,1,1);
 }
 door(p:T.Object3D,c:number,x:number,y:number,z:number,w=.28,h=.42){
   this.cube(p,0x373341,x,y,z,w,h,.055);this.ball(p,c,x+w*.65,y-.04,z+.065,.055);
 }
 mushroom(p:T.Object3D,c:number,x:number,z:number,s=1,home=false){
   const g=this.group(p,x,0,z);g.scale.setScalar(s);
   this.sculpt(g,0xf2d7a8,[[0,.35,0,.48,.40,.46],[-.05,.78,.02,.34,.52,.36],[.07,1.04,0,.46,.25,.44]],30,.09);
   this.sculpt(g,c,[[0,1.23,0,.88,.36,.83],[-.43,1.23,.15,.40,.29,.42],[.37,1.21,-.21,.45,.28,.38],[.02,1.43,0,.51,.17,.46]],38,.085);
   this.ball(g,0xd6b68c,0,1.05,0,.72,.12,.69);
   for(let i=0;i<10;i++){const q=i*Math.PI/5;const gill=this.ball(g,0xe6c59c,Math.cos(q)*.54,.996,Math.sin(q)*.53,.19,.038,.035);gill.rotation.y=-q;}
   for(let i=0;i<8;i++){const a=i*2.399;this.ball(g,0xffead0,Math.cos(a)*.57,1.40+(i%2)*.028,Math.sin(a)*.52,.13,.045,.115);}
   if(home){
     this.ball(g,0x9d613b,0,.30,.40,.20,.30,.071);this.ball(g,0x574135,0,.30,.46,.155,.25,.045);
     for(let i=-1;i<=1;i++)this.cube(g,0xb8794c,i*.086,.26,.5,.038,.19,.016);
     this.ball(g,0xf4c65d,.075,.26,.53,.035);this.cube(g,0xc9ad89,0,.06,.63,.24,.06,.16);
     this.hoop(g,0x9d613b,0,.78,.42,.13);this.ball(g,0x74b9bd,0,.78,.42,.115,.115,.05);
     this.cube(g,0xf2d7a8,0,.78,.48,.016,.107,.019);this.cube(g,0xf2d7a8,0,.78,.48,.107,.016,.019);
     for(const side of [-1,1]){this.cube(g,0x9d613b,side*.36,.40,.25,.10,.06,.09);this.ball(g,0x739c51,side*.36,.51,.27,.085,.095,.075);this.ball(g,0xf4c65d,side*.36,.59,.29,.05);}
   }
   return g;
 }
 shadow(parent:T.Object3D,x:number,z:number,rx:number,rz=rx,y=.014){
   const m=this.mesh(parent,this.shadowPlane,this.shadowMaterial,x,y,z,rx,rz,1);
   m.rotation.x=-Math.PI/2;m.castShadow=false;m.receiveShadow=false;m.renderOrder=1;return m;
 }
 prop(parent:T.Object3D,theme:Biome,scale=1,variant=0){
   const g=this.group(parent);g.scale.setScalar(scale);const [a,b,c,d,e]=BIOME_ART[theme].colors;
   this.shadow(g,0,0,1.05,.82);
   const model=variant%3!==1?this.studio?.landmark(theme):undefined;
   if(model){
     model.rotation.y=variant%3*.24;g.add(model);return g;
   }
   switch(theme){
   case 'forest':
     if(variant%3!==1){this.mushroom(g,e,0,0,1.22,true);this.mushroom(g,a,-.72,.28,.58);this.mushroom(g,b,.73,-.18,.63);}
     else{this.tube(g,a,[[0,.02,0],[.11,.57,0],[-.08,1.17,.03],[-.13,1.83,.1]],[.38,.27,.19,.08]);for(let i=0;i<5;i++){const q=i*1.2566;this.branch(g,a,[0,.16,0],[Math.cos(q)*.51,.055,Math.sin(q)*.51],.12);}
       this.sculpt(g,c,[[0,2.03,0,.68,.75,.64],[-.53,1.81,.14,.57,.61,.57],[.5,1.89,.1,.55,.68,.59],[-.12,1.91,-.49,.56,.65,.53],[.02,2.44,.08,.48,.47,.48]],42,.13);
       for(let i=0;i<6;i++){const q=i*1.047;this.ball(g,i%2?b:0x739c51,Math.cos(q)*.61,2.12+(i%2)*.28,Math.sin(q)*.59,.30,.39,.31);this.ball(g,e,Math.cos(q)*.72,1.76,Math.sin(q)*.71,.065,.09,.065);}}
     break;
   case 'lava':
     if(variant%2===0){this.cube(g,a,0,.28,0,.9,.28,.75);this.cube(g,c,0,.95,0,.69,.58,.60);this.door(g,b,0,.42,.61,.34,.4);this.cube(g,b,0,.15,.76,.5,.05,.12);
       this.drum(g,a,.45,1.72,-.25,.24,.68);this.drum(g,b,.45,2.39,-.25,.29,.085);for(let j=0;j<3;j++)this.ball(g,a,.45+j*.16,2.6+j*.27,-.25,.25+j*.08,.22,.22);
       this.ball(g,e,-.46,1.33,.43,.22,.45,.18);this.ball(g,b,-.46,1.24,.55,.12,.25,.11);
     }else{this.taper(g,a,0,1.1,0,.92,1.15,.86);this.drum(g,c,0,2.04,0,.31,.15);for(let j=0;j<3;j++)this.ball(g,b,.16*j,2.2+j*.25,.07*j,.16,.27,.14);for(let j=0;j<4;j++)this.branch(g,e,[.1,1.75,0],[Math.cos(j*1.8)*.7,.2,Math.sin(j*1.8)*.7],.095);}
     break;
   case 'candy':
     this.drum(g,c,0,.35,0,.68,.36);for(let i=0;i<12;i++){const q=i*Math.PI/6;this.ball(g,e,Math.cos(q)*.59,.33,Math.sin(q)*.59,.10,.33,.10);}
     for(let i=0;i<3;i++)this.ball(g,i%2?b:d,0,.83+i*.28,0,.76-i*.19,.32,.73-i*.18);
     this.ball(g,e,0,1.62,0,.21);this.branch(g,c,[0,1.65,0],[.19,1.89,-.06],.039);this.door(g,b,0,.36,.63,.19,.26);
     for(let j=0;j<6;j++)this.ball(g,j%2?e:b,Math.cos(j*2)*.54,.98+Math.sin(j)*.1,Math.sin(j*2)*.54,.08,.04,.07);
     break;
   case 'crystal':
     this.cube(g,a,0,.15,0,.78,.15,.67);for(let i=0;i<5;i++){const q=i*2.4;const v=this.gem(g,i%2?b:c,Math.cos(q)*.38,.65+i*.20,Math.sin(q)*.38,.26+i*.025,.77+i*.09);v.rotation.z=Math.sin(q)*.38;}
     this.gem(g,d,.12,1.47,.16,.24,1.2);
     for(const s of [-1,1]){this.cube(g,a,s*.78,.27,.2,.14,.28,.15);this.gem(g,b,s*.78,.71,.2,.16,.36);}
     break;
   case 'sky':
     for(let i=0;i<5;i++)this.ball(g,d,Math.cos(i*2)*.38,.29,Math.sin(i*2)*.35,.56,.35,.52);
     this.drum(g,a,0,.8,0,.43,.55);this.drum(g,b,0,1.35,0,.55,.09);this.taper(g,c,0,1.66,0,.64,.32,.64);
     this.branch(g,e,[0,1.75,0],[0,2.55,0],.057);this.cube(g,b,.35,2.38,0,.33,.15,.04);
     for(let i=0;i<4;i++){let q=i*Math.PI/2;let wing=this.cube(g,d,Math.cos(q)*.57,1.18+Math.sin(q)*.57,.48,.55,.09,.04);wing.rotation.z=q;}
     break;
   case 'castle':
     this.drum(g,a,0,.95,0,.59,.95);this.drum(g,c,0,1.97,0,.71,.13);
     for(let i=0;i<7;i++){let q=i*Math.PI*2/7;this.cube(g,a,Math.cos(q)*.57,2.15,Math.sin(q)*.57,.14,.22,.14);}
     for(let i=0;i<3;i++)for(let j=0;j<7;j++){let q=j*Math.PI*2/7+i*.46;let stone=this.cube(g,i%2?a:c,Math.cos(q)*.54,.35+i*.51,Math.sin(q)*.54,.22,.22,.09);stone.rotation.y=q+Math.PI/2;}
     this.door(g,b,0,.39,.58,.21,.31);this.cube(g,d,0,1.36,.58,.10,.22,.04);this.branch(g,b,[0,2.14,0],[0,2.9,0],.055);this.cube(g,e,.35,2.75,0,.35,.16,.035);
     break;
   case 'ice':
     this.ball(g,d,0,.47,0,.86,.65,.80);this.ball(g,a,0,.45,.74,.35,.39,.31);this.ball(g,0x364d66,0,.38,1.0,.22,.25,.045);
     for(let i=0;i<4;i++)for(let j=0;j<7;j++){let q=j*2*Math.PI/7+i*.43;this.ball(g,i%2?a:d,Math.cos(q)*(.79-i*.14),.18+i*.24,Math.sin(q)*(.75-i*.13),.23,.11,.23);}
     this.ball(g,d,0,1.04,0,.49,.18,.45);
     for(let i=0;i<3;i++)this.taper(g,b,-.7+i*.27,.82+i*.12,-.46,.20,.8,.2).rotation.z=-.2+i*.2;
     break;
   case 'desert':
     for(let i=0;i<5;i++){let w=.93-i*.15;this.cube(g,i%2?d:a,0,.15+i*.28,0,w,.15,w);}
     this.taper(g,b,0,1.52,0,.22,.27,.22);this.door(g,b,0,.31,.92,.21,.26);
     for(let i=0;i<2;i++){let s=i?1:-1;this.drum(g,a,s*.86,.85,.65,.11,.75);this.ball(g,c,s*.86,1.68,.65,.12,.15);}
     break;
   case 'ocean':
     this.ball(g,a,0,.24,0,.78,.26,.67);
     for(let i=0;i<7;i++){const q=i*2.4,xx=Math.cos(q)*.48,zz=Math.sin(q)*.42,high=.75+(i%3)*.38;this.tube(g,i%2?b:c,[[xx*.45,.12,zz*.54],[xx*.8,high*.4,zz*.9],[xx,high*.72,zz],[xx*1.18,high,zz*1.1]],[.16,.14,.105,.06]);this.branch(g,i%2?b:c,[xx,high*.62,zz],[xx+.24*Math.cos(q),high+.16,zz+.22*Math.sin(q)],.09);this.ball(g,d,xx*1.18,high,zz*1.1,.10);this.ball(g,a,xx*1.18,high+.065,zz*1.1,.045,.027,.045);}
     this.ball(g,d,0,.65,.5,.34,.30,.15);this.ball(g,e,0,.36,.55,.32,.10,.25);this.ball(g,0xfff4dc,0,.48,.68,.14);
     break;
   case 'haunted':
     this.cube(g,a,0,.70,0,.53,.70,.52);this.taper(g,c,0,1.65,0,.82,.48,.78).rotation.z=.08;this.cube(g,a,.32,1.93,-.19,.14,.44,.14);
     this.door(g,b,0,.35,.52,.21,.33);for(let i of [-1,1]){this.cube(g,b,i*.28,.96,.52,.10,.17,.055);this.cube(g,a,i*.28,.96,.58,.022,.18,.025);}
     this.branch(g,c,[-.79,0,.3],[-.83,1.2,.25],.09);this.ball(g,b,-.83,1.22,.27,.17,.22,.17);this.cube(g,a,-.83,1.46,.27,.18,.06,.17);
     break;
   case 'prehistoric':
     this.branch(g,a,[0,0,0],[.16,1.56,0],.21);
     for(let i=0;i<7;i++){let q=i*Math.PI*2/7;let leaf=this.ball(g,i%2?c:0x6c9b54,Math.cos(q)*.67,1.64,Math.sin(q)*.67,.76,.10,.24);leaf.rotation.y=-q;leaf.rotation.z=-.15;}
     this.ball(g,b,-.52,.25,.38,.34,.44,.29);for(let i=0;i<4;i++)this.ball(g,c,-.57+Math.sin(i*2)*.22,.32+i*.05,.62,.07,.09,.03);
     for(let i=0;i<4;i++){let q=i*1.4;this.ball(g,d,.58+Math.cos(q)*.28,.11,.28+Math.sin(q)*.24,.17,.10,.15);}
     break;
   case 'space':
     this.drum(g,a,0,.16,0,.83,.16);this.ball(g,d,0,.67,0,.68,.52,.63);this.ball(g,b,0,.78,.53,.45,.25,.14);this.drum(g,c,0,.30,0,.70,.09);
     for(let s of [-1,1]){this.branch(g,a,[s*.48,.52,0],[s*.88,.40,0],.08);for(let i=0;i<3;i++)this.cube(g,c,s*.99,.39,-.28+i*.28,.25,.035,.12);}
     this.branch(g,a,[0,1.02,0],[0,1.67,0],.055);this.ball(g,e,0,1.70,0,.11);
     break;
   }
   return g;
 }
 /** Sculpt platform edges and populate only peripheral space; no collision geometry changes. */
 dress(p:T.Object3D,f:Surface,theme:Biome,index:number,major:boolean){
   if(f.effect)return;
   const [a,b,c,d,e]=BIOME_ART[theme].colors;
   const g=this.group(p,f.x,f.h,f.z);
   const count=major?16:10;
   for(let i=0;i<count;i++){
     let q=i*2*Math.PI/count+index*.29,rx=Math.cos(q),rz=Math.sin(q);
     if(f.shape==='box'){const max=Math.max(Math.abs(rx),Math.abs(rz));rx/=max;rz/=max;}
     const x=rx*f.r*.92,z=rz*f.rz*.92;
     this.ball(g,i%3?a:c,x,-.22,z,.27+(i%3)*.055,.29+(i%2)*.07,.35);
     if(i%2===0){
       if(theme==='forest'||theme==='prehistoric'||theme==='desert'){
         for(let j=0;j<3;j++)this.ball(g,theme==='desert'?c:i%4?c:b,x*.87+.07*j,.09+j*.04,z*.87,.057,.19,.06).rotation.z=(j-1)*.38;
         if(i%4===0)this.ball(g,e,x*.85,.17,z*.85,.11,.095,.11);
       }else if(theme==='ice'||theme==='crystal'||theme==='space'){
         this.gem(g,i%4?b:d,x*.86,.17,z*.86,.12,.25);
       }else if(theme==='ocean'){
         this.branch(g,b,[x*.86,0,z*.86],[x*.85,.35,z*.85+.1],.08);
       }else if(theme==='lava'){this.ball(g,b,x*.86,.055,z*.86,.23,.065,.13);}
       else if(theme==='candy'){this.ball(g,i%4?b:e,x*.86,.10,z*.86,.13,.14,.13);}
       else{this.cube(g,a,x*.86,.05,z*.86,.18,.06,.14);}
     }
   }
   // Restrict tall scenery to edges, leaving the center clear for jumping, combat and markers.
   if(f.r>=2.5&&f.rz>=2.2){
     const loc=this.group(g,(index%2?1:-1)*f.r*.72,0,f.rz*.17);
     this.prop(loc,theme,major?1.12:.83,index);
     if(major&&f.r>3.5){const other=this.group(g,(index%2?-1:1)*f.r*.7,0,-f.rz*.22);this.prop(other,theme,.67,index+1);}
   }
   // Hand pressed stepping marks, clay flowers, coral buds, and surface inlays.
   const amount=major?15:8;
   for(let i=0;i<amount;i++){
     const q=i*2.399+index*.6,rad=.35+(i%5)*.105;
     const xx=Math.cos(q)*f.r*rad,zz=Math.sin(q)*f.rz*rad;
     this.ball(g,i%3===0?a:i%3===1?d:c,xx,.009,zz,.12+(i%3)*.07,.021,.11+(i%2)*.07).rotation.y=i*.53;
     if(i%3===0&&theme==='forest'){
       this.ball(g,c,xx,.09,zz,.045,.11,.045);
       for(let j=0;j<5;j++){const v=j*1.257;this.ball(g,e,xx+Math.cos(v)*.09,.18,zz+Math.sin(v)*.09,.065,.03,.06);}
       this.ball(g,b,xx,.205,zz,.055,.035,.055);
     }
     if(i%4===0&&theme==='ocean')this.ball(g,d,xx,.045,zz,.11,.075,.095);
   }
 }
 skyline(root:T.Object3D,theme:Biome,seed:number){
   const [a,b,c,d,e]=BIOME_ART[theme].colors;
   // Distant handmade miniature displays leave collision routes and objectives untouched.
   if(this.studio){
     for(const [x,z,s,rot] of VISTA[theme]){
       const model=this.studio.landmark(theme);if(!model)break;
       const display=this.group(root,x,-.68,z);
       this.ball(display,a,0,-.4,0,s*1.25,.44,s*1.08);
       this.ball(display,theme==='ice'||theme==='sky'?d:c,0,-.04,0,s*1.19,.21,s*.98);
       model.position.y=.10;model.rotation.y=rot;model.scale.setScalar(s);display.add(model);
     }
   }
   for(let i=0;i<9;i++){
     const q=i*2*Math.PI/9+.17*(seed%5),r=22+(i%3)*3.1;
     const g=this.group(root,Math.cos(q)*r,-.7,Math.sin(q)*r);
     let s=2.3+(i%3)*.6;
     if(theme==='space'){
       this.ball(g,i%2?a:c,0,4+i%3*2,0,s,s,s);const h=this.hoop(g,b,0,4+i%3*2,0,s*1.45,s*1.45,s*.14);h.rotation.x=1.1;h.rotation.z=.3;
     }else if(theme==='lava'||theme==='desert'||theme==='ice'){
       for(let j=0;j<3;j++){
         if(theme==='desert'){
           for(let k=0;k<4;k++)this.cube(g,k%2?d:a,(j-1)*s*.9,.42+k*s*.40,0,s*(.68-k*.14),s*.22,s*(.68-k*.14));
         }else if(theme==='lava'){
           this.ball(g,a,(j-1)*s*.68,s*.68+j*.30,0,s*.82,s*1.07,s*.71).rotation.z=(j-1)*.24;
           this.ball(g,c,(j-1)*s*.68,s*1.47+j*.30,0,s*.39,s*.49,s*.38);
         }else this.gem(g,j%2?a:d,(j-1)*s*.65,s*.96+j*.35,0,s*.80,s*1.29,s*.74).rotation.z=(j-1)*.18;
       }
       if(theme==='ice')this.taper(g,d,0,s*1.78,0,s*.35,s*.46,s*.35);
       if(theme==='lava')this.ball(g,b,0,s*2.18,0,s*.31,.27,s*.25);
     }else{
       this.ball(g,a,0,-.1,0,s,.7,s*.79);this.ball(g,theme==='sky'?d:c,0,.35,0,s*.96,.45,s*.76);
       this.prop(g,theme,1.5+(i%3)*.30,i);if(i%2===0){const q=this.group(g,s*.55,.25,-s*.15);this.prop(q,theme,.86,i+1);}
     }
   }
 }
 /** Landmark architecture and readable arena center. Scenery is non-colliding and stays at the rim. */
 court(parent:T.Object3D,f:Surface,theme:Biome,boss:boolean){
   const g=this.group(parent,f.x,f.h,f.z),[a,b,c,d,e]=BIOME_ART[theme].colors;
   const r=Math.min(f.r,f.rz),rr=r*.67;
   for(let i=0;i<20;i++){
     const q=i*Math.PI/10,x=Math.cos(q)*rr,z=Math.sin(q)*rr;
     if(theme==='space'||theme==='castle'||theme==='lava'){
       const t=this.cube(g,i%2?a:c,x,.035,z,.34,.035,.12);t.rotation.y=-q+Math.PI/2;
       if(i%2===0)this.ball(g,b,x,.075,z,.08,.05,.08);
     }else if(theme==='ice'||theme==='crystal'){this.gem(g,i%2?b:d,x,.09,z,.17,.12,.13);}
     else{this.ball(g,i%2?a:d,x,.025,z,.27,.05,.14).rotation.y=-q;}
   }
   for(let i=0;i<6;i++){
     const q=i*Math.PI/3+.4;let x=Math.cos(q)*rr*.60,z=Math.sin(q)*rr*.60;
     this.ball(g,c,x,.014,z,.30,.021,.19).rotation.y=q;
   }
   for(let i=0;i<2;i++){
     const side=i?1:-1,loc=this.group(g,side*f.r*.71,0,-f.rz*.43);
     if(theme==='forest')this.mushroom(loc,e,0,0,1.15,true);
     else if(theme==='lava'){this.prop(loc,theme,1.02,i);this.ball(loc,b,0,.16,0,.55,.12,.54);}
     else if(theme==='space'){this.prop(loc,theme,1.11,i);this.branch(loc,a,[0,0,0],[0,2.45,0],.07);this.ball(loc,b,0,2.45,0,.18);}
     else if(theme==='prehistoric'){
       this.branch(loc,d,[0,0,0],[-.12,1.65,0],.18);
       for(let j=0;j<4;j++)this.branch(loc,d,[0,.4+j*.30,0],[side*.49,.7+j*.31,.17],.10);
       this.ball(loc,a,0,.09,0,.43,.1,.36);
     }else this.prop(loc,theme,1.0,i);
   }
   if(boss){
     this.drum(g,a,0,.013,0,.64,.017);
     for(let j=0;j<8;j++){const q=j*Math.PI/4;const m=this.ball(g,b,Math.cos(q)*.40,.038,Math.sin(q)*.4,.14,.03,.08);m.rotation.y=q;}
     this.gem(g,b,0,.08,0,.20,.10,.20);
   }
   return g;
 }
 gate(p:T.Object3D,theme:Biome){
   const [a,b,c,d,e]=BIOME_ART[theme].colors;
   for(const s of [-1,1]){
     if(theme==='forest'||theme==='candy'){this.mushroom(p,theme==='forest'?e:b,s*1.45,.19,.51);}
     else if(theme==='ocean'){this.branch(p,e,[s*1.2,0,0],[s*1.55,.8,0],.13);this.branch(p,c,[s*1.39,.44,0],[s*1.76,.85,0],.095);}
     else if(theme==='ice'||theme==='crystal'){for(let j=0;j<3;j++)this.gem(p,j%2?b:d,s*(1.22+j*.19),.29+j*.12,0,.12,.42);}
     else if(theme==='haunted'){this.branch(p,a,[s*1.36,0,0],[s*1.36,1.06,0],.06);this.ball(p,b,s*1.36,1.08,0,.18,.21,.18);}
     else if(theme==='space'){this.cube(p,c,s*1.4,.35,0,.16,.35,.15);this.gem(p,b,s*1.4,.82,0,.15,.24);}
     else{this.drum(p,a,s*1.42,.29,0,.15,.28);this.ball(p,b,s*1.42,.65,0,.19);}
   }
 }
 /** Per-biome outfit accessories use the selected hat material for personal color. */
 outfit(parent:T.Object3D,theme:Biome,hat:T.Material){
   const g=this.group(parent),head=this.group(g),[a,b,c,d,e]=BIOME_ART[theme].colors;
   // Backpack silhouettes are obvious in the third-person camera.
   const pack=this.group(g,0,.82,-.42);
   switch(theme){
   case 'forest':
     this.ball(head,hat,0,1.78,0,.65,.24,.61);this.ball(head,e,0,1.97,0,.49,.25,.48);for(let i=0;i<6;i++){const q=i*2.4;this.ball(head,d,Math.cos(q)*.35,2.135,Math.sin(q)*.34,.075,.03,.075);}
     this.cube(pack,a,0,0,-.06,.29,.30,.19);for(const s of [-1,1])this.branch(pack,c,[s*.14,.08,-.13],[s*.27,.49,-.11],.07);this.mushroom(pack,e,0,-.16,.29);break;
   case 'lava':
     this.cube(head,hat,0,1.87,0,.53,.31,.50);this.cube(head,a,0,1.73,.42,.47,.16,.14);this.ball(head,d,0,1.85,.57,.16,.11,.055);
     this.drum(pack,a,0,0,-.08,.29,.32);this.ball(pack,b,0,.04,-.32,.23,.25,.07);this.cube(pack,c,0,-.29,-.12,.28,.10,.17);break;
   case 'candy':
     this.drum(head,hat,0,1.72,0,.53,.12);this.ball(head,d,0,1.94,0,.48,.31,.47);this.ball(head,e,0,2.21,0,.12);
     this.ball(pack,b,0,.04,-.06,.32,.32,.17);for(let i=0;i<6;i++){let q=i*1.047;this.ball(pack,d,Math.cos(q)*.17,.04+Math.sin(q)*.17,-.20,.07,.10,.025).rotation.z=q;}break;
   case 'crystal':
     this.ball(head,hat,0,1.78,0,.55,.27,.53);this.gem(head,b,0,1.94,.40,.15,.22,.10);this.ball(head,d,0,1.75,.50,.13,.10,.08);
     this.cube(pack,a,0,0,-.05,.30,.29,.17);for(let i=0;i<3;i++)this.gem(pack,i%2?b:c,(i-1)*.15,.27+i*.06,-.13,.12,.31,.10);break;
   case 'sky':
     this.ball(head,hat,0,1.74,0,.53,.31,.48);for(let s of [-1,1]){this.ball(head,a,s*.43,1.53,0,.16,.36,.22);this.hoop(head,b,s*.18,1.74,.43,.14);this.ball(head,c,s*.18,1.74,.45,.14,.12,.03);}
     for(let s of [-1,1]){this.ball(pack,d,s*.35,0,-.02,.35,.16,.12).rotation.z=s*.35;this.drum(pack,c,s*.18,-.04,-.15,.10,.25);}break;
   case 'castle':
     this.ball(head,hat,0,1.80,0,.55,.36,.52);this.cube(head,a,0,1.64,.42,.43,.12,.13);this.ball(head,e,0,2.12,-.13,.12,.20,.26);this.hoop(head,b,0,1.80,.49,.13);
     this.cube(pack,a,0,.04,-.10,.32,.38,.10);this.gem(pack,b,0,.04,-.22,.18,.25,.055);break;
   case 'ice':
     this.ball(head,hat,0,1.83,0,.56,.37,.51);this.hoop(head,d,0,1.64,0,.49,.49,.26).rotation.x=Math.PI/2;this.ball(head,d,0,2.18,0,.17);
     for(let s of [-1,1])this.ball(head,d,s*.48,1.49,0,.13,.22,.17);
     this.cube(pack,a,0,0,-.09,.31,.30,.21);this.drum(pack,d,0,.31,-.12,.15,.33).rotation.z=Math.PI/2;break;
   case 'desert':
     this.drum(head,hat,0,1.69,0,.62,.07);this.ball(head,hat,0,1.86,0,.43,.25,.42);this.hoop(head,c,0,1.75,0,.42,.42,.20).rotation.x=Math.PI/2;
     this.cube(pack,a,0,0,-.10,.29,.30,.21);this.drum(pack,d,.29,.05,-.10,.10,.31);this.ball(pack,b,0,.07,-.30,.13,.14,.04);break;
   case 'ocean':
     this.ball(head,hat,0,1.77,0,.54,.33,.51);for(let s of [-1,1]){this.hoop(head,b,s*.18,1.62,.44,.16);this.ball(head,c,s*.18,1.62,.45,.15,.14,.045);}
     this.branch(head,c,[.47,1.42,0],[.55,2.17,0],.07);this.ball(head,b,.55,2.17,0,.09);
     for(let s of [-1,1]){this.drum(pack,a,s*.16,0,-.13,.13,.30);this.drum(pack,b,s*.16,.32,-.13,.10,.065);}break;
   case 'haunted':
     this.drum(head,hat,0,1.66,0,.64,.065);this.taper(head,c,0,2,0,.43,.36,.40).rotation.z=.24;this.ball(head,b,-.1,2.18,.15,.10);
     this.cube(pack,a,0,0,-.1,.25,.29,.17);this.cube(pack,b,0,.02,-.29,.15,.22,.03);this.branch(pack,c,[0,.27,-.13],[0,.47,-.13],.05);break;
   case 'prehistoric':
     this.ball(head,hat,0,1.8,0,.56,.28,.52);for(let i=0;i<3;i++)this.taper(head,d,0,1.98-i*.04,-.26+i*.24,.12,.21,.13);
     this.cube(pack,a,0,0,-.09,.31,.30,.17);this.branch(pack,d,[-.21,-.21,-.28],[.21,.20,-.28],.075);for(const s of [-1,1])this.ball(pack,d,s*.21,s*.20,-.28,.12,.10,.09);break;
   case 'space':
     this.ball(head,hat,0,1.77,0,.57,.37,.55);this.cube(head,a,0,1.64,.43,.45,.15,.13);this.cube(head,b,0,1.65,.55,.37,.11,.04);
     for(let s of [-1,1])this.ball(head,c,s*.53,1.72,0,.11,.17,.17);this.branch(head,d,[.25,1.93,-.04],[.31,2.22,-.04],.035);this.ball(head,b,.31,2.23,-.04,.07);
     this.cube(pack,a,0,0,-.10,.34,.31,.22);this.cube(pack,b,0,.04,-.33,.24,.14,.025);for(let s of [-1,1])this.drum(pack,c,s*.27,-.18,-.14,.10,.22);break;
   }
   // A sculpted garment detail on the front of the existing customizable coat.
   if(theme==='castle'||theme==='space'||theme==='lava'){
     this.cube(g,a,0,.77,.27,.23,.26,.075);
     this.gem(g,b,0,.82,.355,.105,.13,.045);
   }else if(theme==='ocean'){
     this.hoop(g,b,0,.87,.29,.22,.19,.07);
     this.ball(g,c,0,.87,.33,.14,.15,.04);
   }else if(theme==='ice'||theme==='haunted'){
     this.ball(g,d,0,1.02,.09,.39,.10,.31);
     this.ball(g,c,.23,.76,.27,.095,.25,.045).rotation.z=.15;
   }else if(theme==='forest'||theme==='prehistoric'){
     this.ball(g,a,-.16,.75,.31,.055,.33,.035).rotation.z=-.35;
     this.ball(g,b,0,.59,.33,.12,.12,.05);
   }else if(theme==='desert'){
     this.ball(g,d,0,1.03,0,.37,.095,.31);this.cube(g,a,.14,.74,.30,.105,.19,.06);
   }else if(theme==='crystal'){
     this.gem(g,b,0,.77,.35,.16,.27,.075);
   }else if(theme==='sky'){
     for(const side of [-1,1])this.ball(g,d,side*.20,.77,.32,.11,.21,.035);
   }else{
     this.ball(g,d,0,.74,.29,.26,.27,.045);
     for(let i=0;i<3;i++)this.ball(g,e,0,.84-i*.13,.35,.048,.045,.028);
   }
   return {g,head};
 }
 /** Each guardian has a different anatomy, not a recolored common body. Its two
  * primary limbs stay compatible with the existing telegraphed attack animation. */
 guardian(p:T.Object3D,theme:Biome,name:string){
   const b=this.group(p),[a,gold,c,d,e]=BIOME_ART[theme].colors;
   const arms:T.Group[]=[],faceEyes:T.Group[]=[],brows:T.Object3D[]=[];const dark=0x302a3e,eye=0xffedcc;
   let eyeY=2.05,eyeX=.34,eyeZ=.71;
   const eyes=(yy:number,xx:number,zz:number,tilt=.15)=>{
     for(const s of [-1,1]){
       const eg=this.group(b,s*xx,yy,zz);faceEyes.push(eg);
       this.ball(eg,a,0,0,-.025,.265,.30,.15);
       this.ball(eg,eye,0,0,.012,.221,.247,.145);
       this.ball(eg,c,-s*.014,-.021,.131,.127,.154,.061);
       this.ball(eg,dark,-s*.014,-.021,.170,.089,.120,.035);
       this.ball(eg,0xffffff,-.045,.050,.198,.035,.039,.014);
       this.ball(eg,0xffffff,.031,-.06,.198,.014,.018,.010);
       const brow=this.ball(b,a,s*xx,yy+.272,zz-.02,.29,.09,.16);brow.rotation.z=s*tilt;brows.push(brow);
     }
   };
   const paw=(side:number,x:number,y:number,z:number,col:number,kind:'claw'|'wing'|'fist'|'tentacle'|'fin'='fist')=>{
     const arm=this.group(b,side*x,y,z);
     if(kind==='wing'){
       for(let i=0;i<5;i++){const q=this.ball(arm,i%2?col:d,side*(.35+i*.17),-.08-i*.11,0,.31,.50,.15);q.rotation.z=side*(.84+i*.1);}
     }else if(kind==='tentacle'){
       this.tube(arm,col,[[0,0,0],[side*.43,-.40,.08],[side*.85,-.67,.33],[side*1.04,-.42,.55]],[.28,.24,.16,.018]);
       for(let i=0;i<4;i++)this.ball(arm,d,side*(.18+i*.2),-.22-i*.11,.24+i*.06,.10,.10,.035);
     }else if(kind==='claw'){
       this.sculpt(arm,col,[[0,0,0,.25,.23,.23],[side*.29,-.25,.07,.23,.36,.22],[side*.57,-.37,.16,.31,.35,.29]],28,.10);
       for(let i=0;i<2;i++){const finger=this.ball(arm,d,side*(.59+i*.18),-.31,.40,.12,.3,.12);finger.rotation.z=-side*(.18+i*.30);}
     }else if(kind==='fin'){
       this.ball(arm,col,side*.34,-.16,0,.58,.22,.12).rotation.z=side*.45;
     }else{
       this.sculpt(arm,col,[[0,0,0,.32,.32,.30],[side*.21,-.24,0,.35,.47,.34],[side*.34,-.46,.06,.31,.30,.29]],30,.09);this.ball(arm,a,side*.39,-.61,.12,.36,.30,.36);
       for(let i=0;i<3;i++)this.ball(arm,d,side*.39+(i-1)*.15,-.58,.40,.064,.071,.04);
     }arms.push(arm);
   };
   const feet=(col:number,x=.45,y=.22,z=.22)=>{
     for(let side of [-1,1]){
       this.ball(b,col,side*x,y,z,.39,.24,.51);
       for(let j=0;j<3;j++)this.ball(b,d,side*x+(j-1)*.15,y-.015,z+.39,.08,.085,.11);
     }
   };
   switch(theme){
   case 'forest':{
     this.sculpt(b,c,[[0,.93,0,.87,.82,.68],[0,1.52,.04,.59,.49,.51]],36,.13);this.sculpt(b,d,[[0,1.73,.29,.66,.61,.57],[0,1.53,.69,.35,.23,.26]],37,.085);
     this.ball(b,e,0,2.48,0,1.25,.54,1.08);this.ball(b,d,0,2.25,0,1.06,.15,.93);
     for(let i=0;i<11;i++){let q=i*2.4;this.ball(b,d,Math.cos(q)*.84,2.71,Math.sin(q)*.73,.15,.055,.14);}
     for(let s of [-1,1]){this.branch(b,a,[s*.76,2.44,-.44],[s*1.03,3.10,-.32],.11);this.branch(b,a,[s*.96,2.95,-.32],[s*1.30,3.21,-.22],.08);paw(s,.73,1.32,0,c,'claw');}
     feet(a);eyeY=1.90;eyeZ=.79;eyeX=.28;break;}
   case 'lava':{
     this.cube(b,a,0,1.06,0,.94,.85,.72);this.cube(b,c,0,2.10,.05,.66,.54,.60);
     for(let i=0;i<6;i++){let q=i*Math.PI/3;this.cube(b,a,Math.cos(q)*.69,.85,Math.sin(q)*.57,.33,.38,.28).rotation.z=.22*Math.sin(q);}
     this.gem(b,gold,0,1.12,.79,.39,.50,.12);this.branch(b,e,[-.33,.64,.75],[.04,1.21,.79],.065);this.branch(b,gold,[.04,1.21,.79],[.46,1.60,.69],.06);
     for(let s of [-1,1]){this.taper(b,a,s*.47,2.79,0,.30,.48,.28).rotation.z=-s*.21;this.cube(b,a,s*.93,1.45,0,.45,.44,.44);paw(s,1.0,1.39,0,c);}
     feet(a,.53);eyeY=2.19;eyeZ=.63;break;}
   case 'candy':{
     this.drum(b,c,0,.63,0,.94,.58);for(let j=0;j<15;j++){let q=j*2*Math.PI/15;this.ball(b,e,Math.cos(q)*.85,.62,Math.sin(q)*.85,.115,.48,.12);}
     for(let j=0;j<4;j++)this.ball(b,j%2?gold:d,0,1.31+j*.37,0,1.02-j*.18,.36,.90-j*.17);
     this.ball(b,e,0,2.76,0,.29);this.branch(b,c,[0,2.9,0],[.19,3.16,-.1],.052);
     for(let i=0;i<13;i++){let q=i*2.399;this.ball(b,i%2?e:gold,Math.cos(q)*.72,1.32+(i%4)*.28,Math.sin(q)*.65,.095,.035,.075);}
     for(let s of [-1,1])paw(s,.88,1.34,0,e,'fin');
     feet(e,.48);eyeY=1.56;eyeZ=.83;eyeX=.31;break;}
   case 'crystal':{
     this.sculpt(b,a,[[0,1.05,-.17,1.03,.89,.85],[0,1.64,-.25,.72,.53,.65]],40,.13);this.sculpt(b,c,[[0,1.73,.35,.73,.63,.58],[0,1.48,.64,.43,.32,.32]],36,.08);
     for(let i=0;i<7;i++){const q=i*2.4;const m=this.gem(b,i%2?gold:c,Math.cos(q)*.73,1.87+i%3*.37,Math.sin(q)*.60-.24,.31,.90+i%3*.12);m.rotation.z=Math.sin(q)*.42;}
     for(let s of [-1,1]){for(let j=0;j<3;j++)this.branch(b,a,[s*.55,.90,-.48+j*.42],[s*(1.06+j*.07),.19,-.75+j*.68],.16);paw(s,.83,1.25,.25,gold,'claw');}
     this.gem(b,d,0,1.08,.63,.44,.50,.19);eyeY=1.85;eyeZ=.84;eyeX=.28;break;}
   case 'sky':{
     this.sculpt(b,c,[[0,1.04,-.13,.86,.80,.75],[0,1.48,-.04,.63,.55,.57]],36,.115);this.sculpt(b,d,[[0,1.95,.24,.67,.68,.56],[-.38,1.78,.37,.29,.29,.31],[.38,1.78,.37,.29,.29,.31]],37,.09);
     this.ball(b,gold,0,1.6,.78,.29,.19,.28);this.ball(b,a,0,1.50,.79,.24,.075,.22);
     for(let s of [-1,1]){this.taper(b,d,s*.45,2.53,-.04,.22,.45,.20).rotation.z=-s*.31;paw(s,.77,1.66,-.03,d,'wing');}
     for(let j=0;j<4;j++){const q=this.ball(b,gold,(j-1.5)*.23,.69,-.79,.13,.19,.72);q.rotation.y=(j-1.5)*.14;}
     feet(gold);eyeY=2.03;eyeZ=.73;eyeX=.29;break;}
   case 'castle':{
     this.cube(b,a,0,1.13,0,.84,.83,.64);this.cube(b,c,0,2.05,.02,.67,.55,.58);
     this.cube(b,gold,0,1.03,.68,.61,.17,.10);this.gem(b,e,0,1.32,.75,.30,.34,.09);
     this.cube(b,a,0,1.94,.62,.57,.18,.11);for(let i=0;i<5;i++)this.cube(b,d,(i-2)*.17,1.91,.73,.035,.10,.025);
     this.drum(b,gold,0,2.59,0,.59,.095);
     for(let j=0;j<6;j++){let q=j*Math.PI/3;this.cube(b,gold,Math.cos(q)*.52,2.78,Math.sin(q)*.5,.14,.20,.14);}
     for(let s of [-1,1]){this.cube(b,a,s*.91,1.55,0,.39,.36,.44);paw(s,.92,1.35,0,c);}
     feet(a);eyeY=2.19;eyeZ=.64;eyeX=.30;break;}
   case 'ice':{
     this.sculpt(b,d,[[0,1.08,-.10,1.10,.93,.82],[0,1.57,-.11,.91,.65,.70]],40,.16);this.sculpt(b,a,[[0,1.88,.42,.67,.64,.57],[0,1.6,.77,.35,.28,.32]],36,.09);
     for(let s of [-1,1]){this.ball(b,d,s*.69,1.73,.02,.45,.62,.21);this.ball(b,c,s*.72,1.79,.18,.32,.42,.09);
       for(let j=0;j<4;j++){this.ball(b,d,s*(.8+j%2*.13),.65+j*.32,-.15,.25,.31,.28);}paw(s,.88,1.1,0,d,'fist');
       this.branch(b,0xffe4b0,[s*.43,1.50,.70],[s*.71,1.02,1.03],.14);this.branch(b,0xffe4b0,[s*.71,1.02,1.03],[s*.80,1.48,1.11],.095);}
     this.tube(b,a,[[0,1.68,.87],[0,1.33,1.01],[0,1.04,1.12],[0,.98,1.37],[0,1.11,1.43]],[.25,.23,.19,.14,.065]);
     feet(a,.55);eyeY=2.00;eyeZ=.90;eyeX=.26;break;}
   case 'desert':{
     this.sculpt(b,a,[[0,.83,-.10,1.08,.68,.88],[0,1.25,.18,.64,.68,.54]],36,.14);this.sculpt(b,d,[[0,1.80,.37,.66,.61,.59],[0,1.54,.69,.39,.32,.35]],36,.08);
     this.ball(b,gold,0,2.31,.22,.77,.32,.67);
     for(let s of [-1,1]){for(let j=0;j<4;j++)this.cube(b,j%2?c:gold,s*(.57+j*.045),2.06-j*.23,.21,.17,.14,.40);
       this.taper(b,d,s*.51,2.52,.10,.18,.37,.16).rotation.z=-s*.18;paw(s,.91,.86,.19,a,'claw');}
     this.ball(b,a,0,1.54,.91,.32,.22,.23);this.ball(b,c,0,1.63,1.12,.14,.09,.055);
     this.branch(b,a,[0,.67,-.78],[0,1.32,-1.25],.16);this.branch(b,a,[0,1.32,-1.25],[.25,1.83,-.84],.13);
     this.gem(b,gold,0,2.34,.76,.18,.21,.08);feet(a,.61);eyeY=1.98;eyeZ=.89;eyeX=.29;break;}
   case 'ocean':{
     this.sculpt(b,c,[[0,1.55,0,1.02,1.04,.79],[0,.90,.05,.77,.51,.63],[0,1.25,.50,.69,.46,.42]],44,.13);this.ball(b,gold,0,2.43,0,.68,.32,.65);
     for(let j=0;j<5;j++){let q=j*2*Math.PI/5;this.ball(b,d,Math.cos(q)*.53,2.61,Math.sin(q)*.48,.16,.17,.13);}
     for(let s of [-1,1]){paw(s,.85,1.18,0,c,'tentacle');
       for(let j=0;j<3;j++){const z=-.51+j*.44;this.tube(b,c,[[s*.43,1.03,z],[s*.73,.58,z-.16],[s*(.92+j*.13),.26,z-.24],[s*(1.36+j*.11),.15,z+.05]],[.27,.24,.18,.035]);}}
     this.ball(b,e,0,1.2,.75,.27,.18,.10);this.ball(b,d,0,1.24,.86,.12,.08,.045);eyeY=1.92;eyeZ=.75;eyeX=.37;break;}
   case 'haunted':{
     this.sculpt(b,d,[[0,1.64,0,.84,1.07,.69],[0,.83,0,.73,.51,.60],[0,.59,.04,.51,.46,.47]],42,.13);this.ball(b,c,0,2.22,-.16,.87,.79,.71);
     this.ball(b,a,0,2.20,.45,.62,.58,.33);
     for(let j=0;j<8;j++){let q=j*2*Math.PI/8;this.ball(b,j%2?c:d,Math.cos(q)*.63,.71,Math.sin(q)*.50,.31,.59,.28);}
     for(let s of [-1,1])paw(s,.72,1.65,0,d,'wing');
     this.taper(b,c,0,2.90,-.1,.47,.40,.45).rotation.z=.21;this.ball(b,gold,0,1.31,.68,.23,.26,.07);
     eyeY=2.27;eyeZ=.72;eyeX=.26;break;}
   case 'prehistoric':{
     this.sculpt(b,c,[[0,1.03,-.28,.87,.84,.90],[0,1.49,-.10,.63,.61,.57]],40,.13);this.sculpt(b,gold,[[0,1.82,.20,.76,.70,.68],[0,1.63,.58,.63,.42,.61]],40,.11);this.sculpt(b,c,[[0,1.53,.76,.65,.38,.56],[0,1.49,1.02,.52,.26,.37]],37,.085);
     this.ball(b,d,0,1.36,.94,.55,.21,.35);this.ball(b,a,0,1.45,1.12,.45,.065,.17);
     for(let j=0;j<5;j++){const x=(j-2)*.17;this.taper(b,d,x,1.37,1.25,.07,.09,.07).rotation.z=Math.PI;}
     for(let s of [-1,1]){this.ball(b,d,s*.57,.51,.03,.41,.52,.47);paw(s,.65,1.18,.32,c,'claw');}
     this.tube(b,c,[[0,.85,-.84],[0,.68,-1.30],[.15,.57,-1.77],[.38,.67,-2.16]],[.37,.28,.17,.035]);for(let i=0;i<4;i++)this.taper(b,e,0,1.75+i*.06,-.54-i*.33,.20,.30,.18);
     feet(c,.58);eyeY=1.98;eyeZ=.84;eyeX=.31;break;}
   case 'space':{
     this.cube(b,a,0,1.03,0,.82,.72,.58);this.cube(b,c,0,2.06,0,.76,.58,.60);
     this.cube(b,d,0,2.08,.62,.63,.34,.07);this.cube(b,0x29394e,0,2.08,.70,.54,.24,.05);
     this.gem(b,gold,0,1.09,.72,.37,.34,.10);
     for(let s of [-1,1]){this.drum(b,a,s*.76,2.12,0,.26,.18).rotation.z=Math.PI/2;this.ball(b,gold,s*.91,2.12,0,.13,.18,.18);this.branch(b,d,[s*.42,2.55,0],[s*.64,2.96,-.07],.07);this.ball(b,e,s*.64,2.99,-.07,.12);paw(s,.91,1.43,0,a);}
     for(let j=0;j<4;j++)this.cube(b,gold,(j-1.5)*.21,.61,.61,.055,.06,.07);
     feet(a,.49);eyeY=2.11;eyeZ=.75;eyeX=.29;break;}
   }
   eyes(eyeY,eyeX,eyeZ,theme==='haunted'?.3:.15);
   if(name==='Obsidian Titan'){
     for(const side of [-1,1]){this.gem(b,0x262a43,side*.96,1.83,-.24,.48,.65);this.taper(b,0x2b2c39,side*.48,2.99,-.20,.26,.43,.26).rotation.z=-side*.26;}
     this.gem(b,e,0,1.39,.83,.24,.37,.12);
   }
   if(name==='Crown Guardian'){
     this.ball(b,e,0,1.22,-.65,.86,.96,.16);this.gem(b,gold,0,2.9,0,.28,.32,.23);
   }
   if(name==='Shadow Emperor'){
     for(const side of [-1,1]){this.cube(b,a,side*.84,1.34,-.55,.34,.71,.14).rotation.z=-side*.25;this.gem(b,gold,side*1.13,1.57,-.51,.18,.39,.12);}
   }
   if(name==='Storm Griffin'){for(const side of [-1,1])this.ball(b,a,side*.54,2.57,-.03,.22,.40,.18).rotation.z=-side*.35;}
   // Named encounters within a species differ in regalia and model proportions.
   const v=[...name].reduce((n,k)=>n+k.charCodeAt(0),0)%3;
   if(name.includes('Scout')){
     b.scale.x=.89;b.scale.z=.90;
     this.ball(b,gold,0,2.96,0,.15,.20,.12);
   }else if(v===0){
     for(let s of [-1,1])this.gem(b,gold,s*.72,2.52,-.05,.18,.36);
   }else if(v===1){
     this.hoop(b,gold,0,1.0,.77,.22,.22,.22);
   }else{
     this.ball(b,gold,0,2.84,0,.21,.14,.20);
   }
   return {body:b,arms,eyes:faceEyes,brows};
 }
}
