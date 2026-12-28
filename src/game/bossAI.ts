import type {WorldSpec} from './types.ts';
export type BossMove='fan'|'meteor'|'spiral'|'cross'|'pounce'|'sweep'|'frost'|'rush'|'volley'|'ring'|'slam'|'beam';
export type BossProfile={style:string;sequence:BossMove[];rage:BossMove[];wind:number;recovery:number;pace:number;distance:number;strafe:number};
export const BOSS_PROFILES:Record<WorldSpec['theme'],BossProfile>={
 forest:{style:'Spore ambusher',sequence:['fan','pounce','slam'],rage:['fan','ring','pounce'],wind:1.08,recovery:1.95,pace:1.55,distance:3.1,strafe:.24},
 lava:{style:'Eruption forge',sequence:['meteor','slam','rush'],rage:['meteor','meteor','slam'],wind:1.28,recovery:2.15,pace:1.25,distance:2.5,strafe:0},
 candy:{style:'Sugar cyclone',sequence:['spiral','fan','sweep'],rage:['spiral','ring','volley'],wind:.98,recovery:1.7,pace:1.85,distance:4,strafe:.72},
 crystal:{style:'Prism artillery',sequence:['cross','beam','fan'],rage:['cross','volley','beam'],wind:1.16,recovery:1.95,pace:1.35,distance:4.3,strafe:.34},
 sky:{style:'Aerial hunter',sequence:['pounce','rush','fan'],rage:['pounce','rush','pounce'],wind:.92,recovery:1.8,pace:2.15,distance:3.5,strafe:.64},
 castle:{style:'Royal duelist',sequence:['sweep','rush','slam'],rage:['sweep','rush','sweep'],wind:1.04,recovery:2.05,pace:1.75,distance:2.1,strafe:.36},
 ice:{style:'Frozen sentinel',sequence:['frost','volley','slam'],rage:['frost','ring','frost'],wind:1.36,recovery:2.25,pace:1.15,distance:2.9,strafe:.12},
 desert:{style:'Sandstorm charger',sequence:['rush','sweep','meteor'],rage:['rush','pounce','rush'],wind:.97,recovery:1.85,pace:2.1,distance:3.3,strafe:.28},
 ocean:{style:'Tidal barrage',sequence:['volley','ring','sweep'],rage:['volley','spiral','volley'],wind:1.13,recovery:2.0,pace:1.45,distance:4.6,strafe:.45},
 haunted:{style:'Phantom orb weaver',sequence:['ring','meteor','spiral'],rage:['ring','cross','meteor'],wind:1.02,recovery:1.8,pace:1.7,distance:3.8,strafe:.82},
 prehistoric:{style:'Territorial colossus',sequence:['slam','rush','pounce'],rage:['slam','slam','rush'],wind:1.20,recovery:2.2,pace:1.65,distance:2.0,strafe:0},
 space:{style:'Orbital laser mech',sequence:['beam','cross','spiral'],rage:['beam','volley','cross'],wind:1.12,recovery:1.9,pace:1.4,distance:4.4,strafe:.5},
};
export const MOVE_LABEL:Record<BossMove,string>={
 fan:'Spore fan — dodge sideways',meteor:'Marked eruption — leave the circle',spiral:'Sugar spiral — weave through gaps',
 cross:'Prism cross — stand between rays',pounce:'Sky pounce — move out of the marker',sweep:'Blade sweep — get behind or back away',
 frost:'Frost ring — jump or stay inside',rush:'Charge — dodge sideways',volley:'Tidal volleys — keep moving',
 ring:'Phantom ring — find the gaps',slam:'Ground slam — jump!',beam:'Laser lane — step sideways',
};
export function attackRadius(move:BossMove,rage:boolean){
 const base=move==='frost'?3.9:move==='slam'?2.8:move==='sweep'?2.9:move==='pounce'?1.8:move==='meteor'?2.0:0;
 return base*(rage?1.12:1);
}
export function attackDuration(move:BossMove){
 return move==='rush'?.68:move==='pounce'?.78:move==='volley'?1.05:move==='spiral'?1.28:move==='fan'?.65:move==='cross'?.68:move==='beam'?.5:.42;
}
export function bossMove(profile:BossProfile,round:number,rage:boolean,variant=0){
 const seq=rage?profile.rage:profile.sequence;
 // Signature always opens; named variants change secondary order.
 return round%seq.length===0?seq[0]:seq[1+((round-1+(variant%2))%(seq.length-1))];
}
export type ShotWave={at:number;angles:number[];speed:number};
export function shotWaves(move:BossMove,heading:number,rage:boolean):ShotWave[]{
 const arc=(n:number,step:number,offset=0)=>Array.from({length:n},(_,i)=>heading+offset+(i-(n-1)/2)*step);
 const ring=(n:number,offset=0)=>Array.from({length:n},(_,i)=>heading+offset+i*Math.PI*2/n);
 const speed=rage?6.9:5.5;
 switch(move){
 case 'fan':return [{at:0,angles:arc(rage?7:5,.29),speed},{at:.38,angles:arc(3,.32,.15),speed:speed*.88}];
 case 'spiral':return Array.from({length:5},(_,i)=>({at:i*.23,angles:ring(4,i*.42),speed:speed*.78}));
 case 'cross':return [{at:0,angles:ring(4),speed:speed*1.1},{at:.43,angles:ring(4,Math.PI/4),speed:speed*.94}];
 case 'volley':return Array.from({length:3},(_,i)=>({at:i*.34,angles:arc(rage?7:5,.20,(i-1)*.24),speed:speed*(.83+i*.12)}));
 case 'ring':return [{at:0,angles:ring(rage?14:10,.13),speed:speed*.86}];
 default:return [];
 }
}
/** Geometry of telegraphed instantaneous melee/area attacks. Positive z is heading zero. */
export function zoneHit(move:BossMove,dx:number,dz:number,heading:number,radius:number,vertical:number){
 const d=Math.hypot(dx,dz);if(vertical<-.25)return false;
 const front=dx*Math.sin(heading)+dz*Math.cos(heading),side=dx*Math.cos(heading)-dz*Math.sin(heading);
 switch(move){
 case 'beam':return front>0&&front<7.3&&Math.abs(side)<.72&&vertical<1.65;
 case 'sweep':return d<radius&&front>-.30&&vertical<1.45;
 case 'frost':return d>1.28&&d<radius&&vertical<.72;
 case 'slam':case 'meteor':case 'pounce':return d<radius&&vertical<.82;
 default:return false;
 }
}
