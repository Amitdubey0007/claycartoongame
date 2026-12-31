import type {WeaponId} from './types.ts';
import type {Kingdom} from './discovery.ts';
export const RESOURCES=['clay','wood','ore','crystal','herb'] as const;
export type Resource=typeof RESOURCES[number];
export type MountId='dragon'|'griffin'|'beetle';
export const MOUNTS:{id:MountId;name:string;cost:number;speed:number;flies:boolean;description:string}[]=[
 {id:'dragon',name:'Emberwing dragon',cost:0,speed:8.5,flies:true,description:'Starter flying companion'},
 {id:'griffin',name:'Cloudfeather griffin',cost:60,speed:10.5,flies:true,description:'Fast aerial exploration'},
 {id:'beetle',name:'Copperback beetle',cost:35,speed:9.4,flies:false,description:'Swift ground mount'}
];
export type SkillId='strength'|'mastery'|'vitality'|'endurance'|'gatherer'|'artisan';
export const SKILLS:{id:SkillId;name:string;description:string;cost:number;parent?:SkillId}[]=[
 {id:'strength',name:'Strong arm',description:'+1 attack damage',cost:1},
 {id:'mastery',name:'Weapon mastery',description:'+0.35 attack reach',cost:2,parent:'strength'},
 {id:'vitality',name:'Vitality',description:'+1 max heart',cost:1},
 {id:'endurance',name:'Endurance',description:'10% faster ground movement',cost:2,parent:'vitality'},
 {id:'gatherer',name:'Forager',description:'Gather one extra resource',cost:1},
 {id:'artisan',name:'Artisan',description:'Crafting costs one less ore',cost:2,parent:'gatherer'}
];
export type ForgedWeapon='thornaxe'|'moonlance';
export const FORGED:Record<ForgedWeapon,{name:string;cost:Record<Resource,number>}>={thornaxe:{name:'Bramble Axe',cost:{clay:4,wood:5,ore:6,crystal:1,herb:0}},moonlance:{name:'Moonstone Lance',cost:{clay:4,wood:3,ore:5,crystal:6,herb:0}}};
export const isForgeWeapon=(id:string):id is ForgedWeapon=>Object.hasOwn(FORGED,id);
const WEAPONS=['sword','hammer','wand','crystal','sunstaff','thornaxe','moonlance','dawnblade','tidebell'] as const;
export function forgeWeapon(s:AdventureSave,id:string){if(!isForgeWeapon(id)||s.forged.includes(id))return false;const cost=FORGED[id].cost;if(!RESOURCES.every(r=>s.materials[r]>=cost[r]))return false;for(const r of RESOURCES)s.materials[r]-=cost[r];s.forged.push(id);return true;}

export type AdventureSave={materials:Record<Resource,number>;upgrades:Partial<Record<WeaponId,number>>;forged:ForgedWeapon[];mounts:MountId[];selected:MountId;skills:SkillId[];events:number;potions:number;gathered:Record<string,number>};
export const emptyAdventure=():AdventureSave=>({materials:{clay:0,wood:0,ore:0,crystal:0,herb:0},upgrades:{},forged:[],mounts:['dragon'],selected:'dragon',skills:[],events:0,potions:0,gathered:{}});
const count=(v:unknown,max=9999)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
export function sanitizeAdventure(raw:unknown):AdventureSave{
 const s=emptyAdventure(),v=raw&&typeof raw==='object'?raw as Partial<AdventureSave>:{};
 for(const r of RESOURCES)s.materials[r]=count(v.materials?.[r]);
 s.forged=(Object.keys(FORGED) as ForgedWeapon[]).filter(k=>Array.isArray(v.forged)&&v.forged.includes(k));
 for(const w of WEAPONS)s.upgrades[w]=(!isForgeWeapon(w)||s.forged.includes(w))?count(v.upgrades?.[w],3):0;
 s.mounts=MOUNTS.filter(m=>m.cost===0||Array.isArray(v.mounts)&&v.mounts.includes(m.id)).map(m=>m.id);
 s.selected=s.mounts.includes(v.selected!)?v.selected!:'dragon';
 s.skills=SKILLS.filter(k=>Array.isArray(v.skills)&&v.skills.includes(k.id)&&(!k.parent||v.skills.includes(k.parent))).map(k=>k.id);
 s.events=count(v.events);s.potions=count(v.potions,99);
 if(v.gathered&&typeof v.gathered==='object')for(const [k,t] of Object.entries(v.gathered))if(/^(forest|lava|candy|crystal|sky|castle|ice|desert|ocean|haunted|prehistoric|space):[0-2]$/.test(k)&&typeof t==='number'&&Number.isFinite(t))s.gathered[k]=Math.min(Date.now(),Math.max(0,t));
 return s;
}
export const resourceFor:Record<Kingdom,Resource>={forest:'wood',lava:'ore',candy:'herb',crystal:'crystal',sky:'herb',castle:'ore',ice:'crystal',desert:'clay',ocean:'herb',haunted:'wood',prehistoric:'wood',space:'crystal'};
export function skillPoints(s:AdventureSave,xp:number){return Math.max(0,Math.floor(xp/80)-SKILLS.filter(k=>s.skills.includes(k.id)).reduce((n,k)=>n+k.cost,0));}
export function learn(s:AdventureSave,id:SkillId,xp:number){const k=SKILLS.find(k=>k.id===id);if(!k||s.skills.includes(id)||(k.parent&&!s.skills.includes(k.parent))||skillPoints(s,xp)<k.cost)return false;s.skills.push(id);return true;}
export const hasSkill=(s:AdventureSave|undefined,id:SkillId)=>!!s?.skills.includes(id);
export function recipe(s:AdventureSave,w:WeaponId){const level=s.upgrades[w]??0;return {clay:2+level*2,wood:w==='wand'||w==='sunstaff'?3+level:1,ore:Math.max(1,2+level*2-(hasSkill(s,'artisan')?1:0)),crystal:1+level,herb:0};}
export function craft(s:AdventureSave,w:WeaponId){if(!WEAPONS.includes(w)||isForgeWeapon(w)&&!s.forged.includes(w)||(s.upgrades[w]??0)>=3)return false;const cost=recipe(s,w);if(!RESOURCES.every(r=>s.materials[r]>=cost[r]))return false;for(const r of RESOURCES)s.materials[r]-=cost[r];s.upgrades[w]=(s.upgrades[w]??0)+1;return true;}
export function gather(s:AdventureSave,key:string,resource:Resource,now=Date.now()){if(s.gathered[key]!==undefined&&now-s.gathered[key]<90000)return false;s.gathered[key]=now;s.materials[resource]=Math.min(9999,s.materials[resource]+2+(hasSkill(s,'gatherer')?1:0));return true;}
export function trade(s:AdventureSave,coins:number,kind:'buy'|'sell',r:Resource,price=6){if(!RESOURCES.includes(r))return undefined;if(kind==='buy'&&[4,5,6].includes(price)&&coins>=price&&s.materials[r]<9999){s.materials[r]++;return coins-price;}if(kind==='sell'&&s.materials[r]>0){s.materials[r]--;return coins+3;}}
export function buyMount(s:AdventureSave,id:MountId,coins:number){const m=MOUNTS.find(m=>m.id===id);if(!m||s.mounts.includes(id)||coins<m.cost)return undefined;s.mounts.push(id);return coins-m.cost;}
export const EVENT_TYPES=[{name:'Lost caravan',detail:'Recover three cargo bundles',reward:18,seconds:48},{name:'Crystal shower',detail:'Gather three fallen star fragments',reward:24,seconds:36},{name:'Wandering spirits',detail:'Follow the three glowing wisps in order',reward:20,seconds:42}] as const;
export type EventRun={kind:number;until:number;done:number[]};
export function startEvent(now:number,random=Math.random):EventRun{const kind=Math.min(EVENT_TYPES.length-1,Math.max(0,Math.floor(random()*EVENT_TYPES.length)));return {kind,until:now+EVENT_TYPES[kind].seconds,done:[]};}
export function eventCollect(run:EventRun,i:number,now:number){if(now>=run.until||i<0||i>2||run.done.includes(i)||run.kind===2&&i!==run.done.length)return false;run.done.push(i);return true;}

export function rideAltitude(id:MountId,height:number,dt:number,up:boolean,down:boolean){return MOUNTS.find(m=>m.id===id)?.flies?Math.max(1,Math.min(4.4,height+Math.max(0,dt)*(Number(up)-Number(down))*2.8)):1;}
