import * as T from 'three';
import {batchScenery} from '../src/game/sceneAssets.ts';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {AssetQueue} from '../src/game/assetQueue.ts';
import {watchGraphics,compatibilityUrl} from '../src/game/graphicsRecovery.ts';
import {loadProfile,saveProfile,refreshDay,defaultProfile} from '../src/game/progress.ts';
import {payReward,remainingBossHealth} from '../src/game/rewards.ts';
import {storageWarning} from '../src/game/storage.ts';
import {fetchModelBytes,prepareStudioAssets} from '../src/game/studioArt.ts';

{
  const url=new URL('https://example.test/pip.glb');
  for(const failure of [0,503,408,429]){
    let calls=0;
    const bytes=await fetchModelBytes(url,async()=>{
      if(++calls===2)return new Response('glTF');
      if(!failure)throw new TypeError('offline');
      return new Response(null,{status:failure});
    });
    assert.equal(new TextDecoder().decode(bytes),'glTF');
    assert.equal(calls,2);
  }
  for(const status of [404,503]){
    let calls=0;
    await assert.rejects(fetchModelBytes(url,async()=>{calls++;return new Response(null,{status});}),/Asset/);
    assert.equal(calls,status===404?1:2);
  }
  await assert.rejects(fetchModelBytes(url,(_,options)=>new Promise((_,reject)=>{
    options!.signal!.addEventListener('abort',()=>reject(new Error('timeout')));
  }),50),/timeout/);
}

const root=new T.Group(),group=new T.Group(),geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
root.position.set(14,0,-12);root.rotation.y=.7;root.add(group);
group.position.x=1;
for(let i=0;i<4;i++){const m=new T.Mesh(geo,mat);m.position.x=i;group.add(m);}
const moving=group.children[3];batchScenery(root,new Set([moving]));
const batch=root.children.find(item=>item instanceof T.InstancedMesh) as T.InstancedMesh;
assert.equal(batch.count,3);assert.equal(moving.parent,group);
const m=new T.Matrix4();batch.getMatrixAt(2,m);
assert.ok(new T.Vector3().setFromMatrixPosition(m).distanceTo(new T.Vector3(3,0,0))<.0001);

const values=new Map<string,string>(),key='claytopia.explorer.v2';
let denied=false;
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:(name:string)=>{if(denied)throw Error('Blocked');return values.get(name)??null;},
  setItem:(name:string,text:string)=>{if(denied)throw Error('Quota');values.set(name,text);}
}});
// Old saves have no receipt history or checkpoint. Invalid entries are isolated.
values.set(key,JSON.stringify({coins:19,xp:5,heroes:['mage','broken'],completedStages:[2,2,100,0,105],
  bestTimes:{1:19.5,2:'oops'},openWorld:{region:'ice',checkpoint:{x:500,z:-4}}}));
let p=loadProfile();
assert.equal(p.coins,19);assert.deepEqual(p.heroes,['pip','mage']);
assert.deepEqual(p.bestTimes,{1:19.5});assert.deepEqual(p.completedStages,[2,100]);
assert.equal(p.openWorld.checkpoint,undefined);
p.openWorld.checkpoint={x:-50,z:-32};
assert.ok(payReward(p,'coin',1,0));
assert.ok(!payReward(p,'coin',1,0));
assert.ok(payReward(p,'coin',2,0));
assert.ok(payReward(p,'guard',2,0,true));assert.ok(!payReward(p,'guard',2,0,true));
assert.equal(p.coins,21);assert.equal(p.xp,27);assert.equal(p.dailyKills,1);
assert.ok(payReward(p,'trial',2,0));assert.ok(!payReward(p,'trial',2,0));
assert.ok(payReward(p,'treasure',2,0));assert.ok(payReward(p,'bossRush',100,0));
assert.equal(p.coins,57);assert.equal(p.xp,102);
assert.ok(payReward(p,'guard',101,'1-0'));assert.ok(payReward(p,'guard',101,'2-0'));
assert.ok(payReward(p,'boss',102,'ice'));assert.ok(payReward(p,'vault',102,'ice'));
assert.ok(payReward(p,'vault',102,'sky'));
for(const bad of ['{bad json','null','[]','{}']){
  values.set(key,bad);
  p=loadProfile();
  assert.equal(p.coins,57);assert.deepEqual(p.openWorld.checkpoint,{x:-50,z:-32});
  assert.ok(!payReward(p,'coin',1,0));assert.ok(!payReward(p,'vault',102,'ice'));
  assert.equal(values.get(key),values.get(key+'.backup'));
}
p.dailyDate='2000-01-01';refreshDay(p);
assert.deepEqual(p.rewardClaims,[]);assert.equal(p.dailyKills,0);assert.ok(payReward(p,'coin',1,0));
denied=true;assert.equal(saveProfile(p),false);assert.ok(storageWarning());assert.equal(loadProfile().coins,0);
denied=false;assert.ok(saveProfile(p));assert.equal(storageWarning(),'');
assert.equal(loadProfile().coins,58);
values.clear();assert.equal(defaultProfile().coins,0);

for(let rank=0;rank<=3;rank++){
  assert.equal(remainingBossHealth(30,30,1,10,false,rank),27-rank);
  assert.equal(remainingBossHealth(30,30,1,12,true,rank),26-rank);
  assert.equal(remainingBossHealth(22,30,1,12,true,rank),21);
  assert.equal(remainingBossHealth(11,30,2,12,true,rank),10);
  assert.equal(remainingBossHealth(2,30,3,12,true,rank),0);
}
const target=new EventTarget() as HTMLCanvasElement;
let losses=0,restores=0,fallbacks=0;
const lose=()=>target.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
const restore=()=>target.dispatchEvent(new Event('webglcontextrestored'));
const dispose=watchGraphics(target,{lost:()=>losses++,restored:()=>restores++,fallback:()=>fallbacks++},8);
assert.equal(lose(),false);lose();restore();await wait(16);
assert.deepEqual([losses,restores,fallbacks],[1,1,0]);
lose();await wait(16);restore();assert.deepEqual([losses,restores,fallbacks],[2,1,1]);
lose();dispose();await wait(16);assert.equal(lose(),true);assert.equal(fallbacks,1);
const url=compatibilityUrl('https://test.invalid/play?preview=true#game')!;
assert.equal(url,'https://test.invalid/play?preview=true&compat=1#game');
assert.equal(compatibilityUrl(url),undefined);

const warned=console.warn,issues:string[]=[];
try{
  console.warn=(_,name)=>issues.push(name);
  const q=new AssetQueue<string>(async name=>{if(name==='bad')throw Error('missing');return name;},1);
  assert.equal(q.load('bad'),q.load('bad'));assert.equal(await q.load('bad'),undefined);
  assert.equal(await q.load('next'),'next');assert.deepEqual(issues,['bad']);
}finally{console.warn=warned;}
const names:string[]=[];
const a=await prepareStudioAssets(async n=>{names.push(n);return undefined;});
assert.equal(names.length,11);
await Promise.all([a.prepare!('sky'),a.prepare!('sky')]);assert.equal(names.length,14);
assert.equal(a.prepare!('sky'),undefined);
await a.prepare!('all');assert.equal(new Set(names).size,38);assert.equal(names.length,38);
console.log('Mirrored saves, legacy migration, denied storage, daily reward limits, upgrade damage, phase floors, graphics timeout and asset fallback passed.');
