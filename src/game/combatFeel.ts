type Point={x:number;z:number};
export function swingAngle(kind:number){
  return kind===2?Math.PI:kind===1?Math.PI*.58:Math.PI*.42;
}
// Only the skill is radial. A tiny overlap is valid even at the pivot.
export function inSwing(origin:Point,yaw:number,point:Point,kind:number){
  const dx=point.x-origin.x,dz=point.z-origin.z,d=Math.hypot(dx,dz);
  return kind===2||d<.22||dx*Math.sin(yaw)+dz*Math.cos(yaw)>=d*Math.cos(swingAngle(kind));
}
export function guardResult(now:number,pressed:number,held:boolean,cooldown:number,windowSeconds=.18){
  if(!held||cooldown>0)return 'hurt';
  const age=now-pressed;
  return age>=0&&age<=windowSeconds?'parry':'block';
}
export function hitPause(kind:number,finisher:boolean,reduced:boolean){
  return reduced?0:finisher?.078:kind===0?.032:.056;
}
