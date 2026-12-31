import * as T from 'three';
import {DISCOVERY,freshPuzzle,puzzleAction,puzzleHint,puzzleTick,type DiscoverySave,type Kingdom,type PuzzleState} from './discovery.ts';
import {BIOME_ART,type WorldArt} from './worldArt.ts';
import type {Point} from './exploration.ts';
import {sitePicker} from './sitePlacement.ts';
import {overworldHeight,SWIM_SITE,type RegionPlan} from './overworld.ts';
export type DiscoveryHud={targetName?:string;title:string;detail:string;clue:string;action:string;maps:number;treasures:number;vaults:number;marker?:{x:number;z:number};diving?:boolean;air?:number;airMax?:number;canDive?:boolean;vault?:boolean};
export type RegionLayout={map:Point;tasks:Point[];entrance:Point};
/** Find clear spots on ordinary walkable ground; never overlay routes, cave footprints or boss courts. */
export function discoveryLayout(p:RegionPlan,blocked:(x:number,z:number,y:number)=>boolean,reserved:Point[]):RegionLayout{
 const pick=sitePicker(p,blocked,reserved,2.25,1.8,.55);
 const map=pick(-3,5),tasks=p.theme==='ocean'?[[-.9,-.6],[.9,-.6],[0,1]].map(([dx,dz])=>({x:SWIM_SITE.x+dx,z:SWIM_SITE.z+dz,h:overworldHeight(SWIM_SITE.x+dx,SWIM_SITE.z+dz)+.45})): [pick(-7,5),pick(7,7),pick(-5,12)];
 return {map,tasks,entrance:pick(5,12)};
}
function near(p:Point,pos:T.Vector3,r=1.35){return Math.hypot(p.x-pos.x,p.z-pos.z)<r&&Math.abs(p.h-pos.y)<1.7;}
function indicator(a:WorldArt,root:T.Object3D,p:Point,c:number,kind:'map'|'task'|'gate',i=0){
 const g=a.group(root,p.x,p.h,p.z);
 a.drum(g,0x6e5341,0,.09,0,.49,.18,.47);a.drum(g,c,0,.20,0,.40,.12,.39);
 if(kind==='map'){
  a.cube(g,0xe7c291,0,.57,0,.56,.39,.09).rotation.x=-.13;
  a.cube(g,0x9c6943,0,.57,-.06,.59,.42,.06);
  a.gem(g,0xffc747,.15,.59,.065,.09,.11,.05);
 }else if(kind==='gate'){
  for(const side of [-1,1]){a.drum(g,0x544950,side*.84,.83,0,.23,1.66);a.ball(g,c,side*.84,1.71,0,.25,.25,.25);}
  a.hoop(g,c,0,1.06,0,.86);
  a.cube(g,0x6b4435,0,.35,0,.55,.44,.42);a.cube(g,0xf5ba58,0,.37,.23,.10,.18,.05);
 }else{
  a.gem(g,c,0,.48,0,.23,.32,.22);
  for(let j=0;j<=i;j++)a.ball(g,0xffead5,(j-i*.5)*.14,.29,.34,.052,.052,.052);
 }
 return g;
}
export class RegionDiscovery{
 readonly root:T.Group;readonly spec;readonly state:PuzzleState=freshPuzzle();
 private map:T.Group;private tasks:T.Group[];private gate:T.Group;
 constructor(a:WorldArt,parent:T.Group,readonly theme:Kingdom,readonly layout:RegionLayout){
  this.spec=DISCOVERY[theme];this.root=a.group(parent);const c=BIOME_ART[theme].colors[1];
  this.map=indicator(a,this.root,layout.map,c,'map');
  this.tasks=layout.tasks.map((p,i)=>indicator(a,this.root,p,c,'task',i));this.gate=indicator(a,this.root,layout.entrance,c,'gate');
 }
 update(save:DiscoverySave,pos:T.Vector3,time:number,dt:number,diving:boolean){
  const mapped=save.maps.includes(this.theme),done=save.missions.includes(this.theme);
  if(mapped&&!done)puzzleTick(this.state,this.spec.mode,time,dt,this.layout.tasks.findIndex(p=>near(p,pos,1.15)));
  this.map.visible=!mapped;this.tasks.forEach((g,i)=>{g.visible=mapped&&!done;g.scale.y=this.state.done.includes(i)?.55:1;g.rotation.y=this.spec.mode==='dial'?this.state.dials[i]*Math.PI*2/3:time*.35;});
  this.gate.visible=done;
  return mapped&&!done&&this.state.solved;
 }
 private taskAt(pos:T.Vector3){
  let index=-1,best=Infinity;
  this.layout.tasks.forEach((p,i)=>{
   const d=Math.hypot(p.x-pos.x,p.z-pos.z);
   if(d<1.2&&Math.abs(p.h-pos.y)<1.7&&d<best){best=d;index=i;}
  });
  return index;
 }
 private nextTask(){
  const {mode,order}=this.spec;
  if(mode==='sequence')return this.layout.tasks[order[this.state.done.length]];
  return this.layout.tasks.find((_,i)=>mode==='dial'
   ?this.state.dials[i]!==order[i]:!this.state.done.includes(i));
 }
 action(save:DiscoverySave,pos:T.Vector3,time:number,diving:boolean):{kind:'map'|'task'|'treasure'|'vault';message?:string}|undefined{
  const mapped=save.maps.includes(this.theme),done=save.missions.includes(this.theme);
  if(!mapped&&near(this.layout.map,pos))return {kind:'map'};
  if(mapped&&!done){const i=this.taskAt(pos);if(i>=0)return {kind:'task',message:puzzleAction(this.state,this.spec.mode,this.spec.order,i,time,26,diving)};}
  if(done&&near(this.layout.entrance,pos,1.7)){
   return {kind:save.treasures.includes(this.theme)?'vault':'treasure'};
  }
 }
 hud(save:DiscoverySave,pos:T.Vector3,time:number):DiscoveryHud{
  const mapped=save.maps.includes(this.theme),done=save.missions.includes(this.theme),treasure=save.treasures.includes(this.theme);
  const task=this.taskAt(pos);
  const target=!mapped?this.layout.map:!done?this.nextTask()??this.layout.entrance:this.layout.entrance;
  const targetName=!mapped?'Map tablet':!done?this.spec.labels[this.layout.tasks.indexOf(target)]??'Clue':!treasure?'Chest':'Hidden vault';
  return {targetName,title:this.spec.title,detail:!mapped?'Find the map tablet':!done?puzzleHint(this.spec.mode,this.spec.labels,this.spec.order,this.state,time):!treasure?'Mission complete · reveal the treasure chest':save.vaults.includes(this.theme)?'Vault cleared · replay anytime':'Treasure found · enter the hidden vault',clue: mapped?this.spec.clue:'A marked tablet near the regional crossroads reveals the side mission.',action:!mapped&&near(this.layout.map,pos)?'Read treasure map':mapped&&!done&&task>=0?'Inspect '+this.spec.labels[task]:done&&near(this.layout.entrance,pos,1.7)?treasure?'Enter '+this.spec.vault:'Open hidden treasure':'',maps:save.maps.length,treasures:save.treasures.length,vaults:save.vaults.length,marker:{x:target.x,z:target.z}};
 }
}
export class VaultRoom{
 readonly root:T.Group;readonly spec;readonly state=freshPuzzle();
 readonly spawn:[number,number,number]=[0,0,7.4];readonly arena={x:0,z:-5.25,h:0,r:3.9,rz:3.9,shape:'ellipse' as const};
 readonly points:Point[];
 private gate:T.Group;private devices:T.Group[];private exit:T.Group;
 constructor(a:WorldArt,parent:T.Object3D,readonly theme:Kingdom){
  this.spec=DISCOVERY[theme];this.root=a.group(parent);this.root.name='vault-'+theme;
  const [base,accent,detail,other,trim]=BIOME_ART[theme].colors;
  a.cube(this.root,base,0,-.32,0,15.8,.55,19.8);a.cube(this.root,detail,0,-.055,0,15.3,.10,19.3);
  for(const x of [-7.7,7.7]){a.cube(this.root,base,x,1.5,0,.60,3,19.8);for(let z=-8;z<=8;z+=4){a.drum(this.root,other,x*.94,1.45,z,.45,2.9);a.gem(this.root,accent,x*.94,3,z,.22,.32,.22);}}
  for(const z of [-9.7,9.7])a.cube(this.root,base,0,1.5,z,15.8,3,.60);
  const layouts:Record<Kingdom,number[][]>={
   forest:[[-4,2.5],[-1,6],[4.4,4.5]],lava:[[-4.8,6],[0,2.2],[4.8,6]],candy:[[-4,3],[3.6,2],[0,5.8]],
   crystal:[[-5,2],[4.8,4.4],[-3,6.8]],sky:[[-4.6,6],[0,4],[4.6,2]],castle:[[-4.4,2],[-4.4,6],[4.4,4]],
   ice:[[-4.8,4],[0,2],[4.8,4]],desert:[[4.5,6],[-4.5,6],[0,2.5]],ocean:[[-4,2.4],[4.2,2.4],[3,6.7]],
   haunted:[[-4,6.6],[4.5,3.2],[-2,2]],prehistoric:[[4.6,2],[-4.4,4],[4.6,6]],space:[[-5,5],[0,2],[5,5]]};
  this.points=layouts[theme].map(([x,z])=>({x,z,h:0}));
  // The perimeter is dressed as a miniature themed set; all decoration is behind the collision-safe walkway.
  for(const side of [-1,1])for(const z of [-7,-3,2,6]){
   const x=side*7.23;
   switch(theme){
    case 'forest':for(let i=0;i<4;i++){const y=.7+i*.65;a.branch(this.root,0x476839,[x,y-.3,z-.45],[x-side*.17,y,z+.4],.09);a.ball(this.root,accent,x-side*.18,y,z+.32,.22,.12,.38);}break;
    case 'lava':for(let i=0;i<3;i++)a.gem(this.root,0xff8c32,x-side*.12,.65+i*.87,z+Math.sin(i)*.2,.12,.66,.32);break;
    case 'candy':for(let i=0;i<5;i++)a.drum(this.root,i%2?0xfff0c8:accent,x, .35+i*.53,z,.43,.46);a.ball(this.root,0xf7a4ca,x,3.15,z,.49);break;
    case 'crystal':for(let i=0;i<3;i++)a.gem(this.root,accent,x,1.75+(i%2)*.45,z+(i-1)*.36,.27,1.55,.34).rotation.z=side*(i-1)*.21;break;
    case 'sky':for(let i=0;i<4;i++)a.ball(this.root,0xfff5dc,x,2.85+Math.sin(i)*.16,z+(i-1.5)*.4,.46,.36,.48);break;
    case 'castle':a.cube(this.root,trim,x,2.25,z,.24,.9,.85);a.gem(this.root,accent,x-side*.19,2.25,z,.11,.34,.3);for(let i=0;i<3;i++)a.cube(this.root,other,x,3.05,z+i*.43-.43,.5,.50,.31);break;
    case 'ice':for(let i=0;i<4;i++)a.gem(this.root,0xc2edff,x,2.65-(i%2)*.45,z+(i-1.5)*.31,.14,.68,.18);a.ball(this.root,0xf5fbff,x,3.09,z,.52,.20,.80);break;
    case 'desert':a.cube(this.root,trim,x,1.35,z,.61,2.7,.68);a.gem(this.root,accent,x,2.95,z,.42,.44,.42);for(let i=0;i<3;i++)a.cube(this.root,other,x-side*.32,.7+i*.65,z,.07,.14,.28);break;
    case 'ocean':for(let i=0;i<4;i++){const zz=z+(i-1.5)*.33;a.branch(this.root,accent,[x,.15,z],[x-side*.14,1.5+i%2*.55,zz],.14);a.ball(this.root,0xf7bb9f,x-side*.14,1.5+i%2*.55,zz,.16);}break;
    case 'haunted':a.branch(this.root,0x4d405a,[x,2.75,z],[x-side*.20,2.35,z],.07);a.cube(this.root,0x3a304a,x-side*.2,1.98,z,.32,.55,.39);a.gem(this.root,0xffca73,x-side*.39,1.98,z,.10,.26,.17);break;
    case 'prehistoric':for(let i=0;i<4;i++){const zz=z+(i-1.5)*.44;a.branch(this.root,0xecdbad,[x,.8,zz],[x-side*.15,2.8,zz+.28],.13);a.ball(this.root,0xecdbad,x, .8,zz,.2);}break;
    case 'space':a.hoop(this.root,accent,x,2,z,.55).rotation.y=Math.PI/2;a.hoop(this.root,trim,x,2,z,.37).rotation.y=Math.PI/2;a.gem(this.root,0xa3f7ff,x-side*.08,2,z,.16,.25,.16);break;
   }
  }
  this.gate=a.group(this.root);a.cube(this.gate,base,0,1.65,0,15.4,3.3,.42);
  for(let j=-3;j<=3;j++)a.gem(this.gate,accent,j*1.8,1.75,.27,.22,.38,.07);
  for(let j=0;j<12;j++){const q=j*Math.PI/6;a.gem(this.root,trim,Math.sin(q)*3.5,.12,-5.25+Math.cos(q)*3.5,.12,.19,.12);}
  this.devices=this.points.map((p,i)=>indicator(a,this.root,p,accent,'task',i));this.exit=indicator(a,this.root,{x:0,z:8.6,h:0},trim,'gate');
  this.exit.scale.setScalar(.72);
 }
 height(x:number,z:number){return Math.abs(x)<7.5&&Math.abs(z)<9.5?0:-5;}
 blocked(x:number,z:number){return Math.abs(x)>7.22||Math.abs(z)>9.22||!this.state.solved&&Math.abs(z)<.53;}
 cameraBlocked(x:number,y:number,z:number,r:number){return y<r||y<3.3+r&&(Math.abs(x)>7.3-r||Math.abs(z)>9.3-r||!this.state.solved&&Math.abs(z)<.28+r);}
 tick(pos:T.Vector3,time:number,dt:number){
  puzzleTick(this.state,this.spec.puzzle,time,dt,this.points.findIndex(p=>near(p,pos,1.2)));this.gate.visible=!this.state.solved;
  this.devices.forEach((g,i)=>{g.rotation.y=this.spec.puzzle==='dial'?this.state.dials[i]*Math.PI*2/3:time*.35;g.scale.y=this.state.done.includes(i)?.55:1;});
 }
 action(pos:T.Vector3,time:number){
  if(Math.hypot(pos.x,pos.z-8.6)<1.4)return {exit:true,message:'Return to kingdom'};
  const i=this.points.findIndex(p=>near(p,pos,1.3));
  if(i>=0&&!this.state.solved)return {exit:false,message:puzzleAction(this.state,this.spec.puzzle,this.spec.key,i,time,12)};
 }
 hud(save:DiscoverySave,pos:T.Vector3,time:number,defeated:boolean):DiscoveryHud{
  const i=this.points.findIndex(p=>near(p,pos,1.3)),atExit=Math.hypot(pos.x,pos.z-8.6)<1.4;
  const {puzzle,key,runes}=this.spec;
  const next=puzzle==='sequence'?key[this.state.done.length]:this.points.findIndex((_,j)=>
    puzzle==='dial'?this.state.dials[j]!==key[j]:!this.state.done.includes(j));
  const marker=this.state.solved?undefined:this.points[next];
  return {marker,targetName:marker?runes[next]:undefined,title:this.spec.vault,detail:defeated?'Secret guardian defeated! Return to the exit':this.state.solved?'Gate open · defeat '+this.spec.boss:puzzleHint(this.spec.puzzle,this.spec.runes,this.spec.key,this.state,time),clue:this.state.solved?'Enter the arena and wait for the guardian’s vulnerable phase.':'Solve the seal using its three rune pedestals.',action:atExit?'Leave vault':i>=0&&!this.state.solved?'Activate '+this.spec.runes[i]:'',maps:save.maps.length,treasures:save.treasures.length,vaults:save.vaults.length,vault:true};
 }
}
