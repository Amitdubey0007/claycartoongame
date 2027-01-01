import * as T from 'three';
import {clipCamera} from './physics.ts';

type Blocked=(x:number,y:number,z:number)=>boolean;
export const MIN_BOOM=4.3;
// Keep the player's yaw separate from the temporary camera offset. Try lifting
// first, then alternate shoulders. Remember the last good route in tight spaces.
const routes=[[0,.72],[.95,.47],[-.95,.47],[1.25,.76],[-1.25,.76],[0,1.18],[2.1,.62],[-2.1,.62],[Math.PI,.6]];
export class FollowCamera {
 private route=-1;
 private hold=0;
 private candidate=new T.Vector3();
 private safe=new T.Vector3();
 private fallback=new T.Vector3();

 resolve(anchor:T.Vector3,wanted:T.Vector3,blocked:Blocked,dt:number,cut:boolean,out:T.Vector3,minimum=MIN_BOOM){
  if(cut){this.route=-1;this.hold=0;}
  this.hold=Math.max(0,this.hold-dt);
  const length=Math.max(minimum,wanted.distanceTo(anchor));
  const dx=wanted.x-anchor.x,dz=wanted.z-anchor.z;
  const yaw=Math.atan2(dx,dz);
  const pitch=Math.atan2(wanted.y-anchor.y,Math.hypot(dx,dz));
  this.candidate.copy(wanted);
  if(this.candidate.distanceToSquared(anchor)<.0001)this.candidate.z+=1;
  this.candidate.sub(anchor).setLength(length).add(anchor);
  clipCamera(anchor,this.candidate,blocked,out);
  const clear=out.distanceTo(anchor)>=minimum;
  if(clear&&(!this.hold||this.route<0)){this.route=-1;return;}
  this.fallback.copy(this.candidate);
  let endpoint=!blocked(this.candidate.x,this.candidate.y,this.candidate.z);
  const previous=this.route;
  for(let j=previous>=0?-1:0;j<routes.length;j++){
   if(j===previous)continue;
   const i=j<0?previous:j;
   const [turn,rise]=routes[i];
   const angle=yaw+turn,elevation=Math.min(1.32,Math.max(pitch,rise));
   const horizontal=length*Math.cos(elevation);
   this.candidate.set(Math.sin(angle)*horizontal,Math.sin(elevation)*length,Math.cos(angle)*horizontal).add(anchor);
   clipCamera(anchor,this.candidate,blocked,this.safe);
   if(this.safe.distanceTo(anchor)>=minimum){
    this.route=i;
    if(!clear)this.hold=.21;
    out.copy(this.safe);
    return;
   }
   if(clear)break;
   if(!endpoint&&!blocked(this.candidate.x,this.candidate.y,this.candidate.z)){
    endpoint=true;this.fallback.copy(this.candidate);
   }
  }
  // With no clear boom, keep a usable distance and reveal the subject through
  // foreground clay. Never place the lens at the first contact beside the head.
  if(!clear)out.copy(this.fallback);
  this.route=-1;
 }

 settle(anchor:T.Vector3,eye:T.Vector3,goal:T.Vector3,blocked:Blocked,minimum=MIN_BOOM){
  // The chord between two valid orbits can cross the player on a quick turn.
  clipCamera(anchor,eye,blocked,this.safe);
  if(this.safe.distanceTo(anchor)>=minimum)eye.copy(this.safe);
  else if(eye.distanceTo(anchor)<minimum||blocked(eye.x,eye.y,eye.z))eye.copy(goal);
 }
}

// Enclose both subjects in the limiting axis of the view frustum, with room
// for feet and head. Lift near an inline opponent so neither hides the other.
export function combatFrame(hero:T.Vector3,foe:T.Vector3,boss:boolean,fov:number,aspect:number,eye:T.Vector3,aim:T.Vector3){
 const dx=foe.x-hero.x,dz=foe.z-hero.z;
 const span=Math.hypot(dx,dz);
 const yaw=Math.atan2(eye.x-hero.x,eye.z-hero.z);
 const along=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw));
 const pitch=Math.max(Math.atan2(eye.y-hero.y,Math.hypot(eye.x-hero.x,eye.z-hero.z)),.46+.42*along/Math.max(.1,span));
 const half=Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1,aspect));
 const radius=Math.hypot(span*.5,boss?2.3:1.45)+.35;
 const distance=Math.max(eye.distanceTo(hero),radius/Math.sin(half));
 aim.lerpVectors(hero,foe,.5);
 eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(aim);
}
