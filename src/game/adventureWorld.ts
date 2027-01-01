import * as T from 'three';
import {type WorldArt,BIOME_ART} from './worldArt.ts';
import {sitePicker} from './sitePlacement.ts';
import {markSolid} from './collision.ts';
import {type RegionPlan} from './overworld.ts';
import type {Point} from './exploration.ts';
import {type AdventureSave,type MountId,resourceFor,EVENT_TYPES,startEvent,eventCollect,type EventRun,type Resource} from './adventure.ts';
export type AdventureHud={shopNear:boolean;action:string;mount?:MountId;altitude:number;event?:{title:string;detail:string;remaining:number;count:number};shopName:string;marker?:{x:number;z:number};trader:{x:number;z:number}};
export function adventureLayout(p:RegionPlan,blocked:(x:number,z:number,h:number)=>boolean,reserved:Point[]){
 const pick=sitePicker(p,blocked,reserved,2.1,2,.65);
 const shop=pick(-1,2),resources=[pick(-11,3),pick(10,5),pick(2,12)];
 const events=[pick(-7,0),pick(6,0),pick(0,9)];
 const routes=[events,[pick(11,-4),pick(-4,-7),pick(-7,11)],[pick(6,11),pick(-12,-5),pick(1,4)]];
 return {shop,resources,events,routes};

}
const near=(p:Point,v:T.Vector3,r=1.45)=>Math.hypot(p.x-v.x,p.z-v.z)<r&&Math.abs(p.h-v.y)<.9;
import {townActor,type TownActor} from './acting.ts';
export class AdventureRegion{
 private seller?:TownActor;
 readonly shop:T.Group;readonly root:T.Group;readonly resources:T.Group[];readonly pickups:T.Group[];readonly layout;readonly types:Resource[];
 private routeIndex=-1;
 run?:EventRun;nextEvent=0;
 constructor(a:WorldArt,parent:T.Object3D,readonly plan:RegionPlan,layout:ReturnType<typeof adventureLayout>){
  this.layout=layout;this.root=a.group(parent);const c=BIOME_ART[plan.theme].colors[1],p=layout.shop,g=a.group(this.root,p.x,p.h,p.z);
  this.shop=markSolid(g) as T.Group;
  a.shadow(g,0,0,.8,.65);a.cube(g,0x81563c,0,.32,.18,1.24,.64,.58);
  const trader=a.studio?.cast('Trader',g);
  if(trader){trader.position.set(0,.31,-.26);this.seller=townActor(trader);}
  else{
  a.ball(g,c,0,.87,-.28,.32,.45,.28);a.ball(g,0xe8b88b,0,1.37,-.22,.30,.31,.27);
  a.drum(g,0x805b43,0,1.65,-.22,.39,.12);a.ball(g,c,0,1.74,-.22,.26,.16,.27);
  for(const side of [-1,1]){a.ball(g,0x352c36,side*.10,1.4,.03,.047,.055,.034);}
  }
  for(const side of [-1,1]){a.branch(g,0x81563c,[side*.59,.28,-.1],[side*.59,2.02,-.1],.07);}
  a.cube(g,c,0,2.04,-.1,1.45,.26,.90);a.cube(g,0xffdf9c,0,2.18,-.1,.76,.14,.67);
  this.types=[resourceFor[plan.theme],'clay',plan.row%2?'ore':'wood'];
  this.resources=layout.resources.map((p,i)=>{const g=a.group(this.root,p.x,p.h,p.z),r=this.types[i],color={clay:0xc78360,wood:0x956343,ore:0xa4a5ac,crystal:0x98dcf3,herb:0x86c674}[r];a.shadow(g,0,0,.42);for(let j=0;j<3;j++){if(r==='crystal'||r==='ore')a.gem(g,color,(j-1)*.21,.30+j*.05,0,.17,.29,.17);else a.ball(g,color,(j-1)*.22,.24,0,.23,.22,.22);}return g;});
  this.pickups=layout.events.map(p=>{const g=a.group(this.root,p.x,p.h,p.z);const cargo=a.group(g);a.cube(cargo,0xb98b56,0,.28,0,.42,.30,.34);a.cube(cargo,0xf2d1a1,0,.28,0,.10,.31,.35);const star=a.group(g);a.gem(star,0x85dbf2,0,.55,0,.31,.47,.31);a.hoop(star,0xffedaa,0,.24,0,.35).rotation.x=Math.PI/2;const wisp=a.group(g);a.ball(wisp,0xdcc9ff,0,.65,0,.28,.32,.28);a.ball(wisp,0xfff0c5,0,.94,0,.11,.14,.11);a.gem(wisp,0xa6c4ff,0,.26,0,.11,.22,.11);g.visible=false;return g;});
 }
 update(s:AdventureSave,pos:T.Vector3,time:number,now=Date.now()){
  this.seller?.pose(time+.7,near(this.layout.shop,pos,3.5));
  this.resources.forEach((g,i)=>g.visible=s.gathered[this.plan.theme+':'+i]===undefined||now-s.gathered[this.plan.theme+':'+i]>=90000);
  if(this.run&&time>=this.run.until){this.run=undefined;this.nextEvent=time+30;}
  if(!this.run&&time>=this.nextEvent){
   this.run=startEvent(time);this.nextEvent=time+60;
   const previous=this.routeIndex;
   this.routeIndex=previous<0?0:(previous+1+Math.floor(Math.random()*(this.layout.routes.length-1)))%this.layout.routes.length;
   this.layout.events=this.layout.routes[this.routeIndex];
   this.pickups.forEach((g,i)=>{const p=this.layout.events[i];g.position.set(p.x,p.h,p.z);});
  }
  this.pickups.forEach((g,i)=>{g.visible=!!this.run&&!this.run.done.includes(i)&&(this.run.kind!==2||i===this.run.done.length);g.children.forEach((c,j)=>c.visible=j===this.run?.kind);g.rotation.y=time*.75;});
 }
 action(pos:T.Vector3,time:number){if(near(this.layout.shop,pos,1.8))return {kind:'shop' as const,index:0};
  const i=this.layout.resources.findIndex((p,i)=>this.resources[i].visible&&near(p,pos));if(i>=0)return {kind:'gather' as const,index:i};
  const j=this.layout.events.findIndex((p,i)=>this.pickups[i].visible&&near(p,pos));if(j>=0&&this.run&&eventCollect(this.run,j,time))return {kind:'event' as const,index:j};
 }
 hud(pos:T.Vector3,time:number):AdventureHud{
  const i=this.layout.resources.findIndex((p,i)=>this.resources[i].visible&&near(p,pos)),j=this.layout.events.findIndex((p,i)=>this.pickups[i].visible&&near(p,pos)),shopNear=near(this.layout.shop,pos,1.8),run=this.run;
  return {shopNear,shopName:this.plan.name+' trader',action:shopNear?'Talk to trader':i>=0?'Gather '+this.types[i]:j>=0?'Recover event item':'',altitude:0,trader:this.layout.shop,marker:run?this.layout.events.find((_,i)=>!run.done.includes(i)):undefined,event:run?{title:EVENT_TYPES[run.kind].name,detail:EVENT_TYPES[run.kind].detail,remaining:Math.max(0,Math.ceil(run.until-time)),count:run.done.length}:undefined};
 }
}
export class MountModel{
 root:T.Group;wings:T.Object3D[]=[];legs:T.Object3D[]=[];tail:T.Object3D;
 constructor(a:WorldArt,parent:T.Object3D,readonly id:MountId){
  const g=this.root=a.group(parent,0,-.98,0),color=id==='dragon'?0x78ac77:id==='griffin'?0xb89962:0x9e6850,accent=id==='dragon'?0xe6c276:id==='griffin'?0xece0ba:0x7e9c83;
  const mount=a.studio?.cast('Mount_'+id,g);
  if(mount){
   const part=(key:string)=>mount.getObjectByName(mount.name+'_'+key);
   const tail=part('Tail');
   for(const side of ['L','R']){
    const wing=part('Wing'+side);
    if(wing)this.wings.push(wing);
    for(let i=0;i<3;i++){
     const leg=part('Leg'+side+i);
     if(leg)this.legs.push(leg);
    }
   }
   if(tail&&this.legs.length===(id==='beetle'?6:4)&&this.wings.length===(id==='beetle'?0:2)){
    this.tail=tail;g.visible=false;return;
   }
   mount.removeFromParent();this.wings=[];this.legs=[];
  }
  a.ball(g,color,0,.52,0,.59,.49,.95);a.ball(g,0x855437,0,.94,-.12,.44,.16,.52);a.cube(g,0xe9b971,0,1.04,-.12,.47,.11,.54);
  a.ball(g,color,0,.83,.85,.40,.45,.47);a.ball(g,accent,0,.67,1.14,.37,.26,.35);
  for(const side of [-1,1]){
   a.ball(g,0xfff5db,side*.26,.95,1.11,.14,.17,.1);a.ball(g,0x382b32,side*.28,.95,1.19,.065,.083,.06);
   a.gem(g,accent,side*.27,1.25,.80,.13,.30,.14);
   for(const z of id==='beetle'?[-.56,0,.56]:[-.50,.52]){const leg=a.group(g,side*.45,.37,z);a.ball(leg,color,0,-.16,0,.16,.33,.19);a.ball(leg,accent,0,-.40,.10,.21,.13,.25);this.legs.push(leg);}
   if(id!=='beetle'){const wing=a.group(g,side*.43,.73,-.13);a.ball(wing,accent,side*.62,.04,-.12,.77,.10,.56);a.ball(wing,color,side*1.0,.03,-.40,.52,.085,.37);for(let j=0;j<3;j++)a.branch(wing,color,[0,0,0],[side*(.55+j*.32),.035,-.39+j*.16],.052);this.wings.push(wing);}
   else{a.ball(g,accent,side*.28,.80,-.24,.35,.26,.67);a.branch(g,0x5e4540,[side*.16,1.05,1.04],[side*.43,1.48,1.18],.065);a.ball(g,accent,side*.43,1.48,1.18,.105);}
  }
  this.tail=a.group(g,0,.5,-.7);for(let i=0;i<4;i++)a.ball(this.tail,color,0,-i*.035,-i*.27,.24-i*.045,.22-i*.04,.28);
  if(id==='dragon')for(let i=0;i<4;i++)a.gem(g,accent,0,.93,-.67+i*.26,.11,.22,.13);
  if(id==='griffin'){
   a.ball(g,0xffefd1,0,.89,.92,.41,.39,.43);a.gem(g,0xe4ab51,0,.73,1.48,.21,.22,.29);
   for(const side of [-1,1]){a.ball(g,0x422e26,side*.28,.97,1.23,.077,.085,.07);a.gem(g,0xffefd1,side*.3,1.23,.90,.13,.28,.11);}
   this.wings.forEach((wing,i)=>{const side=i===0?-1:1;for(let j=0;j<6;j++)a.ball(wing,0xffe6bc,side*(.24+j*.20),-.10,-.33-j*.055,.13,.11,.47).rotation.y=side*.30;});
  }
  if(id==='beetle'){this.tail.visible=false;a.ball(g,0x5d7c60,0,.72,-.48,.64,.37,.68);a.cube(g,0xb6c2a0,0,.95,-.52,.035,.06,.61);}

  g.visible=false;
 }
 tick(time:number,speed:number,airborne:boolean){this.wings.forEach((g,i)=>{g.rotation.z=(i===0?-1:1)*(airborne?.28+Math.sin(time*7)*.55:.48);});this.legs.forEach((g,i)=>g.rotation.x=airborne?-.6:Math.sin(time*11+i*Math.PI*.5)*Math.min(.65,speed*.09));this.tail.rotation.y=Math.sin(time*3)*.24;}
}
