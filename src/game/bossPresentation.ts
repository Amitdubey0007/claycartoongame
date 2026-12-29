import type {Biome} from './worldArt';
import type {BossPhase} from './tactics';

export const BOSS_FORMS:Record<Biome,[string,string,string]> = {
 forest:['Woodland guardian','Ancient Bark','Thorn Monarch'],
 lava:['Forge guardian','Molten Armor','Volcanic Overlord'],
 candy:['Sugar guardian','Royal Frosting','Candy Sovereign'],
 crystal:['Cavern guardian','Prismatic Shell','Crystal Crown'],
 sky:['Cloud guardian','Thunder Plumage','Tempest King'],
 castle:['Citadel guardian','Royal Arsenal','Iron Emperor'],
 ice:['Glacier guardian','Frozen Tusk','Avalanche Colossus'],
 desert:['Temple guardian','Pharaoh Armor','Solar Sphinx'],
 ocean:['Reef guardian','Coral Crown','Abyss Monarch'],
 haunted:['Lantern guardian','Spectral Mantle','Moon Revenant'],
 prehistoric:['Amber guardian','Fossil Armor','Primeval Apex'],
 space:['Star guardian','Satellite Armor','Nova Emperor'],
};
export const SENTINEL_NAMES:Record<Biome,string>={
 forest:'Bramble Warden',lava:'Cinder Brute',candy:'Nougat Knight',crystal:'Quartz Pincer',sky:'Gale Sentry',castle:'Bronze Marshal',
 ice:'Glacier Guard',desert:'Scarab Keeper',ocean:'Coral Claw',haunted:'Lantern Reaper',prehistoric:'Amber Raptor',space:'Ion Enforcer',
};
export function transformationDuration(reduced:boolean){return reduced?.92:2.65;}
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
export function transformationPose(progress:number,phase:BossPhase,reduced=false){
 const p=Math.max(0,Math.min(1,progress)),reveal=p>=.46;
 const anticipation=ease(p/.30),lift=ease((p-.30)/.16),release=ease((p-.46)/.22),settle=ease((p-.68)/.32);
 const base=phase===3?1.22:1.11,previous=phase===3?1.11:1;
 if(reduced)return {reveal,scaleX:reveal?base:previous,scaleY:reveal?base:previous,height:0,tilt:0,turn:0,arms:0,ring:1+p*.25};
 if(!reveal)return {reveal,scaleX:previous*(1+.17*anticipation-.56*lift),scaleY:previous*(1-.27*anticipation+.72*lift),height:.4*lift,tilt:.16*anticipation-.26*lift,turn:-.22*anticipation,arms:.8*anticipation,ring:.76+1.0*lift};
 const bounce=Math.sin(Math.PI*release)*.13;
 return {reveal,scaleX:base*(.61+.39*release+bounce),scaleY:base*(1.39-.39*release-bounce),height:.58*(1-settle),tilt:-.18*(1-settle),turn:.32*(1-settle),arms:1.25*(1-settle),ring:1.75+.5*release};
}
