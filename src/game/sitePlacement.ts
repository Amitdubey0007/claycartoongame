import {overworldHeight,traversalAt,type RegionPlan} from './overworld.ts';
import type {Point} from './exploration.ts';

// Each target uses the same half-unit lattice. Search outward until no unseen
// cell can beat the best distance. Avoid sorting entire regions per marker.
export function sitePicker(plan:RegionPlan, blocked:(x:number,z:number,h:number)=>boolean,
  reserved:Point[],spacing:number,arenaMargin:number,clearance:number){
  const occupied=reserved.slice();
  return (dx:number,dz:number):Point=>{
    const cx=plan.x+dx,cz=plan.z+dz;
    let best=Infinity,chosen:Point|undefined;
    for(let radius=0;radius<=56;radius++){
      const inspect=(i:number,j:number)=>{
        const d=i*i+j*j;
        if(d>=best)return;
        const x=cx+i*.5,z=cz+j*.5;
        if(Math.abs(x-plan.x)>14||Math.abs(z-plan.z)>13)return;
        if((x-plan.arena.x)**2+(z-plan.arena.z)**2<(plan.arena.r+arenaMargin)**2)return;
        if(occupied.some(p=>(x-p.x)**2+(z-p.z)**2<spacing*spacing))return;
        const h=overworldHeight(x,z);
        if(Math.abs(h)>.18||traversalAt(x,z)||blocked(x,z,h)||
          blocked(x-clearance,z,h)||blocked(x+clearance,z,h)||
          blocked(x,z-clearance,h)||blocked(x,z+clearance,h))return;
        best=d;chosen={x,z,h};
      };
      for(let i=-radius;i<=radius;i++){
        if(Math.abs(i)===radius)for(let j=-radius;j<=radius;j++)inspect(i,j);
        else {inspect(i,-radius);inspect(i,radius);}
      }
      if(chosen&&best<=(radius+1)**2){occupied.push(chosen);return chosen;}
    }
    throw Error('No clear site in '+plan.theme);
  };
}
