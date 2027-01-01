import {markSolid, SceneryColliders, missionClearance} from './collision.ts';
import * as T from 'three';
import {ENVIRONMENT} from './environment.ts';
import {BIOME_ART,type Biome,type WorldArt} from './worldArt.ts';
import {ExpeditionWorld} from './expeditionWorld.ts';
import {caveLocal,regionalPlan,seeded,type Point,type Surface} from './exploration.ts';
export const OPEN_WORLD_STAGE=102;
export const REGION_SIZE=36;
export const WORLD_WIDTH=REGION_SIZE*4,WORLD_DEPTH=REGION_SIZE*3;
export const WORLD_MIN_X=-WORLD_WIDTH/2,WORLD_MIN_Z=-WORLD_DEPTH/2;
export const REGION_LAYOUT:Biome[][]=[
 ['ice','sky','crystal','space'],
 ['forest','castle','desert','lava'],
 ['prehistoric','candy','ocean','haunted'],
];
const labels:Record<Biome,string>={ice:'Frostspire',sky:'Cloudreach',crystal:'Prism Highlands',space:'Starfall Basin',forest:'Whisperwood',castle:'Royal Citadel',desert:'Sunstone Dunes',lava:'Ember Valley',prehistoric:'Amber Wilds',candy:'Sugarbrook',ocean:'Coral Coast',haunted:'Lantern Hollow'};
const heights:Record<Biome,number>={ice:2.8,sky:3.0,crystal:2.3,space:1.6,forest:1.3,castle:.65,desert:2.0,lava:2.8,prehistoric:2.1,candy:1.0,ocean:.45,haunted:1.8};
export interface RegionPlan {theme:Biome;name:string;row:number;col:number;x:number;z:number;spawn:Point;arena:Surface;guideStart:Surface;coins:Point[];guards:Point[]}
export const REGION_PLANS:RegionPlan[]=REGION_LAYOUT.flatMap((row,r)=>row.map((theme,c)=>{
 const x=WORLD_MIN_X+(c+.5)*REGION_SIZE,z=WORLD_MIN_Z+(r+.5)*REGION_SIZE;
 const rng=seeded(4013+r*337+c*613),coins:Point[]=[];
 // Coins spread between landmark clusters and along different paths, away from the cave and boss court.
 for(let i=0;i<7+(r*4+c)%5;i++){
  const side=i%2?1:-1;
  let px=x+side*(7.6+rng()*6.3),pz=z-11+rng()*23;
  for(let attempt=0;attempt<30&&coins.some(q=>Math.hypot(q.x-px,q.z-pz)<1.15);attempt++){px=x+side*(7.6+rng()*6.3);pz=z-11+rng()*23;}
  coins.push({x:px,z:pz,h:0});
 }
 return {theme,name:labels[theme],row:r,col:c,x,z,spawn:{x:x-4,z:z+1,h:0},arena:{x:x+3,z:z-9,h:0,r:5.7,rz:5.7},guideStart:{x:x-2,z:z-3,h:0,r:2.8,rz:2.8},coins,
 guards:[{x:x-9,z:z-7,h:0},{x:x+9,z:z+3,h:0},{x:x-10,z:z+9,h:0}]};
}));
export const START_REGION=REGION_PLANS.find(r=>r.theme==='forest')!;
export function inOverworld(x:number,z:number,margin=0){return x>=WORLD_MIN_X+margin&&x<=-WORLD_MIN_X-margin&&z>=WORLD_MIN_Z+margin&&z<=-WORLD_MIN_Z-margin;}
export function regionAt(x:number,z:number){
 const c=Math.min(3,Math.max(0,Math.floor((x-WORLD_MIN_X)/REGION_SIZE))),r=Math.min(2,Math.max(0,Math.floor((z-WORLD_MIN_Z)/REGION_SIZE)));
 return REGION_PLANS[r*4+c];
}
const regionCaves=REGION_PLANS.map((r,i)=>regionalPlan(201+i,r.theme,r.x,r.z));
// Move pickups and patrols out of new footprints without renumbering old coin receipts.
for(const [i,region] of REGION_PLANS.entries()){
 const plan=regionCaves[i],rng=seeded(i*955+11);
 const clear=(x:number,z:number)=>{
  const {u,v}=caveLocal(plan,x,z);
  return Math.abs(u)>5.75||v< -5.85||v>6;
 };
 const existing=[...region.guards,...region.coins];
 for(const q of existing){
  if(clear(q.x,q.z))continue;
  let placed=false;
  for(let j=0;j<512&&!placed;j++){
   const dx=rng()*26-13,dz=rng()*26-13,x=region.x+dx,z=region.z+dz;
   if(!clear(x,z)||Math.abs(dx)<2||Math.abs(dz)<2||Math.hypot(dx-3,dz+9)<7||
    Math.hypot(dx+2.75,dz-1.7)<2||Math.hypot(dx-5,dz-2)<2||Math.hypot(dx-10,dz+6)<2||
    Math.hypot(dx-4,dz-9)<4.5||existing.some(o=>Math.hypot(o.x-x,o.z-z)<1.8))continue;
   q.x=x;q.z=z;placed=true;
  }
  if(!placed)throw Error('No clear cave perimeter in '+region.name);
 }
}
const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
// A continuous, shared heightfield. Crossroads and all playable sites are flat;
// corner uplands vary by biome, tapering exactly to zero at region boundaries.
function sample(x:number,z:number){
 const r=regionAt(x,z),dx=Math.abs(x-r.x),dz=Math.abs(z-r.z);
 const rise=(d:number)=>smooth((d-10)/4)*smooth((18-d)/4);
 const pool=Math.hypot(x-SWIM_SITE.x,z-SWIM_SITE.z);
 if(pool<SWIM_SITE.r)return -3.15*(1-smooth((pool-1.4)/2.1));
 const climb=Math.hypot(x-CLIMB_SITE.x,z-CLIMB_SITE.z);
 if(climb<CLIMB_SITE.r)return 1.8*(1-smooth((climb-.7)/2.8));
 const {u,v}=caveLocal(regionCaves[4*r.row+r.col],x,z);
 const edge=Math.max(Math.abs(u)-5.5,Math.abs(v-.9)-5.3);
 return heights[r.theme]*rise(dx)*rise(dz)*smooth(edge/2);
}
// Authored, optional traversal sites: never grant climbing on generic scenery or cave seals.
export const SWIM_SITE={x:22,z:45,r:3.5,water:-.22};
export const CLIMB_SITE={x:-14,z:10,r:3.5};
export function traversalAt(x:number,z:number):'swim'|'climb'|undefined{
 if(Math.hypot(x-SWIM_SITE.x,z-SWIM_SITE.z)<SWIM_SITE.r&&overworldHeight(x,z)<-.36)return 'swim';
 if(Math.hypot(x-CLIMB_SITE.x,z-CLIMB_SITE.z)<CLIMB_SITE.r)return 'climb';
}
/** Matches the actual mesh triangles, not a different smoothing function. */
export function overworldHeight(x:number,z:number){
 if(!inOverworld(x,z))return -5;
 const ix=Math.min(-WORLD_MIN_X-1,Math.floor(x)),iz=Math.min(-WORLD_MIN_Z-1,Math.floor(z)),u=x-ix,v=z-iz;
 const a=sample(ix,iz),b=sample(ix+1,iz),c=sample(ix,iz+1),d=sample(ix+1,iz+1);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
function tintAt(x:number,z:number){
 const fc=(x-WORLD_MIN_X)/REGION_SIZE-.5,fr=(z-WORLD_MIN_Z)/REGION_SIZE-.5;
 const c0=Math.floor(fc),r0=Math.floor(fr);
 const lerpC=smooth((fc-c0-.38)/.24),lerpR=smooth((fr-r0-.38)/.24);
 const color=(r:number,c:number)=>new T.Color(ENVIRONMENT[REGION_LAYOUT[Math.max(0,Math.min(2,r))][Math.max(0,Math.min(3,c))]].top);
 const col=color(r0,c0).lerp(color(r0,c0+1),lerpC).lerp(color(r0+1,c0).lerp(color(r0+1,c0+1),lerpC),lerpR);
 const local=regionAt(x,z);const path=Math.min(Math.abs(x-local.x),Math.abs(z-local.z));
 col.lerp(new T.Color(0xd6b894),.64*(1-smooth((path-1.0)/1.1)));
 const localX=x-local.x,localZ=z-local.z;
 const style=local.theme==='desert'?.065*Math.sin(localX*.55+localZ*.22):local.theme==='ocean'?.05*Math.sin(localZ*.88+Math.cos(localX*.4)):local.theme==='lava'?.07*Math.cos(localX*.63-localZ*.72):.035*Math.sin(x*.43+z*.28);
 const fade=smooth((18-Math.abs(localX))/3)*smooth((18-Math.abs(localZ))/3);
 return col.multiplyScalar(.97+style*fade+.018*Math.cos(x*1.31-z*.72));
}
export function regionGeometry(r:RegionPlan){
 const side=REGION_SIZE,n=side+1,positions:number[]=[],colors:number[]=[],normals:number[]=[],indices:number[]=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=r.x-side/2+i,z=r.z-side/2+j,h=sample(x,z),color=tintAt(x,z);
  positions.push(x,h,z);colors.push(color.r,color.g,color.b);
  const normal=new T.Vector3(sample(x-1,z)-sample(x+1,z),2,sample(x,z-1)-sample(x,z+1)).normalize();
  normals.push(normal.x,normal.y,normal.z);
  if(i<side&&j<side){const a=j*n+i,b=a+1,c=a+n,d=c+1;indices.push(a,c,b,b,c,d);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const FEATURE_LAYOUTS:Record<Biome,number[][]>={
 forest:[[-13,-10],[-10,-13],[-12,8],[-8,13],[11,-11],[13,-4],[11,8],[3,14],[-14,1]],
 castle:[[-12,-12],[-12,-5],[-12,7],[12,-12],[12,-5],[12,7],[-5,14],[5,14],[0,-14]],
 desert:[[-13,-12],[-9,-10],[12,-12],[11,10],[7,13],[-13,8],[-8,12]],
 lava:[[-12,-13],[-14,-7],[-13,9],[12,-12],[13,-5],[12,12],[6,14],[-3,14]],
 candy:[[-12,-4],[-9,-12],[-13,5],[-9,12],[12,-5],[9,-13],[13,4],[9,12],[0,14]],
 crystal:[[-14,-13],[-11,-10],[-13,4],[-11,13],[12,-12],[14,-7],[12,11],[7,14]],
 sky:[[-12,-12],[-10,2],[12,-10],[13,8],[-11,12],[-1,14],[9,13]],
 ice:[[-13,-13],[-11,-8],[-13,5],[-12,13],[11,-12],[13,-4],[12,7],[11,14],[-4,14]],
 ocean:[[-13,-9],[-13,1],[-11,9],[-6,14],[0,14],[7,14],[12,10],[13,2],[11,-11]],
 haunted:[[-12,-13],[-13,-7],[-11,4],[-13,11],[13,-13],[11,5],[12,11],[-4,14],[5,14]],
 prehistoric:[[-13,-12],[-13,-5],[-11,1],[-14,8],[-8,13],[11,-12],[13,-8],[13,0],[11,8],[5,14]],
 space:[[-13,-13],[-13,0],[-13,13],[13,-13],[13,0],[13,13],[-7,13],[7,13],[0,-14]],
};
export interface OpenRegion {plan:RegionPlan;root:T.Group;expedition:ExpeditionWorld}
export class OverworldMap {
 readonly regions:OpenRegion[]=[];
 readonly solids=new SceneryColliders();
 constructor(a:WorldArt,readonly root:T.Group){
  for(const [index,plan] of REGION_PLANS.entries()){
   const mesh=new T.Mesh(regionGeometry(plan),a.environment.terrainMat);mesh.name='terrain-'+plan.theme;mesh.receiveShadow=true;root.add(mesh);
   const g=a.group(root),theme=plan.theme;g.name='region-'+theme;
   // Place distinct landmark districts at the corners and route junctions, plus scattered detail.
   const cave=regionCaves[index];
   const inCave=(dx:number,dz:number)=>{
    const {u,v}=caveLocal(cave,plan.x+dx,plan.z+dz);
    return Math.abs(u)<5.4&&v>-4.1&&v<5.6;
   };
   const points=FEATURE_LAYOUTS[theme];
   for(const [i,[dx,dz]] of points.entries()){
    if(inCave(dx,dz))continue;
    const x=plan.x+dx,z=plan.z+dz,h=overworldHeight(x,z),part=a.group(g,x,h,z);
    part.rotation.y=(index*.91+i*2.39)%(Math.PI*2);
    part.scale.setScalar(i<4?1.35+(index%3)*.15:.67+(i%3)*.20);
    a.environment.feature(g,part,theme,i,i<4);
   }
   // A large signature landmark makes each region recognizable from a neighboring region.
   const lx=plan.x+(inCave(-11,-4)?11:-11),lz=plan.z-4,land=a.group(g,lx,overworldHeight(lx,lz),lz);
   land.scale.setScalar(1.9);a.prop(land,theme,1,0);
   const [base,accent,detail,other,trim]=BIOME_ART[theme].colors;
   // Wayfinding cairns at all four entrances, not gates or loading portals.
   for(const [dx,dz] of [[-16,0],[16,0],[0,-16],[0,16]]){
    const mark=a.group(g,plan.x+dx,0,plan.z+dz);markSolid(mark);a.drum(mark,base,0,.13,0,.43,.26);
    a.branch(mark,detail,[0,.1,0],[0,1.65,0],.10);a.gem(mark,accent,0,1.85,0,.22,.29,.22);
   }
   // Small scattered flora, rocks, and themed surface details beside trails.
   const rng=seeded(718+index*39);
   for(let i=0;i<32;i++){
    const dx=(rng()-.5)*30,dz=(rng()-.5)*30;
    if(inCave(dx,dz)||Math.hypot(plan.x+dx-SWIM_SITE.x,plan.z+dz-SWIM_SITE.z)<4.4||Math.hypot(plan.x+dx-CLIMB_SITE.x,plan.z+dz-CLIMB_SITE.z)<4.4||Math.abs(dx)<2||Math.abs(dz)<2||Math.abs(dx)<7&&Math.abs(dz)<14||Math.hypot(dx-3,dz+9)<6.5)continue;
    const x=plan.x+dx,z=plan.z+dz,h=overworldHeight(x,z);
    const loc=a.group(g,x,h,z);markSolid(loc);
    if(theme==='ice'||theme==='crystal'||theme==='space'){a.gem(loc,accent,0,.22,0,.15,.36,.17);}
    else if(theme==='castle'||theme==='desert'){a.cube(loc,trim,0,.055,0,.24,.065,.17);}
    else {a.ball(loc,base,0,.09,0,.23,.11,.20);a.ball(loc,detail,.09,.22,0,.10,.19,.10);}
   }
   if(theme==='forest'||theme==='prehistoric'){
    for(let i=0;i<20;i++){
     const side=i%2?1:-1,dx=side*(3.7+(i%5)*.77),dz=-14+(Math.floor(i/2))*3.1;
     if(inCave(dx,dz)||Math.abs(dz)<2.1||Math.hypot(dx-3,dz+9)<6.4)continue;
     const x=plan.x+dx,z=plan.z+dz;
     a.environment.foliagePatch(g,x,overworldHeight(x,z),z,i,theme);
    }
   }
   if(['forest','prehistoric','ocean'].includes(theme)){
    const side=theme==='forest'?-1:1;
    const points:[number,number][]=[[side*15,5],[side*13.5,8],[side*11.5,11],[side*12.6,14],[side*15,16]].map(([dx,dz])=>[plan.x+dx,plan.z+dz]);
    a.environment.river(g,points,theme,overworldHeight);
   }
   if(theme==='ocean'){
    const water=new T.Mesh(new T.CircleGeometry(2.95,48),new T.MeshStandardMaterial({color:0x54b9c5,roughness:.23,metalness:.06,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide}));
    water.rotation.x=-Math.PI/2;water.position.set(SWIM_SITE.x,SWIM_SITE.water,SWIM_SITE.z);water.name='Swimmable tidal pool';g.add(water);
    for(let j=0;j<7;j++){const q=j*Math.PI*2/7;a.ball(g,0x9abcb1,SWIM_SITE.x+3.6*Math.cos(q),.10,SWIM_SITE.z+3.6*Math.sin(q),.26,.17,.22);}
   }
   if(theme==='castle'){
    for(let j=0;j<8;j++){const z=CLIMB_SITE.z-2.7+j*.28;const x=CLIMB_SITE.x; a.cube(g,0xc49b68,x,overworldHeight(x,z)+.047,z,.56,.06,.10);}
   }
   const expedition=new ExpeditionWorld(a,g,index+201,theme,plan.guideStart,{continuous:true,plan:cave});
   // Move the spread-out pickup heights to their exact terrain surface.
   plan.coins.forEach(q=>q.h=overworldHeight(q.x,q.z));plan.guards.forEach(q=>q.h=overworldHeight(q.x,q.z));
   this.solids.addScene(g,[...plan.coins,...plan.guards,plan.spawn,{x:plan.x+5,z:plan.z+2,h:overworldHeight(plan.x+5,plan.z+2)},...missionClearance(expedition.plan)]);
   this.regions.push({plan,root:g,expedition});
  }
 }
 region(x:number,z:number){const plan=regionAt(x,z);return this.regions.find(r=>r.plan===plan)!;}
 updateVisibility(x:number,z:number,distance=58){
  // Geometry remains connected; distant decoration is culled, never a separate level.
  for(const r of this.regions)r.root.visible=Math.abs(r.plan.x-x)<distance&&Math.abs(r.plan.z-z)<distance;
 }
 objectSupport(x:number,z:number,y:number){
  let top=-Infinity;for(const r of this.regions)if(Math.hypot(r.plan.x-x,r.plan.z-z)<23)top=Math.max(top,r.expedition.objectSupport(x,z,y));return top;
 }
 blocked(x:number,z:number,y:number,from?:T.Vector3){
  if(!inOverworld(x,z,.35))return true;
  return this.solids.blocked(x,z,y,from)||this.regions.some(r=>Math.hypot(r.plan.x-x,r.plan.z-z)<23&&(r.expedition.blocked(x,z,y)||r.expedition.objectBlocked(x,z,y,from)));
 }
}
