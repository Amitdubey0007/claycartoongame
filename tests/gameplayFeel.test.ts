import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setImmediate} from 'node:timers/promises';
import * as T from 'three';
import {guardResult,hitPause,inSwing} from '../src/game/combatFeel.ts';
import {ImpactArt,poseSwing,swingRibbon} from '../src/game/impactArt.ts';
import {CinemaRenderer} from '../src/game/cinematic.ts';
import {FrameBudget,MobilePacer} from '../src/game/performance.ts';
import {cues,GameAudio} from '../src/game/gameAudio.ts';

const pivot={x:0,z:0},side={x:1,z:0},back={x:0,z:-1};
assert.ok(inSwing(pivot,Math.PI/2,side,0));
assert.ok(!inSwing(pivot,0,side,0)&&inSwing(pivot,0,side,1));
assert.ok(!inSwing(pivot,0,back,1)&&inSwing(pivot,0,back,2));
assert.equal(guardResult(1.17,1,true,0),'parry');
assert.equal(guardResult(1.2,1,true,0),'block');
assert.equal(guardResult(1.1,1,false,0),'hurt');
assert.equal(guardResult(1.1,1,true,.08),'hurt');
assert.equal(hitPause(2,true,true),0);
assert.ok(hitPause(1,false,false)>hitPause(0,false,false));
const mesh=swingRibbon();
for(const kind of [0,1,2]){
  for(const reversed of [true,false]){
    poseSwing(mesh,.45,2.5,kind,reversed,false);
    assert.ok(mesh.visible&&mesh.material.opacity>0);
    const attr=mesh.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),z=attr.getZ(i);
      assert.ok([x,attr.getY(i),z].every(Number.isFinite));
      assert.ok(Math.hypot(x,z)<=2.5);
      if(kind===0)assert.ok(z>0);
    }
    poseSwing(mesh,.93,2.5,kind,reversed,false);
    assert.equal(mesh.visible,false);
  }
}
const scene=new T.Scene(),fx=new ImpactArt(scene),at=new T.Vector3();
for(let i=0;i<80;i++)fx.emit(at,'clay',false,false);
fx.update(.01);
assert.equal(fx.count,96);assert.equal(scene.children.length,1);
fx.update(.5);assert.equal(fx.count,0);
fx.emit(at,'dust',true,true);fx.update(.01);assert.equal(fx.count,0);
fx.emit(at,'magic',true,true);fx.update(.01);assert.equal(fx.count,3);
fx.clear();assert.equal(fx.count,0);fx.dispose();assert.equal(scene.children.length,0);

for(const hz of [24,30,60,90,120,144]){
  const pacer=new MobilePacer();
  let count=0;
  for(let i=0;i<10*hz;i++)if(pacer.accept(i*1000/hz))count++;
  assert.ok(Math.abs(count-10*Math.min(60,hz))<=1, String(hz));
  assert.ok(pacer.accept(90000));
}
const b=new FrameBudget(true);
b.configure('high',true);
function frames(n:number,hz:number){
  let changes=0;for(let i=0;i<n;i++)if(b.sample(1/hz))changes++;
  return changes;
}
const size=b.resolution(2400,1080,3);
assert.ok(size*size*2400*1080<=1150001);
assert.equal(frames(40,24),0);assert.equal(frames(6,1),0);
assert.equal(frames(40,24),1);assert.ok(b.reduced&&b.tier==='high');
assert.ok(b.resolution(2400,1080,3)<size);
assert.equal(frames(280,24),2);assert.equal(b.tier,'low');
assert.equal(frames(120,60),0);
assert.equal(frames(1800,60),3);assert.equal(b.tier,'high');assert.ok(!b.reduced);
b.configure('medium',false);assert.equal(frames(450,20),0);
assert.equal(b.tier,'medium');assert.ok(!b.reduced);
b.configure('low',true);frames(400,60);assert.equal(b.tier,'low');

const display={getPixelRatio:()=>1.1,getSize:(target:T.Vector2)=>target.set(1024,576),extensions:{has:()=>true}};
const pipeline=new CinemaRenderer(display as unknown as T.WebGLRenderer,new T.Scene(),new T.PerspectiveCamera(41,16/9,.1,180));
for(const tier of ['medium','high','medium','high','low'] as const){
  pipeline.configure(tier,1024,576);
  assert.equal(pipeline['composer'].passes.length,tier==='high'?5:4);
  assert.equal(!!pipeline['grade'].uniforms.tDepth.value,tier==='high');
}
pipeline.dispose();

const wav=await readFile('public/audio/clay-foley.wav');
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.readUInt32LE(24),24000);assert.equal(wav.readUInt16LE(22),1);
assert.equal(wav.length,44+4*9600*2);
for(let i=0;i<4;i++){
  const samples=new Int16Array(wav.buffer,wav.byteOffset+44+i*19200,9600);
  assert.ok(samples.some(s=>Math.abs(s)>12000));
  assert.ok(samples.slice(8400).every(s=>!s),'silent spacing between cues');
}
const starts:number[]=[],voices=new Set<object>();
let fetches=0,closed=false,resumes=0;
const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({connect(){},disconnect(){voices.delete(this);},stop(){},start(){voices.add(this);}});
const ctx={
  destination:{},state:'suspended',currentTime:0,resume(){this.state='running';resumes++;return Promise.resolve();},
  close(){closed=true;return Promise.resolve();},createGain:()=>({...node(),gain:param()}),
  createOscillator:()=>({...node(),frequency:param()}),
  createBufferSource:()=>({...node(),playbackRate:param(),start(_t:number,start:number,d:number){
    assert.equal(d,.35);starts.push(start);voices.add(this);
  }}),
  decodeAudioData:async()=>({duration:1.6})
};
Object.assign(globalThis,{window:{location:{href:'https://test.invalid/'},AudioContext:class{constructor(){return ctx;}}},
  fetch:async(url:URL)=>{assert.equal(url.pathname,'/audio/clay-foley.wav');fetches++;return {ok:true,arrayBuffer:async()=>wav.buffer};}});
const audio=new GameAudio();
audio.unlock();audio.unlock();await setImmediate();
assert.equal(resumes,1);assert.equal(fetches,1);
for(const key of Object.keys(cues) as (keyof typeof cues)[]){
  ctx.currentTime+=.11;
  audio.play(key);audio.play(key);
  assert.ok(voices.size<=12);
}
assert.equal(starts.length,Object.keys(cues).length);
assert.equal(new Set(starts).size,4);
audio.setMix(true,.8);assert.equal(voices.size,0);
audio.play('hit');assert.equal(voices.size,0);
audio.setMix(false,.5);audio.play('hit');assert.ok(voices.size>0);
audio.dispose();assert.equal(voices.size,0);assert.ok(closed);
console.log('Swing arcs, guard timing, motion limits, 96-chip cap, adaptive resolution, sound sprite and voice lifecycle passed.');
