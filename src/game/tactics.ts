export type CombatRole='scout'|'shield'|'caster'|'elite';
export type SquadMember={id:number;role:CombatRole;distance:number;alerted:boolean;visible:boolean;ready:boolean;winding:boolean};
/** Reserve one melee and one ranged lane per local group; waiting allies spread rather than pile in. */
export function squadAssignments(members:SquadMember[]){
 const active=members.filter(m=>m.alerted),engaged=active.filter(m=>m.winding);
 const pick=(ranged:boolean)=>{
  const occupied=engaged.find(m=>(m.role==='caster')===ranged);if(occupied)return occupied.id;
  return active.filter(m=>(m.role==='caster')===ranged&&m.ready&&m.visible)
   .sort((a,b)=>a.distance-b.distance||a.id-b.id)[0]?.id;
 };
 const melee=pick(false),ranged=pick(true);
 return new Map(active.map((m,i)=>[m.id,{attack:m.id===melee||m.id===ranged,side:i%2?1:-1,rank:Math.floor(i/2)}]));
}
export function detectHero(distance:number,visible:boolean,front:number,sneaking:boolean,noisy:boolean){
 if(noisy&&distance<5.8)return true;
 if(!sneaking)return distance<5.3||visible&&distance<9.5;
 return distance<.9||visible&&distance<4.2&&front>.28;
}
export type Combo={count:number;lights:number;until:number};
export const emptyCombo=():Combo=>({count:0,lights:0,until:0});
export const comboActive=(c:Combo,now:number)=>now<c.until;
export function comboBonus(c:Combo,now:number,kind:number){
 if(!comboActive(c,now))return 0;
 return kind===1&&c.lights>=2?2:c.count>=2?1:0;
}
export function confirmCombo(c:Combo,now:number,kind:number):Combo{
 const old=comboActive(c,now)?c:emptyCombo();return {count:Math.min(5,old.count+1),lights:kind===0?Math.min(2,old.lights+1):0,until:now+2.15};
}
export type BossPhase=1|2|3;
export function nextBossPhase(hp:number,max:number,current:BossPhase):BossPhase{
 // Even a large hit must pass through the intermediate phase.
 const ratio=hp/Math.max(1,max);
 return current===1&&ratio<=.70?2:current===2&&ratio<=.35?3:current;
}
type Place={x:number;z:number;h:number};
export function findEliteSpot(center:{x:number;z:number},arena:{x:number;z:number;r:number},reserved:Place[],height:(x:number,z:number)=>number,blocked:(x:number,z:number,h:number)=>boolean):Place|undefined{
 for(let i=0;i<64;i++){
  const angle=i*2.399,r=5+Math.floor(i/12)*1.8,x=center.x+Math.cos(angle)*r,z=center.z+Math.sin(angle)*r,h=height(x,z);
  if(h<-3||Math.hypot(x-arena.x,z-arena.z)<arena.r+1.5||reserved.some(q=>Math.hypot(x-q.x,z-q.z)<1.8))continue;
  if([[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]].every(([dx,dz])=>Math.abs(height(x+dx,z+dz)-h)<.2&&!blocked(x+dx,z+dz,h)))return {x,z,h};
 }
}
