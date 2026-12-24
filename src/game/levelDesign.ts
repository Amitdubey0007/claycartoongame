import type {FloorArt,LevelFeature,LevelLayout,WorldSpec} from './types';

type Tile=[number,number,number,number];
type Ferry=[number,number,number,number];
type Marker=[number,number,number];
type Wall=[number,number,number,number,number,number];
type Hazard=[number,number,number,'roll'|'sweep'|'spitter'|'crusher'];
type Plan={path:Tile[];ferries:Ferry[];design:LevelFeature};
const T=(x:number,z:number,r:number,h=0):Tile=>[x,z,r,h];
const layouts:LevelLayout[]=['fork','climb','crumble','spring','maze','ferry','arena','dash','relic'];
// Rotate the challenge sequence between chapters. Biome affects movement and scenery separately.
const schedule:LevelLayout[][]=[
 ['fork','climb','relic','crumble','arena','spring','maze','ferry','dash'],
 ['arena','ferry','crumble','maze','dash','climb','relic','spring','fork'],
 ['climb','crumble','ferry','spring','relic','maze','dash','arena','fork'],
 ['maze','relic','dash','arena','fork','climb','spring','ferry','crumble'],
 ['ferry','relic','spring','fork','climb','maze','arena','crumble','dash'],
 ['relic','maze','fork','crumble','dash','ferry','arena','climb','spring'],
 ['spring','crumble','dash','fork','ferry','arena','climb','relic','maze'],
 ['arena','climb','fork','relic','crumble','spring','maze','dash','ferry'],
 ['ferry','spring','climb','dash','crumble','relic','arena','fork','maze'],
 ['climb','maze','relic','spring','ferry','dash','crumble','arena','fork']
];
export function designLevel(spec:WorldSpec,level:number):WorldSpec{
 const chapter=Math.min(9,Math.floor((level-1)/10));
 const slot=(level-1)%10;
 let layout:LevelLayout=spec.boss?'boss':schedule[chapter][slot%9]||layouts[slot%9];
 // Protect a playable sample of every mechanic in the early expansion.
 const early:Partial<Record<number,LevelLayout>>={5:'fork',7:'climb',9:'crumble',11:'spring',12:'maze',15:'ferry',17:'arena',19:'dash',21:'relic'};
 if(!spec.boss&&early[level])layout=early[level]!;
 const sign=(chapter+slot)%2===0?1:-1;
 let path:Tile[]=[],ferries:Ferry[]=[],floors:FloorArt[]=[],markers:Marker[]=[],walls:Wall[]=[],guardSpots:Marker[]=[],hazards:Hazard[]=[],ferryAxes:Array<[number,number,number]>=[];
 let label='',hint='',objective:LevelFeature['objective']='coins',timeLimit:number|undefined;
 const put=(x:number,z:number,r:number,h=0,art:FloorArt={})=>{path.push(T(x,z,r,h));floors.push(art);};
 const mark=(x:number,z:number,h:number)=>markers.push([x,z,h]);
 const guard=(x:number,z:number,h:number)=>guardSpots.push([x,z,h]);
 const hazard=(x:number,z:number,h:number,kind:Hazard[3])=>hazards.push([x,z,h,kind]);
 const box=(depth?:number):FloorArt=>({shape:'box',depth});
 switch(layout){
 case 'fork':
   label='Forked expedition';objective='relics';hint='Explore both side branches and collect the three relics. Return through the central island.';
   put(0,12,4);put(0,5,3.9);put(-6,2,2.8);put(-6,-4,3);put(0,-2,3.9);put(6,2,2.8);put(6,-4,3);put(0,-9.8,4.3);
   mark(-6, -4,0);mark(6,-4,0);mark(0,-2,0);
   guard(-6,-4,0);guard(6,-4,0);
   break;
 case 'climb':
   label='Vertical ascent';hint='Climb the terraces with double jumps. The gate is at the summit.';
   put(0,12,3.45);put(3,7.2,2.4,.85,box(2.2));put(-.6,3.5,2.35,1.65);
   put(-4.5,-.2,2.6,2.48,box(2.2));put(-1.5,-4.5,2.35,3.22);
   put(2.6,-8.6,3.05,4.0,box(2.75));put(0,-13.5,4.2,4.38);
   hazard(-4.5,-.2,2.48,'sweep');guard(2.6,-8.6,4);break;
 case 'crumble':
   label='Crumbling causeway';hint='Cracked orange tiles shake and collapse after you land. Keep jumping; solid platforms are safe checkpoints.';
   put(0,12,3.5);put(0,6.8,2.1,.1,{effect:'crumble',...box(2.05)});
   put(2.5,2.7,2.15,.2,{effect:'crumble',...box(1.9)});put(0,-1.6,2.65,.3,box(2.0));
   put(-2.5,-5.6,2.0,.5,{effect:'crumble',...box(1.95)});put(0,-9.6,2.15,.65,{effect:'crumble',...box(2.0)});put(0,-14.6,3.8,.7);
   hazard(0,-1.6,.3,'crusher');break;
 case 'spring':
   label='Springboard summit';hint='Step onto the green spring pads to launch over high cliffs. Steer in the air.';
   put(0,12,3.8);put(0,5.8,2.55,0,{effect:'spring'});put(2.7,-.2,3.05,2.55,box(2.4));
   put(-1.6,-5.4,3,2.65,{effect:'spring'});put(1.6,-11.2,3.05,5.15,box(2.5));put(0,-16.7,4.0,5.3);
   hazard(2.7,-.2,2.55,'roll');guard(1.6,-11.2,5.15);break;
 case 'maze':
   label='Runestone labyrinth';objective='switches';hint='Follow the maze openings and step on all three runestones. Glowing green stones stay activated.';
   put(0,13,3.7);put(0,0,10,0,box(9.2));put(0,-12.5,4.1);
   // Alternating gaps on the left and right. Wall coordinates are x,z,baseY,width,depth,height.
   walls=[[-3.5,5,0,12.5,.8,2.4],[3.5,1,0,12.5,.8,2.4],[-3.5,-3,0,12.5,.8,2.4],[3.5,-7,0,12.5,.8,2.4]];
   mark(6.8,3.1,0);mark(-6.8,-1.1,0);mark(6.8,-5.1,0);
   hazard(0,-9,0,'crusher');break;
 case 'ferry':
   label='Moving-raft crossings';hint='Ride the rafts across the wide gaps. Wait for a raft to come close, then jump aboard.';
   put(0,13,3.65);put(-3,3,2.7,.2);put(3,-6.5,2.9,.45);put(0,-17,4.1,.7);
   ferries=[[-1.5,8,.1,1.75],[0,-1.75,.32,1.85],[1.5,-11.75,.57,1.8]];
   ferryAxes=[[-.55,2.6,.65],[1.85,1.85,.72],[-.65,2.45,.66]];
   guard(-3,3,.2);guard(3,-6.5,.45);break;
 case 'arena':
   label='Guard strongholds';objective='guards';hint='Clear each courtyard: quick scouts, shield guards (heavy attacks break shields), and ranged casters. Coins are optional.';
   put(0,12,4);put(-2,2.5,5.2,.2,box(4.1));put(2,-9,6.4,.35,box(5.2));put(0,-17,3.5,.35);
   for(const [x,z,h] of [[-4,4,.2],[.4,1,.2],[-3,-.4,.2],[.1,-10,.35],[4,-9,.35],[2,-12,.35]] as Marker[])guard(x,z,h);
   if(chapter>=5){guard(4,-6,.35);guard(-2,-8,.35);}
   hazard(-1,2.5,.2,'sweep');hazard(2,-7,.35,'crusher');break;
 case 'dash':
   label='Clockwork dash';objective='race';timeLimit=Math.max(60,88-chapter*2);hint='Reach the exit before the clock expires. Dodge rollers, crushers and sweeping bars; coins are optional.';
   put(0,13,3.9,0,box(3.1));put(0,5.2,2.7,.15,box(3.45));put(2.2,-2,2.7,.4,box(3.4));
   put(-1.8,-9.3,2.8,.15,box(3.2));put(0,-17.2,4,.35,box(3.4));
   hazard(0,6,.15,'roll');hazard(0,3.5,.15,'sweep');hazard(2.2,-1,.4,'crusher');hazard(2.2,-3.7,.4,'roll');hazard(-1.8,-8,.15,'sweep');hazard(-1.8,-11,.15,'crusher');break;
 case 'relic':
   label='Hidden relic islands';objective='relics';hint='Recover the three glowing relics hidden on island balconies and side platforms. Search the surroundings.';
   put(0,12,4);put(-4,6,3.2,.45,box(2.5));put(3.5,5,3.05,.65);
   put(-6,0,2.6,1.05);put(0,-.5,3.45,.7,box(3.2));put(5.5,-4,2.8,1.35);
   put(-3.8,-7,3.2,1.1);put(0,-13,4.2,1.4);
   mark(-6.6,.5,1.05);mark(5.9,-4.4,1.35);mark(-4.6,-7.2,1.1);
   guard(0,-.5,.7);hazard(-3.8,-7,1.1,'spitter');break;
 case 'boss':
   label='Guardian citadel';objective='boss';hint='Reach the guardian court, learn its attack patterns, dodge and strike when stunned. Coins are optional.';
   if(slot%3===0){put(0,12,4);put(-2,5,3,.4,box(2.5));put(1,-1,3,.65);put(0,-11,7.1,.8,box(6.5));}
   else if(slot%3===1){put(0,12,4);put(0,4,3.7,0,box(3.2));put(0,-7,8,0);}
   else {put(0,12,4);put(-3.7,5,3.15,.35);put(3.7,1,3.15,.7);put(0,-9.3,7.4,1.1);}
   const last=path.at(-1)!;guard(path[1][0],path[1][1],path[1][3]);
   if(chapter>=4)hazard(last[0]-last[2]*.61,last[1]-1,last[3],'spitter');
   break;
 }
 // Mirror every other variant to vary routes without breaking their designed connectivity.
 const mirror=(a:number)=>a*sign;
 path=path.map(([x,z,r,h])=>[mirror(x),z,r,h]);
 ferries=ferries.map(([x,z,h,r])=>[mirror(x),z,h,r]);
 markers=markers.map(([x,z,h])=>[mirror(x),z,h]);
 guardSpots=guardSpots.map(([x,z,h])=>[mirror(x),z,h]);
 hazards=hazards.map(([x,z,h,k])=>[mirror(x),z,h,k]);
 walls=walls.map(([x,z,y,w,d,h])=>[mirror(x),z,y,w,d,h]);
 ferryAxes=ferryAxes.map(([x,z,s])=>[mirror(x),z,s]);
 const plan:Plan={path,ferries,design:{layout,label,objective,hint,floors,markers,walls,guardSpots,hazards,ferryAxes,timeLimit}};
 return {...spec,...plan,goal:hint,lore:(spec.lore||'Explore the clay kingdom.')+' '+hint};
}
