import * as T from 'three';
import {movingSupport,PLAYER_RADIUS,PLAYER_HEIGHT} from './collision.ts';
import {slideMove,dampImpulse,type Impulse} from './physics.ts';
import {BIOME_ART,type WorldArt,type Biome} from './worldArt.ts';
import {CaveShell} from './caveArt.ts';
import {cavePoint,caveLocal,caveBlocked,expeditionPlan,type Point,type Surface,type ExpeditionPlan} from './exploration.ts';
export interface ExpeditionEvent {message:string;cache?:boolean;dialogue?:'offer'|'progress'|'complete'|'thanks';at?:Point;reward?:number;heal?:boolean;debris?:{kind:'gate'|'crate'|'pot';color:number;trim:number}}
type Item={g:T.Group;point:Point;broken:boolean;kind:'gate'|'pot'|'crate'|'relic'|'lantern'|'echo'|'wisps'|'rush';hp:number;origin:Point;motion:Impulse;color:number;trim:number};
import {townActor,rest,type TownActor,type Lips} from './acting.ts';
export class ExpeditionWorld {
 private actor?:TownActor;
 readonly plan:ExpeditionPlan;
 readonly root:T.Group;
 private guide:T.Group;
 private beacon:T.Group;
 readonly shell:CaveShell;
 private found=false;
 private opened=false;
 private clock=0;
 private deadline=0;
 get cutaway(){return !this.shell.roof.visible;}
 private gate:Item;
 private targets:Item[]=[];
 private props:Item[]=[];
 private accepted=false;
 private claimed=false;
 constructor(a:WorldArt,parent:T.Object3D,level:number,theme:Biome,start:Surface,options?:{plan?:ExpeditionPlan;continuous?:boolean}){
  this.plan=options?.plan??expeditionPlan(level,theme,start);
  const p=this.plan,[base,accent,detail,other,trim]=BIOME_ART[theme].colors;
  this.root=a.group(parent);this.root.name='expedition-'+level;
  for(const [i,f] of (options?.continuous?[]:p.floors).entries()){
   a.environment.terrain(this.root,f,theme,level*97+i);
   if(i<2){
    const bridge=a.group(this.root,f.x,f.h,f.z);bridge.rotation.y=p.angle;
    for(const s of [-1,1])for(let j=0;j<3;j++){
      a.branch(bridge,base,[s*1.43,.05,(j-1)*.9],[s*1.43,.55,(j-1)*.9],.08);
      if(j<2)a.branch(bridge,trim,[s*1.43,.48,(j-1)*.9],[s*1.43,.48,j*.9],.045);
    }
   }
  }
  const npc=a.group(this.root,p.npc.x,p.npc.h,p.npc.z);npc.rotation.y=p.angle+Math.PI;this.guide=npc;
  a.shadow(npc,0,0,.58,.48);
  const ranger=a.studio?.cast('Ranger',npc);
  if(ranger){
   this.actor=townActor(ranger,a.studio?.cast('Hat_'+theme,npc));
  }else{
  a.sculpt(npc,detail,[[0,.47,0,.35,.40,.27],[0,.80,0,.30,.26,.26]],22,.08);
  a.ball(npc,0xf4c994,0,1.0,0,.36,.34,.32);
  for(const s of [-1,1]){
   a.ball(npc,0xc7794b,s*.29,.43,.02,.15,.24,.16);
   a.ball(npc,0x5e3f39,s*.17,.13,.12,.18,.13,.24);
   a.ball(npc,0xffedd9,s*.12,1.05,.275,.115,.12,.06);
   a.ball(npc,0x362c38,s*.12,1.05,.325,.048,.067,.023);
   a.ball(npc,0xe29c82,s*.25,.95,.27,.075,.047,.033);
  }
  a.ball(npc,0xc9794f,0,.94,.29,.09,.068,.075);
  a.cube(npc,accent,0,.59,-.26,.30,.30,.13);
  a.drum(npc,trim,0,1.23,0,.44,.10,.37);
  a.ball(npc,accent,0,1.43,-.02,.31,.23,.28);
  }
  a.branch(npc,base,[.42,.06,.15],[.42,1.12,.15],.045);a.gem(npc,trim,.42,1.20,.15,.12,.17,.12);
  this.beacon=a.group(npc,0,1.90,0);a.gem(this.beacon,0xffd25b,0,0,0,.16,.23,.16);
  this.shell=new CaveShell(a,this.root,p,theme);
  const cave=this.shell.arch,rock=new T.Color(base).multiplyScalar(.65).getHex();
  // Each biome has a recognizable entrance silhouette, not just recolored stones.
  for(const s of [-1,1]){
   switch(theme){
    case 'forest':
     a.tube(cave,0x805136,[[s*2.05,0,-2.3],[s*1.7,.8,-2.24],[s*1.42,1.65,-2.2],[s*.68,2.4,-2.3]],[.30,.22,.17,.07]);a.ball(cave,0x567b3b,s*1.50,2.18,-2.21,.46,.30,.34);a.mushroom(cave,0xdb493b,s*2.26,-2.76,.77);break;
    case 'lava':
     a.gem(cave,0x4a3943,s*1.83,.96,-2.35,.31,.95,.28).rotation.z=s*.25;
     a.branch(cave,0xfdb23d,[s*1.91,.15,-2.55],[s*1.71,1.32,-2.53],.06);break;
    case 'candy':
     for(let j=0;j<7;j++)a.drum(cave,j%2?0xfbe9c5:0xe37896,s*1.87,.18+j*.24,-2.34,.26,.23,.26);
     a.ball(cave,0xf3a2c2,s*1.87,1.96,-2.34,.42,.30,.42);break;
    case 'crystal':
     for(let j=0;j<3;j++)a.gem(cave,j%2?0x84c9df:0xa89aec,s*(1.75+j*.22),.60+j*.34,-2.3,.26,.62+j*.20,.27).rotation.z=s*(.1+j*.16);break;
    case 'sky':
     for(let j=0;j<4;j++)a.ball(cave,0xddebee,s*(1.59+j*.22),.8+j*.43,-2.23,.46,.42,.41);
     a.gem(cave,0xf0c778,s*1.91,2.6,-2.21,.18,.24,.17);break;
    case 'castle':
     for(let j=0;j<5;j++)a.cube(cave,j%2?base:trim,s*1.83,.21+j*.42,-2.34,.35,.20,.32);
     a.cube(cave,accent,s*1.82,2.35,-2.34,.45,.18,.43);break;
    case 'ice':
     for(let j=0;j<3;j++)a.gem(cave,j%2?0xe8f7f3:0x80c6de,s*(1.75+j*.26),.62+j*.3,-2.36,.25,.73,.27).rotation.z=s*.16;
     a.ball(cave,0xe5f5ef,s*2.04,.05,-2.30,.47,.16,.44);break;
    case 'desert':
     for(let j=0;j<5;j++)a.cube(cave,j%2?0xe6b96c:0xc58f51,s*1.83,.23+j*.43,-2.35,.32,.21,.28);
     a.gem(cave,0x5cb0a6,s*1.83,2.25,-2.67,.16,.24,.06);break;
    case 'ocean':
     for(let j=0;j<3;j++)a.branch(cave,j%2?0xeb8f82:0xa76daf,[s*1.9,.08,-2.4],[s*(1.6+j*.30),.68+j*.39,-2.28],.13);
     a.ball(cave,0xe9dec6,s*2.09,.26,-2.52,.35,.16,.34);break;
    case 'haunted':
     a.branch(cave,0x625262,[s*2.03,.05,-2.45],[s*1.77,2.20,-2.32],.10);a.cube(cave,0x695876,s*1.77,1.58,-2.60,.27,.39,.26);
     a.ball(cave,0xffce7b,s*1.77,1.58,-2.86,.15,.18,.07);break;
    case 'prehistoric':
     a.tube(cave,0xf1d5a0,[[s*2.0,.12,-2.4],[s*1.89,.9,-2.36],[s*1.48,1.84,-2.23],[s*.81,2.38,-2.2]],[.19,.17,.15,.07]);break;
    case 'space':
     a.cube(cave,0x738396,s*1.84,1.04,-2.33,.35,1.04,.33);
     for(let j=0;j<4;j++)a.cube(cave,0x71dfd4,s*1.84,.40+j*.44,-2.67,.24,.075,.025);
     a.cube(cave,0xb1b1c2,s*1.84,2.14,-2.33,.43,.13,.43);break;
   }
  }
  a.ball(cave,detail,-2.15,.30,-1.4,.38,.30,.42);
  a.ball(cave,detail,2.08,.35,-1.4,.38,.34,.46);
  this.shell.finishEntrance();
  const create=(point:Point,kind:Item['kind'],i:number)=>{
   const g=a.group(this.root,point.x,point.h,point.z);g.rotation.y=p.angle+(kind==='gate'?0:(i%3-1)*.2);
   a.shadow(g,0,0,kind==='gate'?1.02:.38,.34);
   if(kind==='gate'){
    g.scale.set(1.23,1.29,1);
    a.sculpt(g,rock,[[0,.68,0,1.15,.73,.45],[-.73,.95,0,.65,.95,.41],[.73,.85,.03,.68,.88,.44],[.05,1.70,.05,.87,.67,.41]],24,.08);
    const crack:[number,number,number][]=[[.13,2.15,-.38],[-.12,1.53,-.5],[.15,1.22,-.54],[-.19,.97,-.53],[.06,.43,-.53],[-.18,.16,-.43]];
    a.tube(g,0xffc972,crack,[.03,.05,.06,.05,.04,.016]);
    a.tube(g,0xffc972,[crack[2],[.46,1.36,-.5],[.73,1.11,-.48]],[.05,.037,.011]);
   }else if(kind==='crate'){
    a.cube(g,base,0,.37,0,.40,.37,.40);
    for(const y of [.12,.63])a.cube(g,trim,0,y,0,.43,.045,.43);
    a.cube(g,detail,0,.37,-.42,.07,.32,.04).rotation.z=.72;
    a.cube(g,detail,0,.37,-.42,.07,.32,.04).rotation.z=-.72;
   }else if(kind==='pot'){
    a.ball(g,accent,0,.33,0,.31,.34,.31);a.drum(g,trim,0,.63,0,.23,.09,.23);a.drum(g,base,0,.69,0,.14,.016,.14);
   }else if(kind==='echo'){
    const enamel=[0xe15b69,0x54b9eb,0x83bc4f][i];
    a.drum(g,rock,0,.28,0,.41,.28);
    a.drum(g,enamel,0,.6,0,.45,.09);
    for(let j=0;j<=i;j++)a.ball(g,0xfff5c6,(j-i*.5)*.22,.71,0,.085,.046,.085);
    a.hoop(g,trim,0,.65,0,.42).rotation.x=Math.PI/2;
   }else if(kind==='wisps'){
    a.ball(g,0xffca36,0,0,0,.22,.19,.26);
    for(const side of [-1,1]){
     a.ball(g,0xc3fff4,side*.21,.15,0,.16,.21,.09).rotation.z=-side*.63;
     a.ball(g,0x432742,side*.077,.03,-.22,.035);
    }
   }else if(kind==='rush'){
    a.drum(g,rock,0,.3,0,.24,.29);
    a.drum(g,trim,0,.59,0,.32,.075);
    a.gem(g,0xff9043,0,.9,0,.22,.34,.22);
   }else {
    a.drum(g,rock,0,.12,0,.32,.18,.32);
    a.gem(g,kind==='relic'?0xffcc65:0x8ee9df,0,.54,0,.20,.31,.20);a.hoop(g,trim,0,.56,0,.30).rotation.x=Math.PI/2;
   }
   return {g,point:{...point},origin:{...point},kind,broken:false,hp:kind==='gate'?2:1,motion:{vx:0,vz:0},color:kind==='gate'?rock:kind==='crate'?base:accent,trim} satisfies Item;
  };
  this.gate=create(p.gate,'gate',0);
  this.targets=p.targets.map((point,i)=>create(point,p.kind==='relic'?'relic':p.kind==='lanterns'?'lantern':p.kind==='supplies'?'crate':p.kind,i));
  this.props=p.props.map((point,i)=>create(point,i%2?'pot':'crate',i));
 }
 private distance(p:Point,position:T.Vector3){return Math.abs(position.y-p.h)<1.4?Math.hypot(position.x-p.x,position.z-p.z):Infinity;}
 reset(claimed:boolean,opened=false){
  this.claimed=claimed;this.opened=opened;this.accepted=opened||claimed;
  this.found=false;this.clock=this.deadline=0;
  for(const i of [this.gate,...this.props,...this.targets]){
   i.broken=false;i.hp=i.kind==='gate'?2:1;i.g.visible=true;
   if(i.kind==='gate')i.g.scale.set(1.23,1.29,1);
   Object.assign(i.point,i.origin);i.g.position.set(i.point.x,i.point.h,i.point.z);i.motion.vx=i.motion.vz=0;
  }
  if(claimed||opened)for(const i of this.targets){i.broken=true;i.g.visible=false;}
  this.shell.cut(false,0);this.shell.treasure(this.done,opened,0);this.beacon.visible=!claimed;
 }
 private get done(){return this.targets.every(i=>i.broken);}
 private get count(){return this.targets.filter(i=>i.broken).length;}
 private retry(){
  this.deadline=0;
  for(const item of this.targets){item.broken=false;item.g.visible=true;}
 }
 private nearby(position:T.Vector3,limit=1.55){
  const choices:[string,number,Item?][]=[['guide',this.distance(this.plan.npc,position)]];
  if(!this.opened)choices.push(['chest',this.distance(this.plan.chest,position)]);
  for(const i of [this.gate,...this.props,...this.targets])if(!i.broken)choices.push([i.kind,this.distance(i.point,position),i]);
  return choices.filter(c=>c[1]<limit).sort((a,b)=>a[1]-b[1])[0];
 }
 private warmth(position:T.Vector3){
  const d=Math.hypot(position.x-this.plan.gate.x,position.z-this.plan.gate.z);
  return d<6?'Hot':d<11?'Warm':'Cold';
 }
 destination(position:T.Vector3){
  if(this.claimed&&this.opened)return;
  if(!this.accepted||this.opened)return {point:this.plan.npc,label:this.opened?'Return to guide':'Cave guide'};
  if(!this.gate.broken){
   if(!this.found)return {point:{x:position.x,z:position.z},label:'Cave · '+this.warmth(position),searching:true};
   return {point:this.gate.point,label:'Cracked gate'};
  }
  if(this.done)return {point:this.plan.chest,label:'Treasure chest'};
  if(this.plan.kind==='echo'){
   const index=this.plan.key[this.count];
   return {point:this.targets[index].point,label:'Chime '+(index+1)};
  }
  const targets=this.targets.filter(i=>!i.broken);
  const range=(i:Item)=>Math.hypot(i.point.x-position.x,i.point.z-position.z);
  const item=targets.sort((a,b)=>range(a)-range(b))[0];
  if(item)return {point:item.point,label:'Cave '+(item.kind==='wisps'?'firefly':item.kind==='rush'?'beacon':item.kind==='lantern'?'crystal':item.kind)};
 }
 private instruction(position:T.Vector3){
  const p=this.plan;
  if(this.opened)return this.claimed?'Secret mission complete · Chest looted':'Return to '+p.guide+' for your reward.';
  if(!this.accepted)return 'Find '+p.guide+' ('+Math.round(Math.hypot(position.x-p.npc.x,position.z-p.npc.z))+'m) for a cave clue.';
  if(!this.gate.broken)return this.found?'Break the cracked rock · '+this.gate.hp+(this.gate.hp===1?' hit left':' hits left'):this.warmth(position)+' · '+p.clue;
  if(this.done)return 'Treasure unlocked! Open the gold chest.';
  if(p.kind==='echo')return 'Chime dots · '+p.key.map(i=>i+1).join(' → ')+' · '+this.count+'/3';
  if(p.kind==='rush'&&this.deadline)return 'Beacons · '+this.count+'/3 · '+Math.ceil(this.deadline-this.clock)+'s left';
  return p.brief+' '+this.count+'/'+this.targets.length;
 }
 private roomDirection(position:T.Vector3,yaw:number){
  if(!this.cutaway)return;
  const exit=this.opened||!this.accepted;
  const local=caveLocal(this.plan,position.x,position.z);
  // Route through the door before handing navigation back to the outdoor guide.
  const next=exit?{label:'Exit',point:local.v> -2.5?this.plan.gate:cavePoint(this.plan.cave,this.plan.angle,0,-4.9)}:this.destination(position);
  if(!next)return;
  const dx=next.point.x-position.x,dz=next.point.z-position.z;
  return {label:next.label,distance:Math.hypot(dx,dz),angle:Math.atan2(dx,-dz)+yaw,opened:this.opened};
 }
 status(position:T.Vector3,yaw=0){
  const near=this.nearby(position),text=this.instruction(position);
  const actions:Record<string,string>={guide:'Talk to '+this.plan.guide,chest:this.done?'Open treasure':'Inspect lock',relic:'Take keepsake',lantern:'Restore crystal',gate:'Break cracked rock',wisps:'Catch firefly',rush:'Light beacon',echo:'Play chime '+(near?.[2]?this.targets.indexOf(near[2])+1:'')};
  const action=near?(actions[near[0]]??'Break '+near[0]):'';
  return {text,action,room:this.roomDirection(position,yaw),title:this.plan.title,inside:this.cutaway,hint:this.accepted&&!(this.opened&&this.claimed)?text:undefined};
 }
 update(time:number,position:T.Vector3,yaw=0){
  this.clock=time;
  const distance=this.distance(this.plan.npc,position);
  this.actor?.pose(time,distance<3.5);
  if(distance<4)this.guide.rotation.y=Math.atan2(position.x-this.plan.npc.x,position.z-this.plan.npc.z);
  this.beacon.position.y=1.9+Math.sin(time*3)*.13;
  this.beacon.rotation.y=time*1.8;
  const {u,v}=caveLocal(this.plan,position.x,position.z);
  if(v<=-2&&this.distance(this.plan.gate,position)<4.2)this.found=true;
  const inside=this.gate.broken&&v>=-4.45&&v<4.1&&Math.abs(u)<(v< -1.96?1.94:3.76);
  this.shell.cut(inside,yaw-this.plan.angle,u,v);
  this.shell.treasure(this.done,this.opened,time);
  if(this.deadline&&time>=this.deadline&&!this.done)this.retry();
  if(this.plan.kind==='wisps')this.targets.forEach(({point,origin,g},i)=>{
   const t=time*1.7+i*2.1;
   point.x=origin.x+Math.sin(t)*.43;point.z=origin.z+Math.cos(t*1.4)*.36;
   g.position.set(point.x,point.h+.88+Math.sin(t*2.2)*.19,point.z);
  });
 }
 present(player:T.Vector3,time:number,speaking:boolean,lips:Lips=rest){
  this.actor?.pose(time,false,speaking,lips);
  const p=this.plan.npc;
  this.guide.rotation.y=Math.atan2(player.x-p.x,player.z-p.z);
  this.guide.rotation.z=speaking?Math.sin(time*4.8)*.027:0;
  this.guide.position.y=p.h+(speaking?Math.abs(Math.sin(time*4.8))*.035:0);
 }
 endPresentation(){this.actor?.pose(this.clock);this.guide.position.y=this.plan.npc.h;this.guide.rotation.z=0;}
 blocked(x:number,z:number,_y:number){
  return caveBlocked(this.plan,!this.gate.broken,x,z);
 }
 /** The camera sees finite cave walls/roof even though the sealed gameplay footprint blocks all jumps. */
 cameraBlocked(x:number,y:number,z:number,r=.20,combat=false){
  const p=this.plan,dy=y-p.cave.h,{u,v}=caveLocal(p,x,z);
  if((combat||!this.cutaway)&&dy+r>0&&dy-r<4.82){
   if(caveBlocked(p,!this.gate.broken,x,z))return true;
   if(dy>2.52-r&&Math.abs(u)<4.88+r&&v> -3.3-r&&v<5.1+r)return true;
  }
  return this.solidItems().some(({point:q,r:radius,h})=>y+r>q.h&&y-r<q.h+h&&Math.hypot(x-q.x,z-q.z)<r+radius);
 }
 private radius(i:Item){return i.kind==='crate'?.43:.32;}
 private canPlace(i:Item,x:number,z:number,height:(x:number,z:number)=>number,solid:(x:number,z:number,y:number)=>boolean){
  const r=this.radius(i),h=height(x,z);
  if(h<-3||Math.abs(h-i.point.h)>.20)return false;
  for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
   const xx=x+dx,zz=z+dz;
   if(Math.abs(height(xx,zz)-h)>.24||solid(xx,zz,h)||this.blocked(xx,zz,h))return false;
  }
  if(Math.hypot(x-this.plan.chest.x,z-this.plan.chest.z)<r+.92)return false;
  if(Math.hypot(x-this.plan.npc.x,z-this.plan.npc.z)<r+.65)return false;
  // Keep the required gate/quest collectibles and guide conversation accessible.
  if(!this.gate.broken&&Math.hypot(x-this.plan.gate.x,z-this.plan.gate.z)<r+1.25)return false;
  if(this.targets.some(j=>!j.broken&&Math.hypot(x-j.point.x,z-j.point.z)<r+.70))return false;
  return !this.props.some(j=>j!==i&&!j.broken&&Math.hypot(x-j.point.x,z-j.point.z)<r+this.radius(j)+.04);
 }
 private moveProp(i:Item,dx:number,dz:number,height:(x:number,z:number)=>number,solid:(x:number,z:number,y:number)=>boolean){
  const p=i.point,q=slideMove(p.x,p.z,dx,dz,(x,z)=>this.canPlace(i,x,z,height,solid));
  const travel=Math.hypot(q.x-p.x,q.z-p.z);if(travel<1e-5)return 0;p.x=q.x;p.z=q.z;p.h=height(q.x,q.z);
  i.g.position.set(p.x,p.h,p.z);return travel;
 }
 /** Only optional props move; mission crates themselves remain at their designed objective points. */
 push(position:T.Vector3,dx:number,dz:number,dt:number,height:(x:number,z:number)=>number,solid:(x:number,z:number,y:number)=>boolean){
  const len=Math.hypot(dx,dz);if(len<.001||dt<=0)return false;
  let pushed=false;
  for(const i of this.props){
   if(i.broken||Math.abs(position.y-i.point.h)>.24)continue;
   const ox=i.point.x-position.x,oz=i.point.z-position.z;
   if(ox*dx+oz*dz<=0||Math.hypot(position.x+dx-i.point.x,position.z+dz-i.point.z)>this.radius(i)+PLAYER_RADIUS+.035)continue;
   const amount=Math.min(len,.16),mx=dx/len*amount,mz=dz/len*amount;
   const travel=this.moveProp(i,mx,mz,height,solid);
   if(travel>.002){i.motion.vx=mx/dt*.42;i.motion.vz=mz/dt*.42;pushed=true;}
  }
  return pushed;
 }
 physicsTick(dt:number,player:T.Vector3,height:(x:number,z:number)=>number,solid:(x:number,z:number,y:number)=>boolean){
  for(const i of this.props){
   if(i.broken||Math.hypot(i.motion.vx,i.motion.vz)<.08)continue;
   const move=this.moveProp(i,i.motion.vx*dt,i.motion.vz*dt,height,(x,z,y)=>solid(x,z,y)||(Math.abs(y-player.y)<.6&&Math.hypot(x-player.x,z-player.z)<PLAYER_RADIUS+.08));
   if(move<.001||!dampImpulse(i.motion,dt,11))i.motion.vx=i.motion.vz=0;
  }
 }
 private solidItems(){
  return [ {point:this.plan.chest,r:.63,h:1}, {point:this.plan.npc,r:.34,h:1.42},...this.props.concat(this.targets).filter(i=>!i.broken&&(i.kind==='crate'||i.kind==='pot')).map(i=>({point:i.point,r:i.kind==='crate'?.41:.30,h:i.kind==='crate'?.70:.51})) ];
 }
 objectBlocked(x:number,z:number,y:number,from?:T.Vector3){
  return this.solidItems().some(({point:p,r,h})=>Math.hypot(x-p.x,z-p.z)<r+PLAYER_RADIUS&&y<p.h+h-.045&&y+PLAYER_HEIGHT>p.h&&
   (!from||Math.hypot(from.x-p.x,from.z-p.z)>=r+PLAYER_RADIUS||
    (x-from.x)*(from.x-p.x)+(z-from.z)*(from.z-p.z)<0));
 }
 objectSupport(x:number,z:number,y:number){
  let top=-Infinity;
  const near=(p:Point,r:number)=>y>=p.h-.045 && (x-p.x)**2+(z-p.z)**2<=r*r;
  if(near(this.plan.chest,1.1))top=movingSupport(this.shell.chest,x,z,y);
  if(near(this.plan.npc,.65))top=Math.max(top,movingSupport(this.guide,x,z,y,this.beacon));
  for(const items of [this.props,this.targets])for(const i of items){
   if(!i.broken&&(i.kind==='crate'||i.kind==='pot')&&near(i.point,.67))
    top=Math.max(top,movingSupport(i.g,x,z,y));
  }
  return top;
 }
 private breakItem(i:Item,damage:number):ExpeditionEvent {
  if(i.broken)return {message:''};
  if(this.targets.includes(i)&&(!this.accepted||!this.gate.broken))return {message:!this.accepted?'Speak to the guide first.':'Break the cave entrance first.'};
  if(i.kind==='gate')this.found=true;
  if(i.kind==='echo'&&this.plan.key[this.count]!==this.targets.indexOf(i)){
   this.retry();return {message:'Wrong note! Start with chime '+(this.plan.key[0]+1)+'.'};
  }
  if(i.kind==='rush'&&!this.deadline)this.deadline=this.clock+12;
  i.hp-=damage;
  if(i.hp>0){i.g.scale.multiplyScalar(.94);return {message:'Cracked! Hit again.',at:i.point};}
  i.broken=true;i.g.visible=false;
  const target=this.targets.includes(i);
  return {message:i.kind==='gate'?'Hidden entrance opened!':target?(this.done?'Secret objective complete! Open the gold chest.':'Secret objective updated.'):'Smashed! A little clay dust.',at:i.point,heal:!target&&i.kind==='pot',debris:i.kind==='gate'||i.kind==='crate'||i.kind==='pot'?{kind:i.kind,color:i.color,trim:i.trim}:undefined};
 }
 act(position:T.Vector3):ExpeditionEvent{
  const near=this.nearby(position);if(!near)return {message:'Move closer to a guide or an object.'};
  if(near[0]==='guide'){
   if(this.claimed&&!this.opened)return {dialogue:'progress',message:'Your gold chest awaits. '+this.plan.clue};
   if(this.claimed)return {dialogue:'thanks',message:'Thanks again, explorer! The cave is yours to explore.'};
   if(!this.accepted){this.accepted=true;return {dialogue:'offer',message:this.plan.clue+' '+this.plan.brief};}
   if(this.done){this.claimed=true;this.beacon.visible=false;return {dialogue:'complete',message:'Secret mission complete! +'+this.plan.reward+' coins · +25 XP',reward:this.plan.reward};}
   return {dialogue:'progress',message:this.instruction(position)};
  }
  if(near[0]==='chest'){
   if(!this.gate.broken||!this.done)return {message:'Locked · '+this.instruction(position)};
   this.opened=true;
   return {cache:true,at:this.plan.chest,message:'Treasure found!'};
  }
  return this.breakItem(near[2]!,1);
 }
 strike(position:T.Vector3,range:number,damage:number,canHit?:(p:Point)=>boolean):ExpeditionEvent|undefined{
  const from=caveLocal(this.plan,position.x,position.z);
  const interior=this.gate.broken&&Math.abs(from.u)<3.7&&from.v> -3.3&&from.v<4.04;
  const item=[this.gate,...(interior?this.props:this.props.slice(0,1)),...this.targets.filter(t=>interior&&t.kind==='crate')].filter(i=>!i.broken&&this.distance(i.point,position)<range&&(!canHit||canHit(i.point))).sort((a,b)=>this.distance(a.point,position)-this.distance(b.point,position))[0];
  if(item)return this.breakItem(item,damage);
 }
}
