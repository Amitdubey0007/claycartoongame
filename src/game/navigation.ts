export type NavPoint={x:number;z:number};
export type Walkable=(from:NavPoint,to:NavPoint)=>boolean;
const dist=(a:NavPoint,b:NavPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export function clearWalk(a:NavPoint,b:NavPoint,walk:Walkable,step=.14){
 const n=Math.max(1,Math.ceil(dist(a,b)/step));let prev=a;
 for(let i=1;i<=n;i++){const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n};if(!walk(prev,p))return false;prev=p;}
 return true;
}
type Node={i:number;j:number;p:NavPoint;g:number;f:number;parent?:Node};
/** Bounded local A* with no diagonal corner cuts. Returns best reachable progress if the goal is blocked. */
export function findRoute(start:NavPoint,goal:NavPoint,walk:Walkable,options:{cell?:number;radius?:number;budget?:number}={}):NavPoint[]{
 if(clearWalk(start,goal,walk))return [goal];
 const cell=options.cell??.58,limit=Math.ceil((options.radius??11)/cell),budget=options.budget??480;
 const key=(i:number,j:number)=>i+','+j;
 const first:Node={i:0,j:0,p:start,g:0,f:dist(start,goal)},open=[first],nodes=new Map([[key(0,0),first]]),closed=new Set<string>();
 let best=first,bestDist=dist(start,goal),visits=0;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 while(open.length&&visits++<budget){
  let idx=0;for(let k=1;k<open.length;k++)if(open[k].f<open[idx].f)idx=k;
  const cur=open.splice(idx,1)[0],id=key(cur.i,cur.j);if(closed.has(id))continue;closed.add(id);
  const h=dist(cur.p,goal);if(h<bestDist){best=cur;bestDist=h;}
  if(h<cell*.8||(h<3.2||visits%12===0)&&clearWalk(cur.p,goal,walk)){
   best=cur;if(clearWalk(cur.p,goal,walk))best={...cur,p:goal,parent:cur};break;
  }
  for(const [di,dj] of dirs){
   const i=cur.i+di,j=cur.j+dj,k=key(i,j);
   if(Math.abs(i)>limit||Math.abs(j)>limit||closed.has(k))continue;
   const p={x:start.x+i*cell,z:start.z+j*cell};
   if(!clearWalk(cur.p,p,walk))continue;
   if(di&&dj&&(!clearWalk(cur.p,{x:p.x,z:cur.p.z},walk)||!clearWalk(cur.p,{x:cur.p.x,z:p.z},walk)))continue;
   const g=cur.g+cell*Math.hypot(di,dj),existing=nodes.get(k);if(existing&&existing.g<=g)continue;
   const node={i,j,p,g,f:g+dist(p,goal),parent:cur};nodes.set(k,node);open.push(node);
  }
 }
 const path:NavPoint[]=[];for(let n:Node|undefined=best;n?.parent;n=n.parent)path.push(n.p);path.reverse();
 // Smooth only when the shortcut itself is collision/edge-safe.
 const result:NavPoint[]=[];let from=start;
 for(let i=0;i<path.length;){let end=i;for(let j=i+1;j<path.length;j++){if(clearWalk(from,path[j],walk))end=j;else break;}result.push(path[end]);from=path[end];i=end+1;}
 return result;
}
export type NavMemory={route:NavPoint[];goal:NavPoint;replanAt:number;alertUntil:number;lastKnown?:NavPoint};
export function navMemory():NavMemory{return {route:[],goal:{x:Infinity,z:Infinity},replanAt:0,alertUntil:0};}
/** Cached local planning; direct movement remains fast, dynamic obstacles are checked each step. */
export function nextWaypoint(memory:NavMemory,from:NavPoint,goal:NavPoint,now:number,walk:Walkable,canPlan=true){
 if(clearWalk(from,goal,walk)){memory.route=[];memory.goal={...goal};return goal;}
 while(memory.route.length&&dist(from,memory.route[0])<.22)memory.route.shift();
 const invalid=memory.route.length>0&&!clearWalk(from,memory.route[0],walk);
 if(invalid)memory.route=[];
 if(now>=memory.replanAt&&canPlan&&(!memory.route.length||invalid||dist(memory.goal,goal)>.85)){
  memory.goal={...goal};memory.route=findRoute(from,goal,walk);memory.replanAt=now+.48;
 }
 return memory.route[0];
}
