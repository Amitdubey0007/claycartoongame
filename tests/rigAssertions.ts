import assert from 'node:assert/strict';
import * as T from 'three';
import {poseCreature,resetCreature} from '../src/game/creatureRig.ts';
export function assertSkinnedMotion(body:T.Group,kind:string){
 const meshes:T.SkinnedMesh[]=[];body.traverse(o=>{if(o instanceof T.SkinnedMesh)meshes.push(o);});
 assert.ok(meshes.length>0,kind+' skin');const skeleton=meshes[0].skeleton;
 assert.ok(skeleton.bones.length>=20);assert.ok(meshes.every(m=>m.skeleton===skeleton));
 for(const name of ['Head','Pelvis','ElbowL','WristR','ThighL','ShinR','FootL'])assert.ok(skeleton.bones.some(b=>b.name===kind+name));
 body.updateMatrixWorld(true);
 const samples:{mesh:T.SkinnedMesh;i:number;rest:T.Vector3;leg:boolean}[]=[];
 for(const mesh of meshes){
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i);assert.ok(Math.abs(sum-1)<.00001);
   if(i%9!==0)continue;
   const leg=['Thigh','Shin','Foot'].some(n=>skeleton.bones[skinIndex.getX(i)].name.includes(n));
   const rest=mesh.getVertexPosition(i,new T.Vector3());assert.ok(rest.toArray().every(Number.isFinite));
   samples.push({mesh,i,rest,leg});
  }
 }
 for(let i=0;i<25;i++)poseCreature(body,.03,'run',2.4);
 body.updateMatrixWorld(true);
 assert.ok(samples.some(s=>s.leg&&s.mesh.getVertexPosition(s.i,new T.Vector3()).distanceTo(s.rest)>.012),kind+' weighted leg moves');
 assert.ok(samples.some(s=>!s.leg&&s.mesh.getVertexPosition(s.i,new T.Vector3()).distanceTo(s.rest)>.012),kind+' weighted upper body moves');
 for(const state of ['climb','swim','windup','strike','recover','hit','stun','transform','defeat'] as const){
   for(let i=0;i<8;i++)poseCreature(body,.03,state,1.8,.5,'sweep');
   body.updateMatrixWorld(true);assert.ok(samples.every(s=>s.mesh.getVertexPosition(s.i,new T.Vector3()).toArray().every(Number.isFinite)),kind+' '+state);
 }
 resetCreature(body);body.updateMatrixWorld(true);
 assert.ok(samples.every(s=>s.mesh.getVertexPosition(s.i,new T.Vector3()).distanceTo(s.rest)<.0001),kind+' reset bind');
}
