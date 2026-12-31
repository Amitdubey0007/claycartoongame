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
    bossAwake:true,bossDefeated:false,bossStunned:false,bossHP:10,bossForm:1,transformRemaining:0,sneaking:false,noiseUntil:0,detected:false,combo:{count:0,lights:0,until:0},comboDamage:0,swingConfirmed:false,clearOrbs:()=>{},grounded:true,vy:0,chargeWarning:new T.Mesh(),bossTargetWarning:new T.Mesh(),
    battleState:{phase:'approach',elapsed:0,round:0,move:'fan',heading:0,targetX:0,targetZ:0,fired:0,hit:false},
    attackBonus:0,powerTime:0,challengeMode:'story',reducedMotion:true,compatibilityMode:true,
    heightAt:()=>0,emitHud:()=>{},sound:()=>{},toast:()=>{},hurt:()=>{e.hits++},hits:0,
    burst:()=>{e.bursts++},bursts:0,spawnOrb:()=>{e.shots++},shots:0});
  return e;
 };
 // Attack damage is delivered once at the animation impact frame, not the input frame.
 const combat=makeEngine(),impacts=[];
 Object.assign(combat,{body:new T.Group(),swipe:new T.Group(),strike:0,attackLength:.4,attackType:0,attackSerial:0,immunity:0,specialCooldown:0,blockCooldown:0,attackQueued:true,heavyQueued:false,specialQueued:false,weapon:()=>({cool:.4,range:2,damage:1}),newWorldTick:(_dt,hit)=>{if(hit)impacts.push(combat.time);},tickOrbs:()=>{},activeExpedition:()=>undefined,wardrobe:{hero:'pip'}});
 for(let i=0;i<15;i++){combat.time+=.04;combat.combatTick(.04);}
 assert.equal(impacts.length,1);assert.ok(impacts[0]>=.16&&impacts[0]<=.24,'hit at animation apex');
 // Story scenes freeze combat and restore the previous pause state, including end screens.
 const narrative=makeEngine();Object.assign(narrative,{profile:{storySeen:[]},keys:{w:true},paused:false,emitHud:()=>{},activeExpedition:()=>undefined});
 const scene={id:'chapter:1',title:'Chapter 1',kind:'chapter',index:0,beats:[{speaker:'Pip',line:'Hello',focus:'hero'},{speaker:'Narrator',line:'Go',focus:'vista'}]};
 narrative.showStory(scene,undefined,true);assert.equal(narrative.paused,true);assert.equal(narrative.keys.w,false);
 narrative.advanceStory();assert.equal(narrative.storyScene.index,1);narrative.advanceStory();assert.equal(narrative.paused,false);assert.equal(narrative.storyScene,undefined);assert.deepEqual(narrative.profile.storySeen,['chapter:1']);
 narrative.showStory(scene,undefined,true);assert.equal(narrative.storyScene,undefined);
 narrative.paused=true;narrative.showStory({...scene,id:'ending'});narrative.advanceStory(true);assert.equal(narrative.paused,true);
 // Real Phase 4 vault entrance, seal unlock, exit and dive transitions.
 const expedition=makeEngine(),outside={theme:'forest',world:new T.Group(),sky:0,water:0},room={root:new T.Group(),spec:{vault:'Rootbound Sanctum'},state:{},spawn:[0,0,7.4],tick(){},action(){return {exit:true}}},guardian={g:new T.Group()};
 Object.assign(expedition,{stage:102,stageInfo:[],profile:{discovery:{maps:['forest'],missions:['forest'],treasures:['forest'],vaults:[]}},wardrobe:{hero:'pip'},vaultCache:new Map([['forest',{room,boss:guardian}]]),debris:{clear(){}},paused:false,resetFight:()=>{guardian.g.visible=true},syncOverworld:()=>{},maxHealth:()=>5});
 expedition.stageInfo[102]=outside;expedition.player.position.set(4,0,8);
 expedition.enterVault('ice');assert.equal(expedition.activeVault,undefined,'unearned vault stays locked');
 expedition.enterVault('forest');assert.equal(outside.world.visible,false);assert.equal(guardian.g.visible,false);assert.deepEqual(expedition.player.position.toArray(),[0,0,7.4]);assert.equal(expedition.currentStage().fight,undefined);
 room.state.solved=true;expedition.discoveryTick(0);assert.equal(expedition.currentStage().fight,guardian);assert.equal(guardian.g.visible,true);
 assert.equal(expedition.discoveryInteract(),true);assert.equal(expedition.activeVault,undefined);assert.equal(outside.world.visible,true);assert.deepEqual(expedition.player.position.toArray(),[4,0,8]);
 expedition.toggleDive();assert.ok(!expedition.diving,'cannot dive on dry ground');expedition.player.position.set(22,-.41,45);expedition.toggleDive();assert.equal(expedition.diving,true);assert.equal(expedition.air,16);assert.ok(expedition.player.position.y<-1.8);
 expedition.toggleDive();assert.equal(expedition.diving,false);assert.ok(Math.abs(expedition.player.position.y+.41)<1e-6);
 expedition.profile.discovery.vaults=['forest','lava','ice','castle','ocean','candy'];expedition.toggleDive();assert.equal(expedition.air,32);expedition.surfaceDive();assert.equal(expedition.diving,false);
 // Runtime mount/dismount, shop proximity and persistent skill/crafting commands.
 const travel=makeEngine(),model={root:new T.Group(),tick(){}};
 Object.assign(travel,{stage:102,stageInfo:[],bossAwake:false,paused:false,keys:{},wardrobe:{hero:'pip',weapon:'sword'},mountModels:new Map([['dragon',model]]),adventures:new Map(),profile:{coins:100,xp:240,openWorld:{quests:[],bosses:[]},village:{rescued:[],bond:0}},grounded:true,health:3,wallBlocked:(x,z)=>x>3,allowedOption:()=>true});
 travel.stageInfo[102]={theme:'forest'};travel.player.position.set(0,0,0);
 assert.equal(travel.rideSafe(0,0),true);assert.equal(travel.rideSafe(3,0),false);assert.equal(travel.rideSafe(80,0),false);
 travel.toggleMount();assert.equal(travel.mounted,'dragon');assert.equal(travel.player.position.y,1);assert.equal(model.root.visible,true);
 travel.toggleAdventure();assert.equal(travel.adventurePanel,undefined);travel.toggleMount();assert.equal(travel.mounted,undefined);assert.equal(travel.player.position.y,0);assert.equal(model.root.visible,false);
 travel.toggleAdventure();assert.equal(travel.paused,true);travel.adventureCommand('learn','strength');assert.ok(travel.profile.adventure.skills.includes('strength'));
 travel.adventureCommand('buy','ore');assert.equal(travel.profile.coins,100,'remote purchases denied');
 const site={hud:()=>({shopNear:true}),plan:{theme:'forest'},types:['wood'],action:()=>({kind:'gather',index:0}),update(){}};
 travel.adventures.set('forest',site);travel.adventureCommand('buy','ore');assert.equal(travel.profile.coins,94);
 travel.adventureCommand('mount','griffin');assert.equal(travel.profile.coins,34);assert.ok(travel.profile.adventure.mounts.includes('griffin'));
 travel.adventureCommand('select','griffin');assert.equal(travel.profile.adventure.selected,'griffin');
 for(const r of Object.keys(travel.profile.adventure.materials))travel.profile.adventure.materials[r]=10;
 travel.adventureCommand('craft','');assert.equal(travel.profile.adventure.upgrades.sword,1);
 travel.adventureCommand('brew','');assert.equal(travel.profile.adventure.potions,1);travel.health=1;travel.adventureCommand('heal','');assert.equal(travel.health,3);
 travel.toggleAdventure();assert.equal(travel.paused,false);const wood=travel.profile.adventure.materials.wood;assert.ok(travel.adventureInteract());assert.equal(travel.profile.adventure.materials.wood,wood+2);
 site.run={kind:0,done:[0,1,2]};site.action=()=>({kind:'event',index:2});const oldCoins=travel.profile.coins;travel.adventureInteract();assert.equal(travel.profile.coins,oldCoins+18);assert.equal(travel.profile.adventure.events,1);assert.equal(site.run,undefined);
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
 // Confirm coordinated attacks with the actual guard tick (one melee and one ranged slot).
 const group=makeEngine(),mk=(x,z,role)=>({g:new T.Group(),b:new T.Group(),x,z,h:0,hp:role==='elite'?8:3,maxHP:role==='elite'?8:3,t:0,cool:0,role,alive:true});
 const guards=[mk(1,0,'scout'),mk(-1.1,0,'shield'),mk(0,4,'caster'),mk(0,-1.3,'elite')];
 guards.forEach(q=>q.g.position.set(q.x,0,q.z));group.currentStage=()=>({theme:'forest',enemies:guards,hazards:[],design:{walls:[]}});
 group.newWorldTick(.04,false);assert.equal(guards.filter(q=>q.attackPhase==='windup').length,2);assert.equal(guards.filter(q=>q.role!=='caster'&&q.attackPhase==='windup').length,1);
 const stealth=makeEngine(),sentry=mk(0,0,'scout');stealth.player.position.set(0,0,-3);stealth.sneaking=true;
 stealth.currentStage=()=>({theme:'forest',enemies:[sentry],hazards:[],design:{walls:[]}});
 stealth.newWorldTick(.04,false);assert.equal(stealth.detected,false);
 stealth.noiseUntil=1;stealth.newWorldTick(.04,false);assert.equal(stealth.detected,true);
 const elite=makeEngine(),mini=mk(0,1.5,'elite');mini.g.position.set(0,0,1.5);
 elite.currentStage=()=>({theme:'forest',enemies:[mini],hazards:[],design:{walls:[]}});
 for(let i=0;i<160;i++){elite.time+=.04;elite.navBudget=2;elite.newWorldTick(.04,false);}
 assert.ok(elite.hits>0&&elite.shots>0,'elite performs slam and projectile volley');
 const forms=makeEngine(),g=new T.Group(),body=new T.Group(),boss={g,b:body,ring:new T.Mesh(),stars:[],arms:[],base:0,x:0,z:0,max:10,name:'test guardian',kind:'spore',arena:{x:0,z:0,h:0,r:8,rz:8}};
 g.add(body,boss.ring);
 // Substitute identifiable sculptures for the loader here; actual GLBs are checked in bossModels.test.ts.
 forms.studio={creature:(_theme,kind,parent)=>{const body=new T.Group(),arms=[new T.Group(),new T.Group()];body.name=kind;body.add(...arms);parent.add(body);return {body,arms,eyes:[],brows:[]};}};
 forms.player.position.set(0,0,4);forms.currentStage=()=>({theme:'forest',fight:boss,design:{walls:[]}});forms.activeBoss=()=>boss;
 forms.bossHP=7;forms.bossBattle(.04,true);assert.equal(forms.bossForm,2);assert.ok(forms.transformRemaining>0);assert.equal(forms.bossHP,7);
 for(let i=0;i<35;i++){forms.time+=.04;forms.bossBattle(.04,false);}
 assert.equal(boss.b.name,'Form2');assert.equal(body.parent,null);assert.equal(boss.b.parent,g);assert.equal(boss.ring.visible,false);
 const form2=boss.b;
 forms.bossHP=3;forms.bossBattle(.04,true);assert.equal(forms.bossForm,3);assert.ok(forms.transformRemaining>0);assert.equal(forms.bossHP,3);
 for(let i=0;i<35;i++){forms.time+=.04;forms.bossBattle(.04,false);}
 assert.equal(boss.b.name,'Form3');assert.equal(form2.parent,null);assert.equal(boss.b.parent,g);
 forms.resetFight();assert.equal(boss.b,body);assert.equal(body.parent,g);assert.equal(forms.bossForm,1);
 // Real-time cinematic path must preserve health, start one shot, reveal exactly once, then hide effects.
 forms.bossAwake=true;forms.bossHP=7;forms.reducedMotion=false;forms.compatibilityMode=false;forms.scene=new T.Scene();forms.cameraShake=0;
 forms.bossBattle(.04,true);
 assert.equal(forms.shot.kind,'transform');assert.ok(forms.bossReveal.root.visible);assert.equal(boss.b,body);
 for(let i=0;i<35;i++){forms.time+=.04;forms.bossBattle(.04,true);}
 assert.equal(boss.b.name,'Form2');assert.ok(forms.bossReveal.root.visible);assert.equal(forms.bossHP,7);
 for(let i=0;i<40;i++){forms.time+=.04;forms.bossBattle(.04,false);}
 assert.equal(forms.bossReveal.root.visible,false);assert.equal(forms.transformRemaining,0);
 forms.bossReveal.dispose();
 console.log('Actual engine squad coordination, stealth/noise detection, elite attacks and both boss transformations verified.');
 console.log('Engine methods: obstacle-aware scout chase and 12 real boss state machines complete signature attack/recovery.');
} finally {await rm(dir,{recursive:true,force:true});}
