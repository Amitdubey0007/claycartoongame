import * as T from 'three';
import {cavePoint,type Point,type ExpeditionPlan} from './exploration.ts';

export const PLAYER_RADIUS=.26, PLAYER_HEIGHT=1.28;
const CELL=3, EPS=.045;
type Solid={mesh:T.Mesh;minX:number;maxX:number;minZ:number;maxZ:number;bottom:number;top:number};
// Only probe the few candidates in the current grid cell. A wall's capsule
// margin is never a place to stand. Cast from above to avoid hitting undersides.
const probe=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
const hits:T.Intersection[]=[];
function meshTop(mesh:T.Mesh,x:number,z:number,start:number){
 probe.ray.origin.set(x,start,z);
 mesh.raycast(probe,hits);
 let height=-Infinity;
 for(const hit of hits)height=Math.max(height,hit.point.y);
 hits.length=0;
 return height;
}
export function movingSupport(root:T.Object3D,x:number,z:number,feet:number,exclude?:T.Object3D){
 root.updateWorldMatrix(true,true);
 let top=-Infinity;
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||o.parent===exclude||o.material.transparent)return;
  const h=meshTop(o,x,z,feet+4);
  if(h<=feet+EPS)top=Math.max(top,h);
 });
 return top;
}
export function markSolid(object:T.Object3D){object.userData.solidScenery=true;return object;}
function overlaps(s:Solid,x:number,z:number,r=PLAYER_RADIUS){
 const dx=Math.max(s.minX-x,0,x-s.maxX),dz=Math.max(s.minZ-z,0,z-s.maxZ);
 return dx*dx+dz*dz<r*r;
}
function blocks(s:Solid,x:number,z:number,y:number,r=PLAYER_RADIUS){
 return y<s.top-EPS&&y+PLAYER_HEIGHT>s.bottom+EPS&&overlaps(s,x,z,r);
}
export function missionClearance(p:ExpeditionPlan):Point[]{
 // Reserve the room and approach before batching, including the taller
 // scenery that can otherwise be seen through the open cutaway roof.
 const clear:Point[]=[];
 // Leave the player's entire talk radius clear of competing trader,
 // gathering and discovery prompts, even on the way back from the cave.
 for(let i=0;i<12;i++)clear.push(cavePoint(p.npc,i*Math.PI/6,0,1.5));
 for(let u=-5;u<=5;u+=1)for(let v=-4;v<=5;v++)clear.push(cavePoint(p.cave,p.angle,u,v));
 return [...clear,p.npc,p.gate,p.cave,p.chest,...p.targets,...p.props,...p.floors.map(({x,z,h})=>({x,z,h})),
 {x:p.cave.x-Math.sin(p.angle)*3.5,z:p.cave.z-Math.cos(p.angle)*3.5,h:p.cave.h}];
}
/** Static collision is captured before mesh instancing. Small cosmetic details remain passable. */
export class SceneryColliders {
 private cells=new Map<string,Solid[]>();
 count=0;
 private key(x:number,z:number){return Math.floor(x/CELL)+':'+Math.floor(z/CELL);}
 private near(x:number,z:number){return this.cells.get(this.key(x,z))??[];}
 private add(s:Solid){
  this.count++;
  for(let x=Math.floor((s.minX-PLAYER_RADIUS)/CELL);x<=Math.floor((s.maxX+PLAYER_RADIUS)/CELL);x++)
   for(let z=Math.floor((s.minZ-PLAYER_RADIUS)/CELL);z<=Math.floor((s.maxZ+PLAYER_RADIUS)/CELL);z++){
    const key=x+':'+z,cell=this.cells.get(key);if(cell)cell.push(s);else this.cells.set(key,[s]);
   }
 }
 addScene(root:T.Object3D,protectedPoints:Point[]=[]){
  root.updateWorldMatrix(true,true);
  const groups:T.Object3D[]=[];
  root.traverse(o=>{
   if(!o.userData.solidScenery)return;
   for(let p=o.parent;p&&p!==root.parent;p=p.parent)if(p.userData.solidScenery)return;
   groups.push(o);
  });
  const box=new T.Box3();
  for(const g of groups){
   const shapes:Solid[]=[];
   g.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||!o.visible)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    if(materials.every(m=>m.transparent))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    if(!o.geometry.boundingBox)return;
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const w=box.max.x-box.min.x,d=box.max.z-box.min.z,h=box.max.y-box.min.y;
    if(h<.25||Math.min(w,d)<.13||w*d<.018)return;
    shapes.push({mesh:o,minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z,bottom:box.min.y,top:box.max.y});
   });
   // Omit conflicting decoration rather than leave an invisible/no-clip wall or hide a required pickup.
   if(protectedPoints.some(p=>shapes.some(s=>blocks(s,p.x,p.z,p.h,.52)))){
    g.removeFromParent();continue;
   }
   for(const s of shapes)this.add(s);
  }
 }
 blocked(x:number,z:number,y:number,from?:T.Vector3){
  return this.near(x,z).some(s=>{
   if(!blocks(s,x,z,y))return false;
   // After stepping off an edge the wider body can still overlap this wall.
   // Allow escape from that same collider, never entry into a new one.
   if(!from||!blocks(s,from.x,from.z,y))return true;
   const cx=(s.minX+s.maxX)/2,cz=(s.minZ+s.maxZ)/2;
   return (x-from.x)*(from.x-cx)+(z-from.z)*(from.z-cz)<0;
  });
 }
 /** Finite 3D point/sphere test for the camera and fragments, not a full player capsule. */
 pointBlocked(x:number,y:number,z:number,r=.20){
  return this.near(x,z).some(s=>y+r>s.bottom&&y-r<s.top&&overlaps(s,x,z,r));
 }
 /** Highest surface already below the feet; never snap onto a roof from the ground. */
 support(x:number,z:number,feet:number){
  let top=-Infinity;
  for(const s of this.near(x,z)){
   if(x<s.minX||x>s.maxX||z<s.minZ||z>s.maxZ||s.bottom>feet+EPS||s.top<=top)continue;
   // Static meshes retain their captured world matrices after instancing.
   const h=meshTop(s.mesh,x,z,s.top+1);
   if(h<=feet+EPS)top=Math.max(top,h);
  }
  return top;
 }
 /** Stop upward movement when the capsule's head would cross the underside. */
 ceiling(x:number,z:number,feet:number,next:number){
  let result=next;
  for(const s of this.near(x,z))if(overlaps(s,x,z)&&feet+PLAYER_HEIGHT<=s.bottom+EPS&&next+PLAYER_HEIGHT>s.bottom)
   result=Math.min(result,s.bottom-PLAYER_HEIGHT-EPS);
  return Math.max(feet,result);
 }
}
/** Substeps prevent sprinting/dodging through slender obstacles between frames. */
export function sweptBlocked(x:number,z:number,nx:number,nz:number,feet:number,blocked:(x:number,z:number,y:number)=>boolean){
 const n=Math.max(1,Math.ceil(Math.hypot(nx-x,nz-z)/.12));
 for(let i=1;i<=n;i++)if(blocked(x+(nx-x)*i/n,z+(nz-z)*i/n,feet))return true;
 return false;
}
