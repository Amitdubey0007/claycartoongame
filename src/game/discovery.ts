import type {WorldSpec} from './types.ts';
export type Kingdom=WorldSpec['theme'];
export type Ability='spring'|'swift'|'ward'|'power'|'dash'|'diver';
export type Challenge='collect'|'sequence'|'timed'|'dial'|'hold'|'dive';
export type DiscoverySave={maps:Kingdom[];missions:Kingdom[];treasures:Kingdom[];vaults:Kingdom[]};
export const emptyDiscovery=():DiscoverySave=>({maps:[],missions:[],treasures:[],vaults:[]});
export const ABILITIES:{id:Ability;name:string;description:string;requirement:number}[]=[
 {id:'spring',name:'Springstep',description:'Higher jumps (+6%)',requirement:2},
 {id:'swift',name:'Windrunner',description:'Movement speed +8%',requirement:4},
 {id:'diver',name:'Pearl Lung',description:'Double underwater air time',requirement:6},
 {id:'dash',name:'Quickstep',description:'Dodge cooldown −20%',requirement:8},
 {id:'power',name:'Claybreaker',description:'Heavy and special attacks +1 damage',requirement:10},
 {id:'ward',name:'Heartward',description:'One extra heart',requirement:12}
];
export const abilityUnlocked=(save:DiscoverySave|undefined,id:Ability)=>!!save&&save.vaults.length>=ABILITIES.find(a=>a.id===id)!.requirement;
export type MissionSpec={title:string;clue:string;labels:[string,string,string];mode:Challenge;order:[number,number,number];vault:string;puzzle:Exclude<Challenge,'dive'>;runes:[string,string,string];key:[number,number,number];boss:string;reward:number};
export const DISCOVERY:Record<Kingdom,MissionSpec>={
 forest:{title:'The Missing Seedlings',clue:'Recover the three lost sprouts along the woodland paths.',labels:['Oak sprout','Fern sprout','Golden sprout'],mode:'collect',order:[0,1,2],vault:'Rootbound Sanctum',puzzle:'sequence',runes:['Leaf','Root','Sun'],key:[1,0,2],boss:'The Thornback Ancient',reward:28},
 lava:{title:'Cool the Forge',clue:'Seal the pressure vents from low to high: amber, red, gold.',labels:['Amber vent','Red vent','Gold vent'],mode:'sequence',order:[0,1,2],vault:'Obsidian Furnace',puzzle:'timed',runes:['Ember','Coal','Flame'],key:[0,1,2],boss:'The Molten Crown',reward:30},
 candy:{title:'The Baker’s Lost Orders',clue:'Deliver the orders in this order: icing, berry, mint.',labels:['Berry order','Mint order','Icing order'],mode:'sequence',order:[2,0,1],vault:'Sugarlock Cellar',puzzle:'dial',runes:['Mint','Berry','Cream'],key:[2,1,0],boss:'The Caramel Colossus',reward:29},
 crystal:{title:'Songs of the Prism',clue:'Tune all three crystals to their marked resonance levels.',labels:['Quartz','Amethyst','Sapphire'],mode:'dial',order:[2,0,1],vault:'Echo Crystal Crypt',puzzle:'sequence',runes:['Chime','Echo','Prism'],key:[2,1,0],boss:'The Shard Sovereign',reward:32},
 sky:{title:'Race the Wind',clue:'Activate the wind vanes before the gust fades. The timer starts at the first vane.',labels:['North vane','West vane','South vane'],mode:'timed',order:[0,1,2],vault:'Cloudkeeper’s Refuge',puzzle:'hold',runes:['Wind seal','Rain seal','Storm seal'],key:[0,1,2],boss:'The Tempest Warden',reward:34},
 castle:{title:'The Royal Signals',clue:'Match the three heraldic signal dials to the royal code.',labels:['Lion seal','Crown seal','Tower seal'],mode:'dial',order:[1,2,0],vault:'King’s Hidden Reliquary',puzzle:'dial',runes:['Shield','Crown','Key'],key:[2,0,1],boss:'The Iron Regent',reward:33},
 ice:{title:'Warm the Watchposts',clue:'Stand beside each cold lantern until the flame catches.',labels:['Frozen lantern','Watch lantern','Summit lantern'],mode:'hold',order:[0,1,2],vault:'Glacier Heart Vault',puzzle:'hold',runes:['Frost plate','Ice plate','Snow plate'],key:[0,1,2],boss:'The Frostbound Titan',reward:32},
 desert:{title:'Sands Remember',clue:'Find the buried map shards at the three excavation markers.',labels:['Sun tablet','Moon tablet','River tablet'],mode:'collect',order:[0,1,2],vault:'Sunken Sand Temple',puzzle:'sequence',runes:['Moon','Sun','River'],key:[0,2,1],boss:'The Sandstone Sphinx',reward:35},
 ocean:{title:'Pearls of the Deep',clue:'Dive into Coral Coast’s tidal pool. Collect all three pearls underwater, then surface.',labels:['Blue pearl','Rose pearl','White pearl'],mode:'dive',order:[0,1,2],vault:'Coral Crown Grotto',puzzle:'dial',runes:['Tide','Shell','Wave'],key:[1,2,0],boss:'The Abyssal Shell King',reward:38},
 haunted:{title:'Restore the Lantern Trail',clue:'Light the three lanterns before their enchantment fades.',labels:['Willow lamp','Ghost lamp','Moon lamp'],mode:'timed',order:[0,1,2],vault:'Forgotten Lantern Tomb',puzzle:'timed',runes:['Shade','Moon','Lantern'],key:[0,1,2],boss:'The Hollow Specter',reward:34},
 prehistoric:{title:'Tracks of the Ancients',clue:'Study each fossil by standing near it until the imprint is recorded.',labels:['Claw print','Leaf fossil','Egg imprint'],mode:'hold',order:[0,1,2],vault:'Amber Bone Chamber',puzzle:'collect',runes:['Fossil','Amber','Egg'],key:[0,1,2],boss:'The Amber Behemoth',reward:36},
 space:{title:'Align the Star Array',clue:'Rotate the three star beacons to the marked orbit coordinates.',labels:['Comet beacon','Nova beacon','Orbit beacon'],mode:'dial',order:[2,1,2],vault:'Starfall Observatory',puzzle:'sequence',runes:['Comet','Orbit','Nova'],key:[1,0,2],boss:'The Void Astronomer',reward:40}
};
export function sanitizeDiscovery(raw:unknown):DiscoverySave{
 const v=raw&&typeof raw==='object'?raw as Partial<DiscoverySave>:{};
 const list=(a:unknown)=>Array.isArray(a)?Array.from(new Set(a.filter((k):k is Kingdom=>typeof k==='string'&&Object.hasOwn(DISCOVERY,k)))):[];
 const maps=list(v.maps),missions=list(v.missions).filter(t=>maps.includes(t)),treasures=list(v.treasures).filter(t=>missions.includes(t)),vaults=list(v.vaults).filter(t=>treasures.includes(t));
 return {maps,missions,treasures,vaults};
}
export type PuzzleState={done:number[];dials:number[];deadline:number;hold:number;holding:number;solved:boolean};
export const freshPuzzle=():PuzzleState=>({done:[],dials:[0,0,0],deadline:0,hold:0,holding:-1,solved:false});
export function puzzleHint(mode:Challenge,labels:string[],key:number[],s:PuzzleState,time:number):string{
 if(s.solved)return 'Complete';
 if(mode==='sequence')return 'Order: '+key.map(n=>labels[n]).join(' → ')+' · '+s.done.length+'/3';
 if(mode==='dial')return 'Code: '+key.join('–')+' · Dials: '+s.dials.join('–');
 if(mode==='timed')return s.done.length?s.done.length+'/3 · '+Math.max(0,Math.ceil(s.deadline-time))+' seconds left':'Activate all 3 before the timer expires';
 if(mode==='hold')return 'Stand beside each mark for 1.5 seconds · '+s.done.length+'/3';
 return s.done.length+'/3 '+(mode==='dive'?'pearls':'found');
}
export function puzzleTick(s:PuzzleState,mode:Challenge,time:number,dt:number,near=-1){
 if(s.solved)return;
 if(mode==='timed'&&s.deadline&&time>s.deadline){s.done=[];s.deadline=0;}
 if(mode!=='hold')return;
 if(near<0||s.done.includes(near)){s.holding=-1;s.hold=0;return;}
 if(s.holding!==near){s.holding=near;s.hold=0;}
 s.hold+=dt;if(s.hold>=1.5){s.done.push(near);s.hold=0;s.holding=-1;s.solved=s.done.length===3;}
}
export function puzzleAction(s:PuzzleState,mode:Challenge,key:number[],i:number,time:number,seconds:number,diving=false):string{
 if(s.solved||i<0||i>2)return 'Already complete.';
 if(mode==='hold')return 'Stand close and keep still for 1.5 seconds.';
 if(mode==='dive'&&!diving)return 'Dive below the surface first.';
 puzzleTick(s,mode,time,0);
 if(mode==='dial'){s.dials[i]=(s.dials[i]+1)%3;s.solved=s.dials.every((v,j)=>v===key[j]);return s.solved?'The code is correct!':'Dial '+(i+1)+' set to '+s.dials[i];}
 if(s.done.includes(i))return 'Already activated.';
 if(mode==='sequence'&&i!==key[s.done.length]){s.done=[];return 'Wrong order — sequence reset.';}
 if(mode==='timed'&&!s.deadline)s.deadline=time+seconds;
 s.done.push(i);s.solved=s.done.length===3;return s.solved?'Challenge complete!':'Recorded '+s.done.length+'/3';
}
export function markDiscovery(s:DiscoverySave,stage:keyof DiscoverySave,theme:Kingdom){
 if(s[stage].includes(theme))return false;
 const prereq:Partial<Record<keyof DiscoverySave,keyof DiscoverySave>>={missions:'maps',treasures:'missions',vaults:'treasures'};
 const before=prereq[stage];if(before&&!s[before].includes(theme))return false;
 s[stage].push(theme);return true;
}
