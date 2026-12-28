import assert from 'node:assert/strict';
import * as T from 'three';
import {build} from 'esbuild';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(dirname(fileURLToPath(import.meta.url)),'.ai-runtime-'));
try {
 const bundle=await build({entryPoints:['src/game/engine.ts'],bundle:true,platform:'node',format:'esm',packages:'external',write:false,logLevel:'silent'});
 const file=join(dir,'engine.mjs');await writeFile(file,bundle.outputFiles[0].text);
 const {ClaytopiaEngine}=await import(pathToFileURL(file).href);
 const makeEngine=()=>{
  const e=Object.create(ClaytopiaEngine.prototype);
  Object.assign(e,{stage:5,player:new T.Group(),time:0,velX:0,velZ:0,nav:new Map(),navBudget:2,impulses:new Map(),
    bossAwake:true,bossDefeated:false,bossStunned:false,bossHP:10,grounded:true,vy:0,chargeWarning:new T.Mesh(),bossTargetWarning:new T.Mesh(),
    battleState:{phase:'approach',elapsed:0,round:0,move:'fan',heading:0,targetX:0,targetZ:0,fired:0,hit:false},
    attackBonus:0,powerTime:0,challengeMode:'story',reducedMotion:true,compatibilityMode:true,
    heightAt:()=>0,emitHud:()=>{},sound:()=>{},toast:()=>{},hurt:()=>{e.hits++},hits:0,
    burst:()=>{e.bursts++},bursts:0,spawnOrb:()=>{e.shots++},shots:0});
  return e;
 };
 const data=Object.entries({forest:'fan',lava:'meteor',candy:'spiral',crystal:'cross',sky:'pounce',castle:'sweep',ice:'frost',desert:'rush',ocean:'volley',haunted:'ring',prehistoric:'slam',space:'beam'});
 for(const [theme,move] of data){
  const e=makeEngine(),g=new T.Group(),body=new T.Group(),ring=new T.Mesh(),boss={g,b:body,ring,stars:[],arms:[],base:0,x:0,z:0,max:10,name:theme+' guardian',kind:'spore',arena:{x:0,z:0,h:0,r:8,rz:8}};
  g.add(body,ring);e.player.position.set(0,0,4);
  const entry={theme,fight:boss,design:{walls:[]}};
  e.currentStage=()=>entry;e.activeBoss=()=>boss;
  for(let i=0;i<350&&e.battleState.phase!=='stunned';i++){
   e.time+=.04;e.bossBattle(.04,false);
   if(e.battleState.phase==='windup')assert.equal(e.battleState.move,move,theme+' signature wired into engine');
  }
  assert.equal(e.battleState.phase,'stunned',theme+' recovery reached');
  assert.ok(e.bossStunned,theme+' counterattack window');
  assert.equal(e.chargeWarning.visible,false);assert.equal(e.bossTargetWarning.visible,false);
  if(['fan','spiral','cross','volley','ring'].includes(move))assert.ok(e.shots>0,theme+' emitted actual projectile waves');
  if(['meteor','pounce','sweep','frost','slam','beam'].includes(move))assert.ok(e.bursts>0,theme+' actual hit/impact event');
 }
 const e=makeEngine();e.player.position.set(2.4,0,0);
 const guard={g:new T.Group(),b:new T.Group(),x:-2.4,z:0,h:0,hp:3,t:0,cool:0,role:'scout',alive:true};
 guard.g.position.set(guard.x,0,guard.z);
 // Real movement methods, with a simple test wall matching the campaign wall layout type.
 const entry={theme:'forest',design:{walls:[[0,0,0,1,4,3]]},enemies:[guard],hazards:[]};
 e.currentStage=()=>entry;
 let detour=0;
 for(let i=0;i<360;i++){
  e.time+=.045;e.navBudget=2;e.newWorldTick(.045,false);
  const p=guard.g.position;detour=Math.max(detour,Math.abs(p.z));
  assert.ok(!e.wallBlocked(p.x,p.z,p.y),'guard stays outside solid wall');
  if(Math.hypot(p.x-e.player.position.x,p.z-e.player.position.z)<1.5)break;
 }
 assert.ok(detour>2.15,'engine guard walked around wall');
 assert.ok(Math.hypot(guard.g.position.x-e.player.position.x,guard.g.position.z-e.player.position.z)<1.5,'guard reaches hero instead of getting stuck');
 console.log('Engine methods: obstacle-aware scout chase and 12 real boss state machines complete signature attack/recovery.');
} finally {await rm(dir,{recursive:true,force:true});}
