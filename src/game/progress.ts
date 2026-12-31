import {emptyVillage,sanitizeVillage} from './village.ts';
import {sanitizeCaches} from './caveTreasure.ts';
import {emptyGuide,sanitizeGuide} from './fieldGuide.ts';
import {isRecord,readSave,writeSave} from './storage.ts';
import {emptyAdventure,sanitizeAdventure} from './adventure.ts';
import {emptyDiscovery,sanitizeDiscovery} from './discovery.ts';
import type { ExplorerProfile, HeroId, PetId } from './types';

export const HEROES: {id:HeroId;name:string;detail:string;cost:number;color:number}[] = [
  {id:'pip',name:'Pip the Explorer',detail:'Balanced adventurer',cost:0,color:0xf8ca93},
  {id:'mage',name:'Mira the Wizard',detail:'Magic range & special power',cost:25,color:0xceabe7},
  {id:'ninja',name:'Nori the Ninja',detail:'Faster movement & dodge',cost:35,color:0xe2b385},
  {id:'robot',name:'Bolt the Robot',detail:'Skill activates a shield',cost:45,color:0x9ac9d1},
  {id:'dragon',name:'Ember the Dragon',detail:'Speed burst with skill',cost:60,color:0x97c58e},
  {id:'titan',name:'Pebble the Titan',detail:'Five hearts & stronger attacks',cost:75,color:0xc2a187},
];
export const PETS: {id:PetId;name:string;detail:string;cost:number;color:number}[] = [
  {id:'none',name:'Solo',detail:'No companion',cost:0,color:0xffffff},
  {id:'fox',name:'Sprout Fox',detail:'Heals over time',cost:20,color:0xd9965d},
  {id:'dragon',name:'Pocket Dragon',detail:'Boosts attacks periodically',cost:35,color:0x76b796},
  {id:'owl',name:'Moon Owl',detail:'Collects nearby coins',cost:45,color:0xa29acb},
  {id:'bot',name:'Tin Bot',detail:'Periodic shield',cost:55,color:0x8fb4d1},
];
const KEY='claytopia.explorer.v2';
export const today=()=>new Date().toISOString().slice(0,10);
export function defaultProfile():ExplorerProfile{
  return {village:emptyVillage(),guide:emptyGuide(),completedStages:[],rewardClaims:[],coins:0,xp:0,heroes:['pip'],pets:['none'],dailyDate:today(),dailyCoins:0,dailyKills:0,dailyRewardDate:'',missionClaimDate:'',bestTimes:{},bestEndless:0,bestBossRush:0,bestSurvival:0,secretMissions:[],caveCaches:[],storySeen:[],discovery:emptyDiscovery(),adventure:emptyAdventure(),openWorld:{region:'forest',visited:[],quests:[],bosses:[],coins:[]}};
}
export function refreshDay(p:ExplorerProfile){
  if(p.dailyDate!==today()){p.dailyDate=today();p.dailyCoins=0;p.dailyKills=0;p.rewardClaims=[];}
}
export function loadProfile():ExplorerProfile {
  const initial=defaultProfile();
  try{
    const raw=readSave(KEY,x=>isRecord(x)&&Object.keys(x as object).some(k=>Object.hasOwn(initial,k)))??{};
    const stages=(list:unknown):number[]=>Array.isArray(list)?[...new Set(list.filter(v=>Number.isInteger(v)&&v>0&&v<=100))]:[];
    const p={...initial,...raw} as ExplorerProfile;
    for(const key of ['coins','xp','dailyCoins','dailyKills','bestEndless','bestBossRush','bestSurvival'] as const)
      p[key]=Number.isFinite(p[key])?Math.max(0,Math.floor(p[key])):0;
    p.heroes=Array.isArray(p.heroes)?HEROES.filter(h=>h.id==='pip'||p.heroes.includes(h.id)).map(h=>h.id):['pip'];
    p.pets=Array.isArray(p.pets)?PETS.filter(h=>h.id==='none'||p.pets.includes(h.id)).map(h=>h.id):['none'];
    p.bestTimes=isRecord(raw.bestTimes)?Object.fromEntries(Object.entries(p.bestTimes).filter(([k,v])=>/^(100|[1-9][0-9]?)$/.test(k)&&typeof v==='number'&&Number.isFinite(v)&&v>0)):{};
    p.completedStages=stages(raw.completedStages);
    p.rewardClaims=Array.isArray(raw.rewardClaims)?Array.from(new Set<string>(raw.rewardClaims.filter((v:unknown)=>typeof v==='string'&&/^(coin|emerald|guard|boss|vault|trial|treasure|bossRush):[0-9]{1,3}:[a-z0-9-]{1,30}$/.test(v)).slice(0,10000))):[];
    p.village=sanitizeVillage(raw.village);
    p.caveCaches=sanitizeCaches(raw.caveCaches);
    p.secretMissions=Array.isArray(p.secretMissions)?Array.from(new Set(p.secretMissions.filter(n=>Number.isInteger(n)&&n>=1&&n<=100))):[];
    p.storySeen=Array.isArray(raw.storySeen)?Array.from(new Set(raw.storySeen.filter((x:unknown)=>typeof x==='string'&&/^(chapter:(10|[1-9])|guardian:([0-9]{1,3}|forest|lava|candy|crystal|sky|castle|ice|desert|ocean|haunted|prehistoric|space)|ending)$/.test(x)))):[];
    const themes=['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'];
    const rawOpen=raw.openWorld&&typeof raw.openWorld==='object'?raw.openWorld:{};
    const uniqueThemes=(v:unknown)=>Array.isArray(v)?Array.from(new Set(v.filter(x=>themes.includes(x)))):[];
    p.openWorld={region:themes.includes(rawOpen.region)?rawOpen.region:'forest',visited:uniqueThemes(rawOpen.visited),quests:uniqueThemes(rawOpen.quests),bosses:uniqueThemes(rawOpen.bosses),coins:Array.isArray(rawOpen.coins)?Array.from(new Set(rawOpen.coins.filter((x:unknown)=>typeof x==='string'&&/^(forest|lava|candy|crystal|sky|castle|ice|desert|ocean|haunted|prehistoric|space):([0-9]|10)$/.test(x)))):[]};
    const spot=rawOpen.checkpoint;
    if(Number.isFinite(spot?.x)&&Number.isFinite(spot?.z)&&Math.abs(spot.x)<=72&&Math.abs(spot.z)<=54)p.openWorld.checkpoint={x:spot.x,z:spot.z};
    p.guide=sanitizeGuide(raw.guide);
    p.discovery=sanitizeDiscovery(raw.discovery);p.adventure=sanitizeAdventure(raw.adventure);
    refreshDay(p);return p;
  }catch{return initial;}
}
export function saveProfile(p:ExplorerProfile){return writeSave(KEY,p);}
