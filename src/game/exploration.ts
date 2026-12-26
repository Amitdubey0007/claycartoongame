import type {WorldSpec} from './types';

export type Point = {x:number;z:number;h:number};
export type Surface = Point & {r:number;rz:number;shape?:'ellipse'|'box'};
export type QuestKind = 'relic'|'lanterns'|'supplies';
export interface ExpeditionPlan {
 kind:QuestKind;title:string;guide:string;brief:string;reward:number;
 angle:number;floors:Surface[];npc:Point;gate:Point;cave:Point;targets:Point[];props:Point[];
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
/** Side branch goes behind the start, never crosses the main route. Overlapping
 * walkable clay platforms create a continuous, reversible route. */
export function expeditionPlan(level:number,theme:WorldSpec['theme'],start:Surface):ExpeditionPlan{
 const rng=seeded(level*7919),angle=(level%2?-1:1)*(.40+rng()*.48);
 const dx=Math.sin(angle),dz=Math.cos(angle),extent=Math.min(start.r/Math.max(.01,Math.abs(dx)),start.rz/dz);
 const radius=start.shape==='box'?extent:1/Math.sqrt((dx/start.r)**2+(dz/start.rz)**2);
 const a=radius+.95,b=radius+3.4,c=radius+7.0;
 const bend=level%4===0?0:level%4===1?1.05:level%4===2?-1.05:.50;
 const offset=(distance:number)=>distance<=a?0:distance<b?bend*(distance-a)/(b-a):bend;
 const at=(distance:number,side=0):Point=>({x:start.x+dx*distance+dz*(side+offset(distance)),z:start.z+dz*distance-dx*(side+offset(distance)),h:start.h});
 const floors:Surface[]=[{...at(a),r:2.15,rz:2.15,shape:level%4===0?'box':undefined},{...at(b),r:2.25,rz:2.25,shape:level%4===2?'box':undefined},{...at(c),r:4.0,rz:4.0,shape:level%4===3?'box':undefined}];
 const kind:QuestKind=(['relic','lanterns','supplies'] as const)[level%3];
 const title=caveNames[theme];
 const targets=kind==='relic'?[at(c+1.7)]:kind==='lanterns'?[at(c-.65,-1.45),at(c+.55,1.5),at(c+2.15)]:[at(c+.2,-1.5),at(c+.3,1.5),at(c+2.05)];
 return {kind,title,guide:guides[theme],angle,floors,npc:at(a,.65),gate:at(c-2.1),cave:at(c+.65),targets,
 props:[at(b,-.9),at(c-.75,1.65),at(c+1.3,-2.0)],reward:12+level%5*2,
 brief:kind==='relic'?'Find the lost keepsake in the hidden cave.':kind==='lanterns'?'Relight the three ancient crystals in the cave.':'Smash the three sealed supply crates inside the cave.'};
}
export function questClaimed(claimed:number[],level:number){return claimed.includes(level);}
export function claimQuest(claimed:number[],level:number){return questClaimed(claimed,level)?claimed:[...claimed,level];}

/** A cave is a sealed horizontal footprint at every altitude, not a low obstacle.
 * Once opened the front passage is clear, but cliff/side/back walls remain solid. */
export function caveBlocked(plan:ExpeditionPlan,sealed:boolean,x:number,z:number){
 const dx=x-plan.cave.x,dz=z-plan.cave.z,a=plan.angle;
 const u=dx*Math.cos(a)-dz*Math.sin(a),v=dx*Math.sin(a)+dz*Math.cos(a);
 // Include the mouth immediately in front of the arch and every possible roof/side approach.
 if(sealed)return Math.abs(u)<2.55&&v>=-3.3&&v<=2.85;
 const wall=Math.abs(u)>=1.73&&Math.abs(u)<2.55&&v>=-2.35&&v<=2.85;
 const rear=Math.abs(u)<2.55&&v>=1.95&&v<=2.85;
 const front=Math.abs(u)>=1.32&&Math.abs(u)<2.55&&v>=-2.60&&v<=-1.85;
 return wall||rear||front;
}
