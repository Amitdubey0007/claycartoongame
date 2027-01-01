import {checkVillage} from "./village-runtime.mjs";
// Run the real game loop and GLB parser with a no-op display. No GPU or DOM is
// required here. Browser visuals and phone performance need separate testing.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const dir=await mkdtemp(resolve('tests/.stability-'));
const storage=new Map();
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)
},configurable:true});
let nextFrame;
globalThis.window=Object.assign(new EventTarget(),{
  innerWidth:1280,innerHeight:720,devicePixelRatio:1,location:new URL('https://test.invalid/'),
  requestAnimationFrame:fn=>{nextFrame=fn;return 1;},cancelAnimationFrame(){},
  setTimeout:()=>1,clearTimeout(){},matchMedia:()=>({matches:false})
});
const gradient=()=>({addColorStop(){}});
const context=new Proxy({
  createRadialGradient:gradient,createLinearGradient:gradient,
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(obj,key)=>obj[key]??(()=>{})});
const canvas=()=>Object.assign(new EventTarget(),{style:{},getContext:()=>context});
globalThis.document=Object.assign(new EventTarget(),{createElement:canvas,hidden:false});
globalThis.TestRenderer=class {
  domElement=canvas();shadowMap={};extensions={has:()=>false};
  capabilities={getMaxAnisotropy:()=>1};
  frames=0;
  setPixelRatio(){}setSize(){}render(){this.frames++;}resetState(){}dispose(){}
};
const key=(key,repeat=false)=>window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key,repeat}));
try{
  const source=await readFile('src/game/engine.ts','utf8');
  const result=await build({stdin:{contents:source.replace('new T.WebGLRenderer(','new globalThis.TestRenderer(')+
    "\nexport {prepareStudioAssets} from './studioArt';export {overworldHeight} from './overworld';",
    resolveDir:resolve('src/game'),loader:'ts'},bundle:true,platform:'node',format:'esm',packages:'external',write:false,logLevel:'silent'});
  const file=join(dir,'engine.mjs');
  await writeFile(file,result.outputFiles[0].text);
  const {ClaytopiaEngine,prepareStudioAssets,overworldHeight}=await import(pathToFileURL(file).href);
  const loader=new GLTFLoader(),requests=[];
  let active=0,peak=0,loading=false,hud;
  const assets=await prepareStudioAssets(async name=>{
    requests.push(name);peak=Math.max(peak,++active);
    try{
      const data=await readFile('public/models/'+name+'.glb');
      return await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
    }finally{active--;}
  });
  assert.equal(requests.length,12);
  assert.ok(assets.hero&&assets.forestDetail);
  const container={appendChild(){},removeChild(){}},errors=[];
  const callbacks={onHudChange:s=>hud=s,onLoading:v=>loading=v,onStoreChange(){},onError:e=>errors.push(e)};
  storage.set('claytopia.wardrobe',JSON.stringify({weapon:'thornaxe',hero:'titan',graphics:'bogus'}));
  storage.set('claytopia.explorer.v2',JSON.stringify({completedStages:[4],openWorld:{bosses:['sky']}}));
  const game=new ClaytopiaEngine(container,callbacks,assets);
  assert.equal(game.wardrobe.weapon,'sword');assert.equal(game.wardrobe.hero,'pip');assert.equal(game.wardrobe.graphics,'medium');
  assert.deepEqual(new Set(game.profile.guide.seals),new Set(['ice','sky']),'old boss progress migrated');
  assert.equal(game.profile.coins,0,'migration does not auto-pay');
  assert.equal(game.suits.size,5);
  assert.equal(game.petCast.size,4);
  const initial={...game.wardrobe};
  for(const [id,suit] of game.suits){

    game.wardrobe.hero=id;
    await game.selectRig(id);
    game.applyWardrobe();
    assert.equal(game.studioHero.root.getObjectByName('Spine'),suit.parent);
    assert.ok(game.studioHero.root.getObjectByName(id[0].toUpperCase()+id.slice(1)+'Rig'));
    assert.equal(game.body.children.filter(o=>[...game.heroRigs.values()].some(r=>o===r.root)).length,1);
    const active=game.studioHero;
    const lip=active.root.getObjectByName('Lip'),brow=active.root.getObjectByName('BrowR');
    active.face({open:1,wide:.7},-1);
    assert.ok(lip.scale.y>3&&brow.rotation.z>0);
    active.face();assert.equal(lip.scale.y,1);
    assert.equal(suit.parent.name,'Spine');
    assert.equal(game.heroVariants[id].parent.name,'Head');
    assert.ok(game.heroVariants[id].visible&&suit.visible);
    assert.ok(game.basicHat.every(obj=>!obj.visible));
    assert.equal([...game.suits.values()].filter(obj=>obj.visible).length,1);
  }
  for(const [id,model] of game.petCast){
    game.wardrobe.pet=id;
    game.applyWardrobe();
    assert.ok(model.visible&&game.petModel.visible);
    assert.equal([...game.petCast.values()].filter(obj=>obj.visible).length,1);
  }
  Object.assign(game.wardrobe,initial);game.applyWardrobe();
  assert.ok(!game.petModel.visible);
  assert.ok(game.snail.getObjectByName('Snail'));
  assert.ok(game.bees.every(b=>b.getObjectByName('Bee')));
  game.muted=true;
  const tick=()=>nextFrame(game.prev+16);
  tick();
  const idleFrames=game.renderer.frames;
  assert.ok(idleFrames>=1);
  for(let i=0;i<10;i++)tick();
  assert.equal(game.renderer.frames,idleFrames,'paused menu reuses its static frame');
  window.dispatchEvent(new Event('resize'));tick();
  assert.equal(game.renderer.frames,idleFrames+1,'a resized viewport redraws the menu');
  let backgroundChecked=false;
  const enter=async n=>{
    game.selectStageFromDropdown(n);
    if(loading){
      if(!backgroundChecked){
        window.dispatchEvent(new Event('blur'));
        game.startChallenge('survival');
        assert.equal(game.challengeMode,'free');
      }
      key('f');game.setTouchKey(' ',true,true);game.setJoystickVector(1,1);
      assert.ok(!game.jumpQueued&&!game.attackQueued&&!game.mobileX);
    }
    while(loading)await new Promise(r=>setTimeout(r,2));
    if(!backgroundChecked&&n>1&&game.paused){
      assert.equal(game.menuMode,'pause');game.pause();backgroundChecked=true;
    }
    assert.equal(game.stage,n,'stage '+n+': '+errors.join(' '));
    tick();tick();
    assert.ok(game.currentStage().world.visible&&game.playing());
    game.emitHud(true);
    assert.ok(hud.trail&&Number.isFinite(hud.trail.distance)&&Number.isFinite(hud.trail.angle),'tracked goal at '+n);
    const stage=game.currentStage();
    if(n<=100){
      const site=stage.expedition,{gate,angle,npc}=site.plan;
      const x=gate.x-Math.sin(angle),z=gate.z-Math.cos(angle);
      assert.ok(!game.wallBlocked(x,z,gate.h)&&Math.abs(game.heightAt(x,z)-gate.h)<.1,'stage '+n+' unreachable gate');
      assert.ok(Math.abs(game.heightAt(npc.x,npc.z)-npc.h)<.1,'stage '+n+' guide off ground');
      for(const c of stage.coins)assert.ok(!site.blocked(c.g.position.x,c.g.position.z,c.y-1),'stage '+n+' coin in sealed cave');
    }
    const target=stage.design?.objective;
    if(target==='switches'||target==='relics')assert.ok(hud.trail.options.some(o=>o.id==='marker'));
    if(target==='guards')assert.equal(hud.trail.label,'Guard');
    if(target==='boss'||n===2)assert.equal(hud.trail.label,'Guardian');
    if(target==='race')assert.equal(hud.trail.label,'Exit gate');
    for(const c of stage.coins){
      const {x,z}=c.g.position;
      assert.ok(!game.scenery()?.blocked(x,z,c.y-1),'solid scenery obstructs coin in stage '+n);
    }
    assert.ok([...game.player.position.toArray(),...game.camera.position.toArray()].every(Number.isFinite));
  };
  await enter(1);
  assert.equal(hud.lesson.id,'move');
  game.trackQuest('cave');assert.equal(hud.trail.label,'Cave guide');
  game.trackQuest('auto');assert.equal(hud.trail.label,'Gold coin');
  game.setJoystickVector(0,-1);
  for(let i=0;i<32;i++)tick();
  game.setJoystickVector(0,0);game.emitHud(true);
  assert.equal(hud.lesson.id,'jump');
  game.setTouchKey(' ',true,true);tick();game.setTouchKey(' ',false);
  assert.ok(!game.profile.guide.done.includes('jump'));
  game.setTouchKey(' ',true,true);tick();game.setTouchKey(' ',false);
  assert.ok(game.profile.guide.done.includes('jump'));
  game.tutorial(false);assert.equal(hud.lesson,undefined);
  game.tutorial(true);assert.equal(hud.lesson.id,'move');
  game.restartCurrentLevel();
  key('w');key('f');game.setJoystickVector(1,1);assert.ok(game.keys.w&&game.attackQueued);
  key('Escape');assert.ok(game.paused&&!game.keys.w&&!game.mobileX&&!game.attackQueued);
  key('f');key(' ');game.setJoystickVector(1,-1);game.setTouchKey('g',true,true);
  assert.ok(!game.heavyQueued&&!game.attackQueued&&!game.jumpQueued&&!game.mobileX);
  key('Escape');key('i');assert.ok(game.adventurePanel&&game.paused);
  key('g');game.setTouchKey('f',true,true);key('i');
  assert.ok(game.playing()&&!game.attackQueued&&!game.heavyQueued);
  key('w');document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
  assert.ok(game.paused&&!game.keys.w);document.hidden=false;game.pause();
  const area=game.renderer.domElement;
  area.setPointerCapture=()=>{};area.hasPointerCapture=()=>true;area.releasePointerCapture=()=>{};
  const drag=(type,clientX)=>area.dispatchEvent(Object.assign(new Event(type),{clientX,clientY:40,pointerId:12,button:0}));
  drag('pointerdown',20);drag('pointermove',40);
  const yaw=game.orbitYawTarget;assert.notEqual(yaw,0);
  game.pause();game.pause();drag('pointermove',110);assert.equal(game.orbitYawTarget,yaw);
  game.showWardrobe();key('f');game.hideWardrobe();assert.ok(!game.attackQueued);
  game.openShop();key(' ');game.closeShop();assert.ok(!game.jumpQueued);
  assert.equal(area.dispatchEvent(new Event('webglcontextlost',{cancelable:true})),false);
  assert.ok(game.paused&&game.graphicsLost);tick();
  area.dispatchEvent(new Event('webglcontextrestored'));
  assert.ok(!game.graphicsLost&&game.paused);assert.equal(errors.pop(),'');
  assert.match(errors.pop(),/interrupted/);game.pause();
  const pickup=()=>{
    const c=game.currentStage().coins[0];
    game.player.position.copy(c.g.position);game.player.position.y=c.y-.93;tick();
    assert.ok(c.collected);
  };
  pickup();const bank=game.profile.coins,xp=game.profile.xp;
  assert.ok(bank>0);game.restartCurrentLevel();pickup();
  assert.equal(game.profile.coins,bank);assert.equal(game.profile.xp,xp);assert.ok(game.score>0);
  game.updateWardrobe('music',35);game.updateWardrobe('speech',55);game.updateWardrobe('ambience',25);
  const mix=JSON.parse(storage.get('claytopia.wardrobe'));
  assert.deepEqual([mix.music,mix.speech,mix.ambience],[35,55,25]);
  game.win();const bonus=game.profile.coins;
  assert.equal(hud.finale,'victory');const frozen=game.time;
  for(let i=0;i<120;i++){
    tick();
    if(game.finale){
      assert.ok(game.camera.position.distanceTo(game.player.position)>3,'keep the result camera out of the hero');
      game.camera.updateMatrixWorld();
      const head=game.player.position.clone();head.y+=2.3;head.project(game.camera);
      assert.ok(Math.abs(head.y)<.85&&Math.abs(head.x)<.85,'keep hero in frame');
    }
  }
  assert.ok(game.won&&hud.overlayVisible&&!hud.finale&&game.time===frozen);
  assert.equal(bonus,bank+15);
  game.restartCurrentLevel();game.win();assert.equal(game.profile.coins,bonus);
  game.collectTrophy('sprout');game.collectTrophy('sprout');
  assert.equal(game.profile.coins,bonus+10);
  for(let n=2;n<=100;n++){
    await enter(n);
    if(n<5)continue;
    const mode=game.challengeMode;
    game.challengeMode='treasure';
    game.setupChallengeItems();
    assert.equal(game.treasureItems.length,3);
    for(const [index,gem] of game.treasureItems.entries()){
      const {x,y,z}=gem.position;
      for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]]){
        const h=game.heightAt(x+dx,z+dz);
        assert.ok(Math.abs(h+.55-y)<.05&&!game.wallBlocked(x+dx,z+dz,h),'blocked emerald in stage '+n);
      }
      for(const other of game.treasureItems.slice(0,index))assert.ok(gem.position.distanceTo(other.position)>1.5);
    }
    game.challengeMode=mode;
    game.setupChallengeItems();
  }
  console.log('Treasure Hunt clearance passed for 288 emeralds.');
  game.win();
  assert.equal(game.resumeLabel,'Play again');
  const finalCoins=game.profile.coins;
  game.handleResumeAction();
  assert.equal(game.stage,100);
  assert.equal(game.menuMode,'play');
  assert.ok(!game.paused&&!game.won);
  game.win();
  assert.equal(game.profile.coins,finalCoins);
  game.startChallenge('treasure');
  while(loading)await new Promise(r=>setTimeout(r,2));
  const treasureStage=game.stage;
  game.treasures=3;
  game.win();
  assert.equal(game.resumeLabel,'Replay challenge');
  game.handleResumeAction();
  while(loading)await new Promise(r=>setTimeout(r,2));
  assert.equal(game.stage,treasureStage);
  assert.equal(game.challengeMode,'treasure');
  assert.equal(game.treasures,0);
  assert.equal(game.treasureItems.length,3);
  assert.ok(!game.paused&&!game.won);
  await enter(6);
  // Start at the last vulnerable window, then use the normal input and impact path.
  const boss=game.activeBoss();
  game.player.position.set(boss.x,boss.base,boss.z+1.35);game.player.rotation.y=Math.PI;
  game.bossAwake=true;game.bossForm=3;game.bossHP=1;game.bossStunned=true;
  game.battleState.phase='stunned';game.battleState.elapsed=0;
  game.shot=null;game.orbitSnap=true;game.manualViewUntil=0;tick();
  assert.equal(game.trackedOpponent,boss.g,'awake boss gets camera priority');
  game.camera.updateMatrixWorld();
  for(const actor of [game.player,boss.g]){
    const point=actor.position.clone();point.y+=1.2;point.project(game.camera);
    assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1&&point.z<1);
  }
  game.setTouchKey('f',true,true);game.setTouchKey('f',false);
  for(let i=0;i<20;i++)tick();
  game.emitHud(true);
  assert.ok(game.bossDefeated&&hud.lastSeal);
  assert.ok(game.finisher>0,'lethal boss hit triggers slow motion');
  assert.equal(hud.trail.label,'Exit gate');
  assert.ok(game.profile.guide.done.includes('hit'));
  const seal='seal-'+game.currentStage().theme,beforePrize=game.profile.xp;
  game.collectTrophy(seal);assert.equal(game.profile.xp,beforePrize,'no claims during combat');
  game.pause();game.collectTrophy(seal);game.collectTrophy(seal);game.pause();
  assert.equal(game.profile.xp,beforePrize+15);
  assert.ok(JSON.parse(storage.get('claytopia.explorer.v2')).guide.claimed.includes(seal));
  game.updateWardrobe('difficulty','expert');
  game.setTouchKey('q',true,true);tick();game.setTouchKey('q',false);
  assert.equal(game.dodgeCooldown,1.5);
  assert.ok(game.profile.guide.done.includes('dodge'));
  game.dodgeTime=0;game.shieldTime=0;game.immunity=0;game.hurt();
  assert.equal(game.immunity,1.1);
  assert.ok(backgroundChecked);
  console.log('All 100 campaign levels built and advanced the game loop. Input, restart and graphics lifecycle assertions passed.');
  game.startChallenge('survival');while(loading)await new Promise(r=>setTimeout(r,2));
  tick();assert.equal(game.stage,101);assert.equal(game.combatRules().name,'Standard');assert.equal(game.currentStage().enemies.length,4);
  // Use two live guards, one in front and one behind. Freeze their patrol
  // during the swing, but leave visibility, recovery and damage checks active.
  const [front,rear,...others]=game.currentStage().enemies;
  for(const e of others)e.alive=false;
  game.player.position.set(0,0,0);game.player.rotation.y=0;
  for(const e of [front,rear]){
    e.g.position.set(0,0,e===front?1.25:-1.25);
    e.role='scout';e.hp=10;e.attackPhase='recovery';e.t=2;e.cool=0;
  }
  const health=game.health;
  game.setTouchKey('control',true,true);game.hurt();game.setTouchKey('control',false);
  assert.equal(game.health,health);assert.ok(game.counterUntil>game.time);
  game.setTouchKey('f',true,true);
  for(let i=0;i<8;i++)tick();
  assert.equal(front.hp,10,'windup has no hit');
  for(let i=0;i<5;i++)tick();
  assert.equal(front.hp,7,'counter adds two damage');assert.equal(rear.hp,10,'rear guard is outside swing');
  assert.equal(game.counterUntil,0);assert.equal(hud.feedback.kind,'counter');
  assert.ok(game.chips.count>0&&game.swipe.visible);
  for(let i=0;i<13;i++)tick();
  assert.equal(front.hp,7,'single impact per swing');
  game.immunity=0;game.setTouchKey('control',true,true);game.hurt();
  assert.equal(game.health,health-1,'guard needs cooldown');game.setTouchKey('control',false);
  game.updateWardrobe('volume',40);game.toggleSound();game.updateWardrobe('adaptive',false);
  const prefs=JSON.parse(storage.get('claytopia.wardrobe'));
  assert.equal(prefs.difficulty,'expert');
  assert.ok(prefs.muted&&prefs.volume===40&&!prefs.adaptive);
  game.updateWardrobe('adaptive',true);
  await enter(102);
  assert.equal(game.chips.count,0);assert.equal(game.counterUntil,0);
  assert.equal(game.overworld.regions.length,12);
  game.trackQuest('pin','space');assert.equal(hud.trail.label,'Starfall Basin');
  game.trackQuest('pin','space');assert.equal(hud.trail.choice,'auto');
  game.trackQuest('map');assert.equal(hud.trail.label,'Map tablet');
  game.trackQuest('shop');assert.equal(hud.trail.label,'Trader');
  game.trackQuest('cave');assert.equal(hud.trail.label,'Cave guide');
  const site=game.activeExpedition();
  const npc=site.plan.npc;
  game.player.position.set(npc.x,npc.h,npc.z);game.interact();
  assert.ok(game.storyScene);assert.ok(game.profile.guide.done.includes('talk'));
  for(let i=0;i<12;i++)tick();
  assert.ok(site.actor.mouth.scale.y>1);
  game.advanceStory();
  for(let i=0;i<7;i++)tick();
  assert.equal(site.actor.mouth.scale.y,1);
  assert.ok(game.studioHero.root.getObjectByName('Lip').scale.y>1);
  game.advanceStory(true);assert.ok(hud.trail.searching&&hud.expedition.hint.includes(site.plan.clue));
  const gate=site.plan.gate;
  const a=site.plan.angle;
  game.player.position.set(gate.x-Math.sin(a),gate.h,gate.z-Math.cos(a));
  tick();game.emitHud(true);assert.equal(hud.trail.label,'Cracked gate');
  game.interact();
  assert.equal(hud.trail.label,'Cracked gate');
  game.interact();assert.match(hud.trail.label,/^(Cave |Chime )/);
  const cave=site.plan.cave;
  game.orbitYaw=game.orbitYawTarget=a+Math.PI;
  game.setJoystickVector(0,-1);
  for(let i=0;i<46;i++)tick();
  game.setJoystickVector(0,0);
  for(let i=0;i<16;i++)tick();
  assert.ok(Math.hypot(game.player.position.x-cave.x,game.player.position.z-cave.z)<.8,'walk through the gate');
  game.emitHud(true);assert.ok(hud.expedition.inside);
  game.player.position.set(cave.x,cave.h,cave.z);
  const walls=[site.shell.left,site.shell.right,site.shell.front,site.shell.rear];
  assert.ok(!game.rideSafe(cave.x,cave.z),'no flight in an open chamber');
  for(let i=0;i<8;i++){
    game.orbitYaw=game.orbitYawTarget=a+Math.PI*i/4;
    game.orbitSnap=true;tick();game.camera.updateMatrixWorld();
    assert.ok(site.cutaway&&game.camera.position.distanceTo(game.player.position)>5);
    assert.ok(walls.every(w=>w.visible&&w.scale.y>.33),'all four cave walls visible at yaw '+i);
    assert.equal(site.shell.lintel.visible,false);
    for(const y of [0,2.1]){
      const ndc=game.player.position.clone().setY(cave.h+y).project(game.camera);
      assert.ok(Math.abs(ndc.x)<.8&&Math.abs(ndc.y)<.8&&Math.abs(ndc.z)<1,'hero in frame');
    }
  }
  for(const [u,v,yaw] of [[3.6,0,Math.PI/2],[-3.6,0,-Math.PI/2],[0,3.92,0],[0,-2.7,Math.PI]]){
    site.shell.cut(true,yaw,u,v);
    assert.ok(walls.every(w=>w.visible&&w.scale.y>.33));
    assert.equal(walls.filter(w=>w.scale.y<.9).length,1);
  }
  site.shell.cut(false,0);
  assert.ok(walls.every(w=>w.visible&&w.scale.y===1));
  assert.ok(site.shell.roof.visible&&site.shell.lintel.visible);
  site.shell.cut(true,0);
  const hit=point=>{
    const d=Math.hypot(cave.x-point.x,cave.z-point.z);
    game.player.position.set(point.x+(cave.x-point.x)/d,point.h,point.z+(cave.z-point.z)/d);
    game.interact();
  };
  const plan=site.plan;
  for(const point of plan.kind==='echo'?plan.key.map(k=>plan.targets[k]):plan.targets)hit(point);
  assert.equal(hud.trail.label,'Treasure chest');
  const coinsBefore=game.profile.coins;
  hit(plan.chest);hit(plan.chest);
  assert.equal(game.profile.coins,coinsBefore+8);assert.equal(hud.trail.label,'Return to guide');
  assert.deepEqual(JSON.parse(storage.get('claytopia.explorer.v2')).caveCaches,['region:forest']);
  hit(npc);assert.equal(game.storyScene?.id,'guide:forest:complete');game.advanceStory(true);
  assert.equal(game.profile.coins,coinsBefore+8+plan.reward);
  game.trackQuest('auto');game.reset();
  console.log('Training, all campaign bearings, real boss hit, sealed rewards, difficulty and live quest switching passed.');
  assert.equal(requests.length,44);assert.equal(new Set(requests).size,44);
  assert.ok(peak<=4);assert.equal(assets.landmarks.size+assets.biomes.size+assets.bossForms.size,36);
  game.toggleJournal();key('f');assert.ok(game.paused&&game.journalVisible&&!game.attackQueued);
  window.clayBack();assert.ok(game.playing());
  const open=game.profile.openWorld,p=game.player.position;
  // A guard can already see the starting crossroads. Never bookmark a
  // fight. Walk to a clear path and let the alert expire before saving.
  game.detected=true;game.rememberWorldPosition(true);
  assert.equal(open.checkpoint,undefined);
  const x=-54,z=15;p.set(x,overworldHeight(x,z),z);
  game.sneaking=true;game.time+=5;tick();
  assert.ok(!game.detected&&!game.wallBlocked(x,z,p.y));
  game.pause();assert.deepEqual(open.checkpoint,{x,z});game.pause();
  p.set(x+1,9,z);game.grounded=false;game.mainMenu();assert.deepEqual(open.checkpoint,{x,z});
  await enter(102);assert.equal(p.x,x);assert.equal(p.z,z);
  p.set(x-3,-2,z);game.respawn();assert.equal(p.x,x);assert.equal(p.z,z);
  const shop=game.adventureSite().layout.shop;
  assert.ok(game.wallBlocked(shop.x,shop.z,shop.h)&&game.cameraBlocked(shop.x,shop.h+.4,shop.z));
  open.checkpoint={x:shop.x,z:shop.z};game.reset();
  assert.notEqual(p.distanceTo(game.adventureSite().shop.position),0);
  assert.equal(open.checkpoint,undefined);
  assert.deepEqual(errors,[]);
  checkVillage(game,tick,()=>hud,storage);assert.deepEqual(errors,[]);
  await enter(102);
  // Cloudreach: place the guide between hero and camera at talking distance.
  const skyGuide=game.overworld.regions.find(r=>r.plan.theme==='sky').expedition.plan.npc;
  const head=p.clone();
  for(let i=0;i<8;i++){
    const yaw=i*Math.PI/4;
    p.set(skyGuide.x-.78*Math.sin(yaw),skyGuide.h,skyGuide.z-.78*Math.cos(yaw));
    game.velX=game.velZ=game.vy=0;
    game.syncOverworld(true);game.orbitPitch=game.orbitPitchTarget=.16;
    game.orbitYaw=game.orbitYawTarget=yaw;
    game.orbitSnap=true;game.shot=null;tick();
    game.camera.updateMatrixWorld();
    head.copy(p);head.y+=1.28;
    const gap=game.camera.position.distanceTo(head);
    assert.ok(gap>=4.2,'Cloudreach guide camera clearance '+gap);
    for(const y of [0,2.35]){
      head.copy(p);head.y+=y;head.project(game.camera);
      assert.ok(Math.abs(head.x)<1&&Math.abs(head.y)<1,'hero in frame at guide');
    }
  }
  console.log('Cloudreach guide clearance and hero framing passed from eight angles.');
  const star=game.overworld.regions.find(r=>r.plan.theme==='space');
  const crate=star.expedition.plan.props[0],angle=star.expedition.plan.angle-.2;
  game.velX=game.velZ=game.vy=0;
  game.grounded=false;
  p.set(crate.x,crate.h+1.2,crate.z);
  for(let i=0;i<24;i++)tick();
  assert.ok(game.grounded&&Math.abs(p.y-crate.h-.74)<.02,'land on Starfall crate');
  const ledge=p.y;
  p.x+=.46*Math.cos(angle);p.z-=.46*Math.sin(angle);
  tick();
  assert.ok(!game.grounded&&p.y<ledge,'fall immediately outside the rotated face');
  for(let i=0;i<28;i++)tick();
  assert.ok(game.grounded&&Math.abs(p.y-overworldHeight(p.x,p.z))<.01,'land on terrain');
  console.log('Starfall crate landing, edge drop and terrain recovery passed.');
  await enter(1);
  game.health=1;game.immunity=0;game.hurt();
  assert.equal(hud.finale,'retry');assert.ok(game.paused);
  game.endFinale();assert.ok(game.playing()&&game.health===game.maxHealth());
  game.failChallenge('Time expired');assert.equal(hud.finale,'defeat');
  window.clayBack();assert.equal(hud.menuMode,'fail');assert.ok(!hud.finale);
  game.reset();game.reducedMotion=true;game.win();
  assert.ok(!hud.finale&&hud.won);game.startFinish(game.player.position);assert.equal(game.finisher,0);
  game.dispose();assert.equal(window.clayPause,undefined);
  assert.ok(JSON.parse(storage.get('claytopia.explorer.v2')).completedStages.includes(1));
  console.log('44 GLBs loaded once with peak concurrency '+peak+'. Survival, Open World, journal, checkpoint validation, merchant collisions and disposal passed.');
}finally{await rm(dir,{recursive:true,force:true});}
