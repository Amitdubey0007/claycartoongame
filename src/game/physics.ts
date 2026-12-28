import * as T from 'three';

export type Planar={x:number;z:number};
export type Impulse={vx:number;vz:number};
export type Passable=(x:number,z:number)=>boolean;
/** Swept body movement with independent-axis sliding. */
export function slideMove(x:number,z:number,dx:number,dz:number,pass:Passable):Planar{
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
 const sx=dx/steps,sz=dz/steps;
 for(let i=0;i<steps;i++){
  if(pass(x+sx,z+sz)){x+=sx;z+=sz;}
  else {if(sx&&pass(x+sx,z))x+=sx;if(sz&&pass(x,z+sz))z+=sz;}
 }
 return {x,z};
}
export function awayImpulse(x:number,z:number,fromX:number,fromZ:number,speed:number,facing=0):Impulse{
 const dx=x-fromX,dz=z-fromZ,len=Math.hypot(dx,dz);
 return len>.001?{vx:dx/len*speed,vz:dz/len*speed}:{vx:Math.sin(facing)*speed,vz:Math.cos(facing)*speed};
}
export function dampImpulse(v:Impulse,dt:number,friction=9){
 const k=Math.exp(-dt*friction);v.vx*=k;v.vz*=k;
 return Math.hypot(v.vx,v.vz)>.22;
}
/** Return the last clear point on a camera boom. Snap inward, allow smooth outward recovery. */
export function clipCamera(origin:T.Vector3,desired:T.Vector3,blocked:(x:number,y:number,z:number)=>boolean,out=new T.Vector3()){
 const n=Math.max(1,Math.ceil(origin.distanceTo(desired)/.10));
 let last=0,clear=false;
 for(let i=0;i<=n;i++){
  const t=i/n;out.lerpVectors(origin,desired,t);
  if(blocked(out.x,out.y,out.z)){if(clear)break;}
  else{clear=true;last=t;}
 }
 return out.lerpVectors(origin,desired,clear?last:Math.min(1,.18/Math.max(.18,origin.distanceTo(desired))));
}

type Fragment={mesh:T.Mesh;velocity:T.Vector3;spin:T.Vector3;size:number;life:number;rest:boolean};
/** Small rigid-looking fragments; gravity, rebound, friction and angular motion, bounded lifetime. */
export class DebrisField{
 readonly fragments:Fragment[]=[];
 private geometry=new T.DodecahedronGeometry(1,0);
 constructor(readonly limit=80){}
 spawn(scene:T.Object3D,at:T.Vector3,materials:T.Material[],direction:Impulse,count:number,random=Math.random){
  for(let i=0;i<count;i++){
   if(this.fragments.length>=this.limit)this.remove(0);
   const size=.075+random()*.13,mesh=new T.Mesh(this.geometry,materials[i%materials.length]);
   mesh.scale.set(size*(.7+random()*.65),size*(.65+random()*.55),size);
   mesh.position.copy(at).add(new T.Vector3((random()-.5)*.35,random()*.6,(random()-.5)*.35));
   mesh.rotation.set(random()*6,random()*6,random()*6);
   mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
   this.fragments.push({mesh,velocity:new T.Vector3(direction.vx*.40+(random()-.5)*4,2+random()*3.3,direction.vz*.40+(random()-.5)*4),spin:new T.Vector3((random()-.5)*12,(random()-.5)*12,(random()-.5)*12),size,life:2.4+random()*1.2,rest:false});
  }
 }
 update(dt:number,floorAt:(x:number,z:number,feet:number)=>number,blocked:(x:number,y:number,z:number)=>boolean){
  for(let i=this.fragments.length-1;i>=0;i--){
   const f=this.fragments[i],p=f.mesh.position,v=f.velocity;f.life-=dt;
   if(f.life<=0||p.y<-8){this.remove(i);continue;}
   if(f.life<.45)f.mesh.scale.multiplyScalar(Math.exp(-dt*5));
   if(f.rest)continue;
   v.y-=13.8*dt;
   const nx=p.x+v.x*dt,nz=p.z+v.z*dt;
   if(!blocked(nx,p.y,p.z))p.x=nx;else v.x*=-.38;
   if(!blocked(p.x,p.y,nz))p.z=nz;else v.z*=-.38;
   const floor=floorAt(p.x,p.z,p.y-f.size);
   p.y+=v.y*dt;
   if(v.y<0&&p.y<f.size+floor){p.y=f.size+floor;v.y*=-.35;v.x*=.63;v.z*=.63;f.spin.multiplyScalar(.57);if(Math.abs(v.y)<.65&&Math.hypot(v.x,v.z)<.6){f.rest=true;v.set(0,0,0);}}
   f.mesh.rotation.x+=f.spin.x*dt;f.mesh.rotation.y+=f.spin.y*dt;f.mesh.rotation.z+=f.spin.z*dt;
  }
 }
 private remove(i:number){this.fragments[i].mesh.removeFromParent();this.fragments.splice(i,1);}
 clear(){while(this.fragments.length)this.remove(this.fragments.length-1);}
 dispose(){this.clear();this.geometry.dispose();}
}
