import {inOverworld,overworldHeight,traversalAt,type OverworldMap} from './overworld.ts';
import type {WorldSpec} from './types';

type Spot={x:number;z:number};
// Test against reset spawn positions too. On reload, enemies, gates and crates
// may have returned to their original places, and the player must be on foot.
export function safeGround(map:OverworldMap,theme:WorldSpec['theme'],pos:Spot,
  enemies:Spot[]=[],hazards:Spot[]=[]){
  const {x,z}=pos;
  if(!inOverworld(x,z,1)||traversalAt(x,z))return;
  const {plan,expedition}=map.region(x,z);
  const near=(q:Spot,r:number)=>Math.hypot(q.x-x,q.z-z)<r;
  if(plan.theme!==theme||near(plan.arena,plan.arena.r+2)||near(expedition.plan.cave,7.2)||
    enemies.some(e=>near(e,4))||hazards.some(h=>near(h,3)))return;
  const h=overworldHeight(x,z);
  if(h<0||map.blocked(x,z,h))return;
  return h;
}
