import assert from 'node:assert/strict';
import * as T from 'three';
import { sculptGeometry,clayTube } from '../src/game/sculpt.ts';
const sculpt=sculptGeometry([[0,0,0,.5,.7,.45],[.35,.28,0,.35,.36,.40]],40,.12);
const p=sculpt.getAttribute('position'), n=sculpt.getAttribute('normal'), idx=sculpt.getIndex()!;
assert.ok(p.count>1000);
assert.equal(p.count,n.count);
assert.ok(sculpt.boundingBox!.max.x>.62);
let oriented=0, count=0;
const edges=new Map<string,number>();
for(let i=0;i<idx.count;i+=3){
 const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
 const [a,b,c]=ids.map(v=>new T.Vector3().fromBufferAttribute(p,v));
 const normal=new T.Vector3().fromBufferAttribute(n,ids[0]);
 const cross=b.sub(a).cross(c.sub(a));
 if(cross.lengthSq()>1e-15){count++;if(cross.dot(normal)>0)oriented++;}
 for(let j=0;j<3;j++){const key=[ids[j],ids[(j+1)%3]].sort((x,y)=>x-y).join(':');edges.set(key,(edges.get(key)||0)+1);}
}
assert.ok(oriented/count>.95,'surface normals face outwards');
assert.ok([...edges.values()].every(v=>v===2),'closed fused volume');
for(const g of [sculpt,clayTube([[0,0,0],[0,.5,.25],[.4,.9,.4]],[.22,.16,.03])]){
 for(const key of ['position','normal','uv'])assert.ok(Array.from(g.attributes[key].array).every(Number.isFinite));
 assert.ok(Array.from(g.index!.array).every(i=>i>=0&&i<g.attributes.position.count));
 g.dispose();
}
console.log('Sculpt mesh, normals, closed topology and tapered tube pass.');
