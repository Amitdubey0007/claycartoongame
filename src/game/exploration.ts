import type {WorldSpec} from './types';

export type Point = {x:number;z:number;h:number};
export type Surface = Point & {r:number;rz:number;shape?:'ellipse'|'box';effect?:'crumble'|'spring'};
export const CAVE_TASKS=['relic','lanterns','supplies','echo','wisps','rush'] as const;
export type QuestKind=typeof CAVE_TASKS[number];
export interface ExpeditionPlan {
 kind:QuestKind;title:string;guide:string;brief:string;reward:number;
 clue:string;chest:Point;key:number[];angle:number;floors:Surface[];npc:Point;gate:Point;cave:Point;targets:Point[];props:Point[];
}
const tau=Math.PI*2;
export function seeded(seed:number){
 let n=seed>>>0;
 return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export const onSurface=(p:Surface,x:number,z:number,margin=.3)=>{
 const a=Math.abs(x-p.x)/(p.r-margin),b=Math.abs(z-p.z)/(p.rz-margin);
 return p.shape==='box'?a<=1&&b<=1:a*a+b*b<=1;
};
/** Deterministic but independently composed scatter; no repeat of the old center +/- pair. */
export function coinLayout(level:number,spec:WorldSpec):Point[]{
 const rng=seeded(level*977+31),result:Point[]=[];
 const layout=['arc','zigzag','pocket','split','single','crescent','trail','asymmetry'] as const;
 spec.path.forEach(([x,z,r,h],i)=>{
   const art=spec.design?.floors[i],surface:Surface={x,z,h,r,rz:art?.depth??r,shape:art?.shape};
   const first=i===0,last=i===spec.path.length-1;
   const mode=layout[(level+i*3)%layout.length];
   const optional=spec.design?.objective!=='coins';
   const count=first?(optional&&level%6===0?0:1+level%3):last?1+Math.floor(rng()*3):art?.effect==='spring'?1:1+Math.floor(rng()*(r>4?4:2));
   const theta=rng()*tau,side=rng()>.5?1:-1;
   const local:Point[]=[];
   const valid=(px:number,pz:number)=>onSurface(surface,px,pz,.53)&&
     (!first||Math.hypot(px-x,pz-(z+1.5))>.94)&&
     !spec.design?.walls?.some(([wx,wz,wy,w,d,hh])=>h>=wy-.15&&h<wy+hh&&Math.abs(px-wx)<w/2+.55&&Math.abs(pz-wz)<d/2+.55)&&
     !spec.design?.markers?.some(([mx,mz,mh])=>Math.abs(h-mh)<.3&&Math.hypot(px-mx,pz-mz)<.8)&&
     !local.some(p=>Math.hypot(px-p.x,pz-p.z)<.94);
   for(let j=0;j<count;j++){
     for(let tries=0;tries<36;tries++){
       let a=theta,rad=.4;
       if(tries===0){
         const t=count===1?0:j/(count-1);
         switch(mode){
           case 'arc':a+=-1+t*2;rad=.60;break;
           case 'zigzag':a+=j%2?1:-1;rad=.24+t*.39;break;
           case 'pocket':a+=t*.62;rad=.42+t*.23;break;
           case 'split':a+=j%2*Math.PI+t*.28;rad=.57;break;
           case 'single':a+=j*2.4;rad=.21+t*.31;break;
           case 'crescent':a+=-.75+t*1.5;rad=.63;break;
           case 'trail':a+=j%2*.33;rad=.12+t*.55;break;
           case 'asymmetry':a+=side*j*1.18;rad=.3+t*.34;break;
         }
       }else{a=rng()*tau;rad=.12+rng()*.57;}
       // Spring pad must be reachable at launch; all other coins sit off-center.
       if(art?.effect==='spring'){a=theta;rad=.25;}
       const px=x+Math.cos(a)*r*rad,pz=z+Math.sin(a)*surface.rz*rad;
       if(valid(px,pz)){local.push({x:px,z:pz,h});break;}
     }
   }
   result.push(...local);
 });
 return result;
}
const guides:Record<WorldSpec['theme'],string>={forest:'Moss the Forager',lava:'Cinder the Smith',candy:'Taffy the Baker',crystal:'Gemma the Miner',sky:'Nimbus the Pilot',castle:'Sir Pebble',ice:'Floe the Ranger',desert:'Saffron the Archivist',ocean:'Coral the Diver',haunted:'Wick the Lantern Keeper',prehistoric:'Fern the Fossil Hunter',space:'Orbit the Technician'};
const caveNames:Record<WorldSpec['theme'],string>={forest:'Rootburrow',lava:'Ember Grotto',candy:'Sugar Hollow',crystal:'Prism Vault',sky:'Wind Hollow',castle:'Sealed Dungeon',ice:'Glacier Grotto',desert:'Buried Tomb',ocean:'Pearl Grotto',haunted:'Forgotten Crypt',prehistoric:'Fossil Den',space:'Derelict Outpost'};
export function cavePoint(c:Point,angle:number,u:number,v:number):Point{
 return {x:c.x+Math.cos(angle)*u+Math.sin(angle)*v,z:c.z-Math.sin(angle)*u+Math.cos(angle)*v,h:c.h};
}
export function caveLocal(p:ExpeditionPlan,x:number,z:number){
 const dx=x-p.cave.x,dz=z-p.cave.z,a=p.angle;
 return {u:dx*Math.cos(a)-dz*Math.sin(a),v:dx*Math.sin(a)+dz*Math.cos(a)};
}
type Theme=WorldSpec['theme'];
const signs:Record<Theme,string>={
 forest:'red mushroom twins',lava:'split basalt horns',candy:'striped sugar columns',
 crystal:'violet crystal fans',sky:'cloud pillars',castle:'twin watchtowers',
 ice:'ice spires',desert:'turquoise sunstones',ocean:'coral branches',
 haunted:'amber lanterns',prehistoric:'curved tusks',space:'mint signal lights'
};
const cardinal=['north','northeast','east','southeast','south','southwest','west','northwest'];
function chamber(level:number,theme:Theme,npc:Point,cave:Point,angle:number,floors:Surface[],route:string):ExpeditionPlan{
 const at=(u:number,v:number)=>cavePoint(cave,angle,u,v);
 const kind=CAVE_TASKS[level%6],rng=seeded(775*level+1);
 const side=rng()<.5?1:-1,shift=rng()*.65;
 const gate=at(0,-2.75);
 const targets=kind==='relic'?[at(2.45*side,2.55-shift)]:[at(-2.42*side,-.7+shift),at(2.4*side,.8-shift),at(-2.0*side,2.65)];
 const key=[0,1,2];for(let i=2;i>0;i--){const j=Math.floor(rng()*(i+1));[key[j],key[i]]=[key[i],key[j]];}
 const brief={
   relic:'Find the golden keepsake.',lanterns:'Relight the three ancient crystals.',supplies:'Smash the three bound crates.',
   echo:'Play the three numbered chimes in the order shown.',wisps:'Catch the three drifting fireflies.',rush:'Light three beacons in 12 seconds.'
 }[kind];
 const heading=cardinal[(8+Math.round(Math.atan2(gate.x-npc.x,npc.z-gate.z)*4/Math.PI))%8];
 const clue=route+' Look for the '+signs[theme]+'.';
 return {kind,title:caveNames[theme],guide:guides[theme],angle,floors,npc,gate,cave,targets,
  props:[at(2.2,-4.25),at(2.95*side,-1.4),at(-3.12*side,1.1)],
  chest:at(.84*side,3.29),key,reward:12+level%5*2,brief,
  clue:clue.replace('{direction}',heading)};
}

// Keep routes stable on retry. Use an outer edge of a solid island so a
// side path cannot replace a disappearing tile or block a ferry.
export function expeditionPlan(level:number,theme:Theme,start:Surface,route:Surface[]=[start],avoid:Point[]=[]):ExpeditionPlan{
 const rng=seeded(level*7919);
 const options=route.slice(1,-1).filter(f=>!f.effect);
 // Vary the fork and its bend without covering another step of an ascent.
 const anchorIndex=Math.floor(rng()*options.length);
 const design=(anchor:Surface)=>{
  const side=anchor.x===0?(rng()>.5?1:-1):Math.sign(anchor.x);
  const angle=side*(Math.PI/2+(rng()-.5)*.38);
  const extent=anchor.r/Math.abs(Math.sin(angle)),bend=(rng()-.5)*2.15;
  const at=(d:number,k=0)=>cavePoint(anchor,angle,k,extent+d);
  const c=at(9.5+rng()*1.8,bend);
  const floors:Surface[]=[{...at(.9),r:2.25,rz:2.25},{...at(3.88,bend*.6),r:2.35,rz:2.35},{...at(6.3,bend),r:2.25,rz:2.25},
    {...cavePoint(c,angle,0,.9),r:6.15,rz:6.15,shape:'box'}];
  const lookout=cavePoint(start,-side*Math.PI/2,0,start.r+.76);
  const candidate={...lookout,r:1.76,rz:1.76};
  let npc=at(.9,.9);
  if((route.length>1||level<=4)&&avoid.every(q=>Math.hypot(q.x-lookout.x,q.z-lookout.z)>1.25)){
   npc=lookout;floors.push(candidate);
  }
  return {anchor,side,angle,c,floors,npc};
 };
 const fits=(path:ReturnType<typeof design>)=>path.floors.every((f,i)=>route.every(q=>{
  if(q===path.anchor||i===4&&q===start)return true;
  // At equal heights a small branch overlap is fine, except for special tiles.
  if(i!==3&&q.h===f.h&&!q.effect)return true;
  const dx=Math.abs(f.x-q.x),dz=Math.abs(f.z-q.z);
  if(f.shape==='box'||q.shape==='box')return dx>f.r+q.r||dz>f.rz+q.rz;
  return Math.hypot(dx,dz)>f.r+Math.max(q.r,q.rz);
 }));
 let path=design(options[anchorIndex]??start);
 for(let i=1;i<=options.length*3&&!fits(path);i++)path=design(options[(anchorIndex+i)%options.length]);
 if(!fits(path))path=design(start);
 const {anchor,side,angle,c,floors,npc}=path;
 const location=anchor===start?'near the start':anchor.r>7?'beside the maze':anchor.h>=2?'on the upper terraces':
  anchor.z<0?'on the far half of the route':'before the halfway point';
 return chamber(level,theme,npc,c,angle,floors,'Find a '+(side>0?'right':'left')+' fork '+location+'.');
}

// Hand-placed across the four flanks of each kingdom. Local +Z runs
// through the entrance into the chamber. All sit on flat terrain.
const sites:Record<Theme,[number,number,number]>={
 forest:[10,5,1],ice:[-9,-9,2],sky:[.5,10,0],crystal:[-10,4,-1],
 space:[-9,-6,-1],castle:[-10,6,-1],desert:[8,10,0],lava:[10,4,1],
 prehistoric:[-5,10,0],candy:[10,7,1],ocean:[-10,-4,-1],haunted:[-9,9,0]
};
export function regionalPlan(level:number,theme:Theme,x:number,z:number):ExpeditionPlan{
 const [dx,dz,turn]=sites[theme];
 const npc={x:x-2.75,z:z+1.7,h:0};
 const c={x:x+dx,z:z+dz,h:0};
 return chamber(level,theme,npc,c,turn*Math.PI/2,[],'Search {direction} from the guide.');
}

export function questClaimed(claimed:number[],level:number){return claimed.includes(level);}
export function claimQuest(claimed:number[],level:number){return questClaimed(claimed,level)?claimed:[...claimed,level];}

/** A cave is a sealed horizontal footprint at every altitude, not a low obstacle.
 * Once opened the front passage is clear, but cliff/side/back walls remain solid. */
export function caveBlocked(plan:ExpeditionPlan,sealed:boolean,x:number,z:number){
 const {u,v}=caveLocal(plan,x,z);
 if(Math.abs(u)>4.85||v< -3.3||v>5.1)return false;
 return sealed||Math.abs(u)>=3.68||v>=4.03||(v<=-1.96&&Math.abs(u)>=1.40);
}
