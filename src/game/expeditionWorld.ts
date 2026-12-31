import * as T from 'three';
import {PLAYER_RADIUS,PLAYER_HEIGHT} from './collision.ts';
import {slideMove,dampImpulse,type Impulse} from './physics.ts';
import {BIOME_ART,type WorldArt,type Biome} from './worldArt.ts';
import {caveBlocked,expeditionPlan,type Point,type Surface,type ExpeditionPlan} from './exploration.ts';
export interface ExpeditionEvent {message:string;dialogue?:'offer'|'progress'|'complete'|'thanks';at?:Point;reward?:number;heal?:boolean;debris?:{kind:'gate'|'crate'|'pot';color:number;trim:number}}
type Item={g:T.Group;point:Point;broken:boolean;kind:'gate'|'pot'|'crate'|'relic'|'lantern';hp:number;origin:Point;motion:Impulse;color:number;trim:number};
export class ExpeditionWorld {
 readonly plan:ExpeditionPlan;
 readonly root:T.Group;
 private guide:T.Group;
 private beacon:T.Group;
 private roof:T.Group;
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
  a.branch(npc,base,[.42,.06,.15],[.42,1.12,.15],.045);a.gem(npc,trim,.42,1.20,.15,.12,.17,.12);
  this.beacon=a.group(npc,0,1.90,0);a.gem(this.beacon,0xffd25b,0,0,0,.16,.23,.16);
  const cave=a.group(this.root,p.cave.x,p.cave.h,p.cave.z);cave.rotation.y=p.angle;
  // A walk-in cave, with cutaway ceiling so third-person play remains readable.
  const rock=new T.Color(base).multiplyScalar(.65).getHex();
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    a.ball(cave,j%2?base:rock,s*(2.03-.04*j),.65+(j%2)*.25,-1.8+j*1.0,.58,.82,.78);
    a.ball(cave,rock,s*2.05,1.45,-1.75+j*1.0,.48,.66,.65);
   }
   a.ball(cave,detail,s*1.64,.24,-2.20,.52,.28,.52);
   a.gem(cave,trim,s*1.80,1.02,-1.94,.19,.32,.19);
  }
  for(let j=0;j<5;j++)a.ball(cave,j%2?rock:base,(j-2)*.77,.85,2.18,.65,1.08,.55);
  this.roof=a.group(cave);
  for(let j=0;j<5;j++){
   const theta=j*Math.PI/4;
   a.ball(cave,j%2?base:rock,Math.cos(theta)*1.8,1.12+Math.sin(theta)*1.33,-2.08,.78,.68,.68);
   a.ball(this.roof,rock,Math.cos(theta)*1.65,1.24+Math.sin(theta)*1.13,1.22,.82,.64,1.26);
  }
  // Each biome has a recognizable entrance silhouette, not just recolored stones.
  for(const s of [-1,1]){
   switch(theme){
    case 'forest':
     a.tube(cave,0x805136,[[s*2.05,0,-2.3],[s*1.7,.8,-2.24],[s*1.42,1.65,-2.2],[s*.68,2.4,-2.3]],[.30,.22,.17,.07]);a.ball(cave,0x567b3b,s*1.50,2.18,-2.21,.46,.30,.34);a.mushroom(cave,0xc56749,s*2.26,-2.4,.48);break;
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
  const create=(point:Point,kind:Item['kind'],i:number)=>{
   const g=a.group(this.root,point.x,point.h,point.z);g.rotation.y=p.angle+(kind==='gate'?0:(i%3-1)*.2);
   a.shadow(g,0,0,kind==='gate'?1.02:.38,.34);
   if(kind==='gate'){
    a.sculpt(g,rock,[[0,.68,0,1.15,.73,.45],[-.73,.95,0,.65,.95,.41],[.73,.85,.03,.68,.88,.44],[.05,1.70,.05,.87,.67,.41]],24,.08);
    for(const s of [-1,1])a.branch(g,trim,[s*.22,.30,-.40],[s*.08,.86,-.44],.035);
   }else if(kind==='crate'){
    a.cube(g,base,0,.37,0,.40,.37,.40);
    for(const y of [.12,.63])a.cube(g,trim,0,y,0,.43,.045,.43);
    a.cube(g,detail,0,.37,-.42,.07,.32,.04).rotation.z=.72;
    a.cube(g,detail,0,.37,-.42,.07,.32,.04).rotation.z=-.72;
   }else if(kind==='pot'){
    a.ball(g,accent,0,.33,0,.31,.34,.31);a.drum(g,trim,0,.63,0,.23,.09,.23);a.drum(g,base,0,.69,0,.14,.016,.14);
   }else {
    a.drum(g,rock,0,.12,0,.32,.18,.32);
    a.gem(g,kind==='relic'?0xffcc65:0x8ee9df,0,.54,0,.20,.31,.20);a.hoop(g,trim,0,.56,0,.30).rotation.x=Math.PI/2;
   }
   return {g,point:{...point},origin:{...point},kind,broken:false,hp:kind==='gate'?2:1,motion:{vx:0,vz:0},color:kind==='gate'?rock:kind==='crate'?base:accent,trim} satisfies Item;
  };
  this.gate=create(p.gate,'gate',0);
  this.targets=p.targets.map((point,i)=>create(point,p.kind==='relic'?'relic':p.kind==='lanterns'?'lantern':'crate',i));
  this.props=p.props.map((point,i)=>create(point,i%2?'pot':'crate',i));
 }
 private distance(p:Point,position:T.Vector3){return Math.abs(position.y-p.h)<1.4?Math.hypot(position.x-p.x,position.z-p.z):Infinity;}
 reset(claimed:boolean){
  this.claimed=claimed;this.accepted=false;
  for(const i of [this.gate,...this.props,...this.targets]){i.broken=false;i.hp=i.kind==='gate'?2:1;i.g.visible=true;i.g.scale.setScalar(1);Object.assign(i.point,i.origin);i.g.position.set(i.point.x,i.point.h,i.point.z);i.motion.vx=i.motion.vz=0;}
  if(claimed)for(const i of this.targets){i.broken=true;i.g.visible=false;}
  this.roof.visible=true;this.beacon.visible=!claimed;
 }
 private get done(){return this.targets.every(i=>i.broken);}
 private nearby(position:T.Vector3,limit=1.55){
  const choices:[string,number,Item?][]=[['guide',this.distance(this.plan.npc,position)]];
  for(const i of [this.gate,...this.props,...this.targets])if(!i.broken)choices.push([i.kind,this.distance(i.point,position),i]);
  return choices.filter(c=>c[1]<limit).sort((a,b)=>a[1]-b[1])[0];
 }
 destination(position:T.Vector3){
  if(this.claimed)return;
  if(!this.accepted||this.done)return {point:this.plan.npc,label:this.done?'Return to guide':'Cave guide'};
  if(!this.gate.broken)return {point:this.gate.point,label:'Cracked gate'};
  const targets=this.targets.filter(i=>!i.broken);
  const range=(i:Item)=>Math.hypot(i.point.x-position.x,i.point.z-position.z);
  const item=targets.sort((a,b)=>range(a)-range(b))[0];
  if(item)return {point:item.point,label:'Cave '+item.kind};
 }
 status(position:T.Vector3){
  const near=this.nearby(position);
  const text=this.claimed?'Secret mission complete':!this.accepted?'Find the guide · '+this.plan.guide+' ('+Math.round(Math.hypot(position.x-this.plan.npc.x,position.z-this.plan.npc.z))+'m)':
   this.done?'Return to '+this.plan.guide+' for your reward.':!this.gate.broken?'Break the cracked cave entrance.':this.plan.brief+' '+this.targets.filter(i=>i.broken).length+'/'+this.targets.length;
  const action=near?(near[0]==='guide'?'Talk to '+this.plan.guide:near[0]==='relic'?'Take keepsake':near[0]==='lantern'?'Restore crystal':near[0]==='gate'?'Break cracked rock':'Break '+near[0]):'';
  return {text:near?.[2]&&this.props.includes(near[2])?text+" · Walk into the prop to push it.":text,action,title:this.plan.title};
 }
 update(time:number,position:T.Vector3){
  this.beacon.position.y=1.9+Math.sin(time*3)*.13;
  this.beacon.rotation.y=time*1.8;
  const distance=this.distance(this.plan.cave,position);
  this.roof.visible=!this.gate.broken||distance>2.85;
 }
 present(player:T.Vector3,time:number,speaking:boolean){
  const p=this.plan.npc;
  this.guide.rotation.y=Math.atan2(player.x-p.x,player.z-p.z);
  this.guide.rotation.z=speaking?Math.sin(time*4.8)*.027:0;
  this.guide.position.y=p.h+(speaking?Math.abs(Math.sin(time*4.8))*.035:0);
 }
 endPresentation(){this.guide.position.y=this.plan.npc.h;this.guide.rotation.z=0;}
 blocked(x:number,z:number,_y:number){
  return caveBlocked(this.plan,!this.gate.broken,x,z);
 }
 /** The camera sees finite cave walls/roof even though the sealed gameplay footprint blocks all jumps. */
 cameraBlocked(x:number,y:number,z:number,r=.20){
  const p=this.plan,dy=y-p.cave.h,dx=x-p.cave.x,dz=z-p.cave.z;
  const u=dx*Math.cos(p.angle)-dz*Math.sin(p.angle),v=dx*Math.sin(p.angle)+dz*Math.cos(p.angle);
  if(dy+r>0&&dy-r<2.65){
   if(caveBlocked(p,false,x,z))return true;
   if(!this.gate.broken&&Math.abs(u)<1.35+r&&Math.abs(v+2.75)<.45+r&&dy<2.4+r)return true;
   if(this.roof.visible&&dy>1.95-r&&Math.abs(u)<2.2+r&&v>-.1-r&&v<2.6+r)return true;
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
  return [ {point:this.plan.npc,r:.34,h:1.42},...this.props.concat(this.targets).filter(i=>!i.broken&&(i.kind==='crate'||i.kind==='pot')).map(i=>({point:i.point,r:i.kind==='crate'?.41:.30,h:i.kind==='crate'?.70:.51})) ];
 }
 objectBlocked(x:number,z:number,y:number){
  return this.solidItems().some(({point:p,r,h})=>Math.hypot(x-p.x,z-p.z)<r+PLAYER_RADIUS&&y<p.h+h-.045&&y+PLAYER_HEIGHT>p.h);
 }
 objectSupport(x:number,z:number,y:number){
  let top=-Infinity;
  for(const {point:p,r,h} of this.solidItems())if(Math.hypot(x-p.x,z-p.z)<r+.1&&p.h+h<=y+.045)top=Math.max(top,p.h+h);
  return top;
 }
 private breakItem(i:Item,damage:number):ExpeditionEvent {
  if(i.broken)return {message:''};
  if(this.targets.includes(i)&&(!this.accepted||!this.gate.broken))return {message:!this.accepted?'Speak to the guide first.':'Break the cave entrance first.'};
  i.hp-=damage;
  if(i.hp>0){i.g.scale.setScalar(.94);return {message:'Cracked! Hit again.',at:i.point};}
  i.broken=true;i.g.visible=false;
  const target=this.targets.includes(i);
  return {message:i.kind==='gate'?'Hidden entrance opened!':target?(this.done?'Secret objective complete! Return to the guide.':'Secret objective updated.'):'Smashed! A little clay dust.',at:i.point,heal:!target&&i.kind==='pot',debris:i.kind==='gate'||i.kind==='crate'||i.kind==='pot'?{kind:i.kind,color:i.color,trim:i.trim}:undefined};
 }
 act(position:T.Vector3):ExpeditionEvent{
  const near=this.nearby(position);if(!near)return {message:'Move closer to a guide or an object.'};
  if(near[0]==='guide'){
   if(this.claimed)return {dialogue:'thanks',message:'Thanks again, explorer! The cave is yours to explore.'};
   if(!this.accepted){this.accepted=true;return {dialogue:'offer',message:this.plan.guide+': '+this.plan.brief};}
   if(this.done){this.claimed=true;this.beacon.visible=false;return {dialogue:'complete',message:'Secret mission complete! +'+this.plan.reward+' coins · +25 XP',reward:this.plan.reward};}
   return {dialogue:'progress',message:this.plan.brief};
  }
  return this.breakItem(near[2]!,1);
 }
 strike(position:T.Vector3,range:number,damage:number,canHit?:(p:Point)=>boolean):ExpeditionEvent|undefined{
  const item=[this.gate,...this.props,...this.targets.filter(t=>t.kind==='crate')].filter(i=>!i.broken&&this.distance(i.point,position)<range&&(!canHit||canHit(i.point))).sort((a,b)=>this.distance(a.point,position)-this.distance(b.point,position))[0];
  if(item)return this.breakItem(item,damage);
 }
}
