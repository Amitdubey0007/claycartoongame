import {caveLocal} from './exploration';
import {entrances,opening,slowWindow,finishScale,type Finale} from './direction';
import {expression,rest} from './acting.ts';
import {VillageWorld,inVillage,villageFloor,villageName,stations,skyFlight,type VillageHud} from './villageWorld';
import {crownDragon} from './villageArt';
import {RescueCamp,raidLayout} from './rescue';
import {legendary,dragonStage,dragonNames,dragonHeight,findOpal,shape,petMove,reputation} from './village';
import {claimTrophy,DIFFICULTIES,difficultyFor,nextLesson,pulse,SEALS,unlockSeal,type Lesson} from './fieldGuide';
import {track} from './trail';
import {GameAudio,type Cue} from './gameAudio';
import {FrameBudget,MobilePacer} from './performance';
import {guardResult,hitPause,inSwing} from './combatFeel';
import {ImpactArt,poseSwing,swingRibbon,type BurstKind} from './impactArt';
import {batchScenery,clayTextures} from './sceneAssets';
import type {PlatformFloor,SimplePlatform,CoinItem,PowerupItem,MovingPlatform,CritterEnemy,WorldEnemy,FrostHazard,WorldHazard,ExitArch,BossFight,StageEntry,Projectile} from './stageTypes';
import {safeGround} from './checkpoints';
import {payReward,remainingBossHealth} from './rewards';
import {readSave,isRecord,writeSave,storageWarning} from './storage';
import {bindControls} from './gameControls';
import {watchGraphics,compatibilityUrl} from './graphicsRecovery';
import {emptyAdventure,hasSkill,learn,craft,gather,trade,buyMount,rideAltitude,forgeWeapon,isForgeWeapon,MOUNTS,EVENT_TYPES,type MountId,type SkillId,type Resource} from './adventure';
import {AdventureRegion,MountModel,adventureLayout} from './adventureWorld';
import {DISCOVERY,ABILITIES,abilityUnlocked,emptyDiscovery,markDiscovery,freshPuzzle,type Ability} from './discovery';
import {RegionDiscovery,VaultRoom,discoveryLayout} from './discoveryWorld';
import {chapterScene,guideScene,guardianScene,endingScene,nextStory,type StoryScene} from './story';
import {poseCreature,resetCreature,disposeCreature} from './creatureRig';
import {WorldClimate,climateAt,formatWorldTime} from './climate';
import {applyFlowFinish,flowClock,flowQuality,seaKind} from './water';
import {BossRevealEffect} from './bossEffects';
import {BOSS_FORMS,SENTINEL_NAMES,transformationDuration,transformationPose} from './bossPresentation';
import {squadAssignments,detectHero,emptyCombo,comboActive,comboBonus,confirmCombo,nextBossPhase,findEliteSpot,type CombatRole,type BossPhase} from './tactics';
import {navMemory,nextWaypoint,clearWalk,type NavMemory,type NavPoint} from './navigation';
import {BOSS_PROFILES,MOVE_LABEL,bossMove,attackDuration,attackRadius,shotWaves,zoneHit,type BossMove} from './bossAI';
import {awayImpulse,dampImpulse,slideMove,clipCamera,DebrisField,type Impulse} from './physics';
import {markSolid, SceneryColliders, missionClearance, sweptBlocked} from './collision';
import {ENVIRONMENT} from './environment';
import {OPEN_WORLD_STAGE,OverworldMap,inOverworld,overworldHeight,traversalAt,SWIM_SITE,REGION_PLANS,START_REGION,WORLD_WIDTH,WORLD_DEPTH,WORLD_MIN_X,WORLD_MIN_Z} from './overworld';
import {caveBlocked,coinLayout,claimQuest,questClaimed,expeditionPlan} from './exploration';
import {cacheId,claimCache} from './caveTreasure';
import {ExpeditionWorld,type ExpeditionEvent} from './expeditionWorld';
import {FollowCamera,combatFrame,MIN_BOOM} from './followCamera';
import {applyClayFinish,clayDetail,clayWetness,heroView,foeView} from './clayFinish';
import {StudioArt,StudioHero,type StudioAssets} from './studioArt';
import * as T from 'three';
import {sculptGeometry,type ClayVolume} from './sculpt';
import {CinemaRenderer,HeroMotion,damp,smooth} from './cinematic';
import {WorldArt,BIOME_ART,type Biome} from './worldArt';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  COAT_COLORS,
  COAT_OPTIONS,
  DEFAULT_WARDROBE,
  HAT_COLORS,
  HAT_OPTIONS,
  POWER_LABELS,
  STORY_FIRST,
  STORY_TITLES,
  WEAPON_INFO,
  WEAPON_OPTIONS,
  createWorldSpecs,
  TOTAL_LEVELS,
  LEVELS_PER_CHAPTER,
} from './constants';
import {
  INITIAL_STORE_STATE,
  notifyLevelFinished,
  requestStoreRefresh,
} from './store';
import {HEROES,PETS,loadProfile,saveProfile,refreshDay,today} from './progress';
import type {
  ChallengeMode,
  ExplorerProfile,
  HudSnapshot,
  MenuMode,
  StoreProductId,
  StoreState,
  WardrobeState,
  WorldSpec,
} from './types';

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onStoreChange: (store: StoreState) => void;
  onError: (message: string) => void;
  onLoading?:(loading:boolean)=>void;
}

export class ClaytopiaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private compatibilityMode: boolean;
  private renderer: T.WebGLRenderer;
  private scene: T.Scene;
  private camera: T.PerspectiveCamera;
  private sea!: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>;

  private rafId = 0;
  private disposed = false;
  private prev = performance.now();
  private lastHudEmit = 0;
  private idleDrawn=false;
  private levelNames?:string[];
  private clearedLevels:number[]=[];
  private toastTimer: number | undefined;
  private audio=new GameAudio();
  private stepDistance=0;
  private rightFoot=false;
  private pacer=new MobilePacer();
  private budget=new FrameBudget(!!window.ClayStore||!!window.matchMedia?.('(pointer: coarse)').matches);
  private cinemaFailed=false;
  private guardAt=-Infinity;
  private counterUntil=0;
  private counterStrike=false;
  private impactTime=0;
  private feedback?:HudSnapshot['feedback'];
  private feedbackUntil=0;
  private feedbackSerial=0;
  private seed = 341;

  private bump!: T.CanvasTexture;
  private pigment!: T.CanvasTexture;
  private grass!: T.MeshStandardMaterial;
  private grass2!: T.MeshStandardMaterial;
  private soil!: T.MeshStandardMaterial;
  private sand!: T.MeshStandardMaterial;
  private leaf!: T.MeshStandardMaterial;
  private leaf2!: T.MeshStandardMaterial;
  private bark!: T.MeshStandardMaterial;
  private red!: T.MeshStandardMaterial;
  private pink!: T.MeshStandardMaterial;
  private cream!: T.MeshStandardMaterial;
  private blue!: T.MeshStandardMaterial;
  private white!: T.MeshStandardMaterial;
  private dark!: T.MeshStandardMaterial;
  private yellow!: T.MeshStandardMaterial;
  private orange!: T.MeshStandardMaterial;
  private stone!: T.MeshStandardMaterial;
  private violet!: T.MeshStandardMaterial;
  private gold!: T.MeshStandardMaterial;
  private inset!: T.MeshStandardMaterial;
  private gleam!: T.MeshStandardMaterial;
  private teal!: T.MeshStandardMaterial;
  private hatMat!: T.MeshStandardMaterial;
  private ice!: T.MeshStandardMaterial;
  private pickupMaterials!: Record<string, T.MeshStandardMaterial>;
  private warningMat!: T.MeshBasicMaterial;

  private worldArt!:WorldArt;
  private studio?:StudioArt;
  private studioHero?:StudioHero;
  private heroRigs=new Map<string,StudioHero>();
  private async selectRig(id:string){
    const studio=this.studio;
    if(!studio||!this.studioHero)return;
    let hero=this.heroRigs.get(id);
    if(!hero){
      // Keep a visible headpiece while a different body streams in.
      const hat=this.heroVariants[id],suit=this.suits.get(id);
      if(hat?.children[0]?.name.startsWith('Hero_'))this.studioHero.root.getObjectByName('Head')?.add(hat);
      if(suit)this.studioHero.root.getObjectByName('Spine')?.add(suit);
      await studio.prepareHero(id);
      if(this.disposed||this.wardrobe.hero!==id)return;
      hero=this.heroRigs.get(id)??studio.makeHero(this.body,id);
      if(hero)this.heroRigs.set(id,hero);
    }
    // Offline fallback keeps the selected costume on the default skeleton.
    hero??=this.heroRigs.get('pip');
    if(!hero)return;
    const hat=this.heroVariants[id],suit=this.suits.get(id);
    if(hat?.children[0]?.name.startsWith('Hero_'))hero.root.getObjectByName('Head')?.add(hat);
    if(suit)hero.root.getObjectByName('Spine')?.add(suit);
    if(hero!==this.studioHero){
      this.studioHero.root.removeFromParent();
      this.body.add(hero.root);
      this.studioHero=hero;hero.reset();this.idleDrawn=false;
    }
    hero.colors(this.heroSkin.color,this.teal.color);
  }
  private legacyHeroParts:T.Object3D[]=[];
  private weaponGrip?:T.Group;
  private biomeOutfits=new Map<Biome,{g:T.Group;head:T.Group}>();
  private basicHat:T.Object3D[]=[];
  private keyLight!:T.DirectionalLight;
  private rimLight!:T.DirectionalLight;
  private ambientLight!:T.HemisphereLight;
  private skyClouds:T.Group[]=[];
  private cloudPositions:T.Vector3[]=[];
  private climate?:WorldClimate;
  private seaFlow?:ReturnType<typeof applyFlowFinish>;
  private atmosphere!:T.Points<T.BufferGeometry,T.PointsMaterial>;
  private slab = new RoundedBoxGeometry(2,.48,2,3,.10);
  private sphere!: T.SphereGeometry;
  private roundedRim!: T.LatheGeometry;
  private cyl!: T.CylinderGeometry;
  private cone!: T.ConeGeometry;
  private torus!: T.TorusGeometry;

  private player!: T.Group;
  private body!: T.Group;
  private sprout!: T.Mesh;
  private arms: T.Group[] = [];
  private legs: T.Group[] = [];
  private scarf!: T.Group;
  private goggles!: T.Group;
  private swipe!:ReturnType<typeof swingRibbon>;
  private contact!: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private equipMeshes: Record<string, T.Group> = {};

  private gateFace!: T.Group;
  private portal!: T.Mesh;
  private snail!: T.Group;
  private bees: T.Group[] = [];
  private coins: CoinItem[] = [];
  private platforms: SimplePlatform[] = [];

  private ferries: MovingPlatform[] = [];
  private reefCoins: CoinItem[] = [];
  private critters: CritterEnemy[] = [];
  private mushroomFight!: BossFight;

  private canyonFloors: PlatformFloor[] = [];
  private canyonCoins: CoinItem[] = [];
  private canyonExit!: ExitArch;

  private frostFloors: PlatformFloor[] = [];
  private frostCoins: CoinItem[] = [];
  private frostHazards: FrostHazard[] = [];
  private iceFloes: MovingPlatform[] = [];
  private iceFight!: BossFight;
  private frostExit!: ExitArch;

  private chargeWarning!: T.Mesh;
  private bossTargetWarning!:T.Mesh;
  private nav=new Map<T.Group,NavMemory>();
  private navBudget=2;
  private sneaking=false;
  private noiseUntil=0;
  private detected=false;
  private sneakStrike=false;
  private combo=emptyCombo();
  private comboDamage=0;
  private swingConfirmed=false;
  private bufferedAttack:{kind:number;until:number}|null=null;
  private bossForm:BossPhase=1;
  private transformRemaining=0;
  private transformLength=0;
  private bossReveal?:BossRevealEffect;
  private projectiles: Projectile[] = [];
  private chips!:ImpactArt;
  private debris=new DebrisField(72);
  private impulses=new Map<T.Group,Impulse>();
  private cameraSafe=new T.Vector3();
  private followCamera=new FollowCamera();
  private opponent=new T.Vector3();
  private trackedOpponent?:T.Object3D;
  private manualViewUntil=0;
  private boomBlocked=(x:number,y:number,z:number)=>this.cameraBlocked(x,y,z);
  private frameFight(){
    const boss=this.bossAwake&&!this.bossDefeated&&this.hasBoss()?this.activeBoss().g:undefined;
    let subject:T.Object3D|undefined;
    if(boss?.visible&&boss.position.distanceToSquared(this.player.position)<13**2)subject=boss;
    if(!subject){
      let best=7;
      for(const enemies of [this.currentStage().enemies,this.camp()?.enemies]){
        if(!enemies)continue;
        for(const e of enemies){
          if(!e.alive||!e.g.visible||(this.stage===OPEN_WORLD_STAGE&&e.region!==this.openRegion))continue;
          if((this.nav.get(e.g)?.alertUntil??0)<=this.time)continue;
          const score=e.g.position.distanceTo(this.player.position)-(this.trackedOpponent===e.g?1:0);
          if(score<best){best=score;subject=e.g;}
        }
      }
    }
    this.trackedOpponent=subject;
    if(!subject)return false;
    this.opponent.copy(subject.position);this.opponent.y+=subject===boss?1.75:1;
    combatFrame(this.focus,this.opponent,subject===boss,this.camera.fov,this.camera.aspect,this.desired,this.target);
    return true;
  }

  private worldSpecs: WorldSpec[] = [];
  private stageInfo: Array<StageEntry | null> = [null];
  private adventures=new Map<Biome,AdventureRegion>();
  private village?:VillageWorld;
  private camps=new Map<Biome,RescueCamp>();
  private crown?:(stage:number)=>void;
  private petReady=0;
  private camp(){return this.stage===OPEN_WORLD_STAGE&&!this.activeVault?this.camps?.get(this.openRegion??'forest'):undefined;}
  private villageAction(){
    if(this.stage===OPEN_WORLD_STAGE&&!this.activeVault&&!this.mounted&&!this.diving)
      return this.village?.prompt(this.profile,this.player.position,this.time,Date.now());
  }
  private villageHud():VillageHud|undefined{
    if(this.stage!==OPEN_WORLD_STAGE||this.activeVault||!this.village)return;
    const s=this.profile.village,p=this.player.position,camp=this.camp(),home=inVillage(p.x,p.z);
    const action=this.villageAction(),rep=reputation(this.profile,this.openRegion??'forest');
    const free=!this.mounted&&camp?.canFree(p),move=petMove(this.wardrobe.pet,s.bond);
    const step=dragonStage(s.bond);
    let hint='Cross the west bridge in Whisperwood.';
    if(home){
      if(this.mounted){
        if(!step)hint='Tame Sunwing to reach the western islands.';
        else if(this.mounted!=='dragon')hint='Select your dragon in Pack to reach the western islands.';
        else hint=dragonNames[step]+' · Ascend to '+dragonHeight[step]+' m. Land on an island to collect.';
      }else if(p.x<-98.5)hint='Ride your dragon back east.';
      else if(!s.parcel)hint='Look for the orange parcel by the bridge.';
      else if(!s.buildings.includes('cottage'))hint='Build your cottage at the middle north flag.';
      else hint='Tap the local map to track a building, garden or pond.';
    }
    return {home,area:villageName(p),atForge:!!action?.forge,action:action?.title??(free?'Free '+camp!.layout.name:''),
      hint:action?.hint??hint,raid:!home?camp?.status:undefined,price:rep.price,standing:rep.title,
      pet:move?move.name+' · '+(this.time>=this.petReady?'Ready':Math.ceil(this.petReady-this.time)+'s'):undefined};
  }
  private mountModels=new Map<MountId,MountModel>();
  private mounted?:MountId;
  private rideHeight=1;
  private adventurePanel=false;
  private adventureSave(){return this.profile.adventure??=emptyAdventure();}
  private skill(id:SkillId){return hasSkill(this.profile?.adventure,id);}
  private adventureSite(){return this.stage===OPEN_WORLD_STAGE&&!this.activeVault?this.adventures?.get(this.openRegion??this.currentStage().theme??'forest'):undefined;}
  private rideSafe(x:number,z:number){
    if(inVillage(x,z)){
      const h=villageFloor(x,z);
      const flying=this.mounted==='dragon'&&this.profile.village.bond>0;
      if(this.village?.blocked(this.profile.village,x,z,flying?this.rideHeight-1:h,.52))return false;
      if(x< -98.5)return this.mounted?flying&&skyFlight(x,z,this.profile.village.bond,this.rideHeight):h>=5;
      return h===0;
    }
    const site=this.activeExpedition();
    if(site&&caveBlocked(site.plan,true,x,z))return false;
    const h=this.heightAt(x,z);return h>=-.12&&inOverworld(x,z,.65)&&[[0,0],[-.35,0],[.35,0],[0,-.35],[0,.35]].every(([dx,dz])=>!this.wallBlocked(x+dx,z+dz,this.heightAt(x+dx,z+dz)));}
  private stopMount(){
    if(!this.mounted)return;
    const model=this.mountModels.get(this.mounted);if(model)model.root.visible=false;
    this.mounted=undefined;this.rideHeight=1;this.grounded=true;this.vy=0;this.velX=this.velZ=0;
    this.player.position.y=this.heightAt(this.player.position.x,this.player.position.z);this.orbitSnap=true;
  }
  public toggleMount(){
    if(this.paused||this.stage!==OPEN_WORLD_STAGE||this.activeVault||this.diving)return;
    if(this.mounted){
      const {x,z}=this.player.position;
      if(inVillage(x,z)&&(villageFloor(x,z)<0||this.village?.blocked(this.profile.village,x,z,villageFloor(x,z),.52))){
        this.toast('Fly over clear ground on an island or in Hearthvale to land.');return;
      }
      this.stopMount();this.toast('Safely dismounted.');this.emitHud(true);return;
    }
    const p=this.player.position;if(!this.grounded||!this.rideSafe(p.x,p.z)||this.bossAwake&&!this.bossDefeated){this.toast('Mount on clear dry ground away from an active guardian.');return;}
    const s=this.adventureSave(),id=s.selected;if(!s.mounts.includes(id))return;
    if(p.x<-98.5&&id!=='dragon'){this.toast('Select your dragon to leave the islands.');return;}
    let model=this.mountModels.get(id);if(!model){model=new MountModel(this.worldArt,this.player,id);this.mountModels.set(id,model);
      if(id==='dragon')this.crown=crownDragon(this.worldArt,model.root);
    }
    if(id==='dragon')this.crown?.(dragonStage(this.profile.village.bond));
    this.bufferedAttack=null;this.mounted=id;model.root.visible=true;p.y=this.heightAt(p.x,p.z)+1;
    this.rideHeight=p.x< -98.5?p.y:1;
    this.sneaking=false;this.dodgeTime=0;this.pendingImpact=undefined;this.strike=0;this.jumpQueued=false;this.vy=0;this.toast((id==='dragon'&&this.profile.village.bond?dragonNames[dragonStage(this.profile.village.bond)]:MOUNTS.find(m=>m.id===id)!.name)+' mounted. Space ascend · Z descend · M dismount.');this.emitHud(true);
  }
  public toggleAdventure(){
    if(this.loadingStage||this.graphicsLost)return;
    if(this.adventurePanel){this.adventurePanel=false;this.paused=false;this.clearInput();this.emitHud(true);return;}
    if(this.paused||this.overlayVisible||this.shopVisible||this.wardrobeVisible||this.storyScene||this.mounted)return;
    this.adventurePanel=true;this.paused=true;this.clearInput();this.emitHud(true);
  }
  public adventureCommand(kind:string,id:string){
    if(!this.adventurePanel)return;
    const s=this.adventureSave(),near=!!this.adventureSite()?.hud(this.player.position,this.time).shopNear;
    let ok=false;const before=this.maxHealth();
    if(kind==='track'&&this.adventureSite()&&['village','sky','rescue'].includes(id)){
      this.toggleAdventure();this.trackQuest(id);return;
    }
    if(kind==='shape'&&this.villageAction()?.forge){
      const result=shape(this.profile,id);
      if(result.equip){this.updateWardrobe('weapon',result.equip);saveProfile(this.profile);this.sound('reward');}
      this.toast(result.message);this.emitHud(true);return;
    }
    if(kind==='equip'&&legendary(id)&&this.profile.village.legends.includes(id)){this.updateWardrobe('weapon',id);ok=true;}
    if(kind==='learn')ok=learn(s,id as SkillId,this.profile.xp);
    if(kind==='forge'&&near)ok=forgeWeapon(s,id);
    if(kind==='equip'&&isForgeWeapon(id)&&s.forged.includes(id)){this.updateWardrobe('weapon',id);ok=true;}
    if(kind==='craft'&&near)ok=this.allowedOption('weapon',this.wardrobe.weapon)&&craft(s,this.wardrobe.weapon);
    if((kind==='buy'||kind==='sell')&&near){const n=trade(s,this.profile.coins,kind,id as Resource,reputation(this.profile,this.openRegion??'forest').price);if(n!==undefined){this.profile.coins=n;ok=true;}}
    if(kind==='mount'&&near){const n=buyMount(s,id as MountId,this.profile.coins);if(n!==undefined){this.profile.coins=n;ok=true;}}
    if(kind==='select'&&s.mounts.includes(id as MountId)){s.selected=id as MountId;ok=true;}
    if(kind==='brew'&&near&&s.materials.herb>=2&&s.potions<99){s.materials.herb-=2;s.potions++;ok=true;}
    if(kind==='heal'&&s.potions>0&&this.health<this.maxHealth()){s.potions--;this.health=Math.min(this.maxHealth(),this.health+2);ok=true;}
    if(ok){this.sound('reward');if(this.maxHealth()>before)this.health+=this.maxHealth()-before;saveProfile(this.profile);this.toast('Adventure journal updated.');}
    else this.toast('Requirements not met. Check materials, points or trader distance.');
    this.emitHud(true);
  }
  private adventureInteract(){
    const site=this.adventureSite();if(!site||this.mounted||this.diving)return false;
    const r=site.action(this.player.position,this.time);if(!r)return false;
    if(r.kind==='shop'){this.toggleAdventure();return true;}
    const s=this.adventureSave();
    if(r.kind==='gather'&&gather(s,site.plan.theme+':'+r.index,site.types[r.index])){this.sound('step',1.28);this.toast('Gathered '+site.types[r.index]);saveProfile(this.profile);}
    if(r.kind==='event'&&site.run){if(site.run.done.length===3){const reward=EVENT_TYPES[site.run.kind].reward;this.profile.coins+=reward;this.profile.xp+=30;s.events++;site.run=undefined;site.nextEvent=this.time+45;saveProfile(this.profile);this.toast('World event complete! +'+reward+' coins · +30 XP');}else this.toast('Event item recovered '+site.run.done.length+'/3');}
    site.update(s,this.player.position,this.time);this.emitHud(true);return true;
  }
  private adventureTick(){
    if(this.stage===OPEN_WORLD_STAGE&&!this.activeVault){
      const p=this.player.position;
      this.village?.tick(p,this.profile.village,this.time,Date.now(),!!this.mounted);
      if(inVillage(p.x,p.z)&&this.tracked==='auto'&&!this.profile.village.parcel)this.tracked='village';
      const quiet=!!this.mounted||this.diving||this.bossAwake&&!this.bossDefeated||inVillage(p.x,p.z)||!!this.activeExpedition()?.cutaway;
      const msg=this.camp()?.tick(p,this.time,quiet,e=>{this.nav.delete(e.g);this.impulses.delete(e.g);});
      if(msg){this.toast(msg);if(this.tracked==='auto')this.tracked='rescue';}
    }
    const site=this.adventureSite();if(site)site.update(this.adventureSave(),this.player.position,this.time);
    if(this.mounted)this.mountModels.get(this.mounted)?.tick(this.time,Math.hypot(this.velX,this.velZ),this.rideHeight>1.15);
  }
  private adventureHud(){
    const site=this.adventureSite();if(!site)return undefined;
    const p=this.player.position,h=site.hud(p,this.time);
    return {...h,mount:this.mounted,altitude:inVillage(p.x,p.z)?this.rideHeight:Math.max(0,this.rideHeight-1),action:this.mounted?'':h.action};
  }
  private discoveries=new Map<Biome,RegionDiscovery>();
  private vaultCache=new Map<Biome,{room:VaultRoom;boss:BossFight}>();
  private activeVault?:{room:VaultRoom;boss:BossFight;previous:StageEntry;returnPos:T.Vector3};
  private diving=false;
  private air=0;
  private discoverySave(){return this.profile.discovery??=emptyDiscovery();}
  private ability(id:Ability){return abilityUnlocked(this.profile?.discovery,id);}
  private get airMax(){return this.ability('diver')?32:16;}
  public toggleDive(){
    if(this.paused||this.stage!==OPEN_WORLD_STAGE||this.activeVault||this.mounted)return;
    if(this.diving){this.surfaceDive('Surfaced safely.');this.emitHud(true);return;}
    const p=this.player.position;
    if(traversalAt(p.x,p.z)!=='swim'||overworldHeight(p.x,p.z)>-1.8||p.y>SWIM_SITE.water+.2){this.toast('Swim toward the deep centre of Coral Coast’s pool first.');return;}
    this.diving=true;this.air=this.airMax;this.orbitSnap=true;this.grounded=true;this.vy=0;this.dodgeTime=0;this.pendingImpact=undefined;this.strike=0;
    p.y=Math.max(overworldHeight(p.x,p.z)+.20,-2.23);this.toast('Dive! Collect pearls before your air runs out.');this.emitHud(true);
  }
  private surfaceDive(message?:string){
    if(!this.diving)return;this.diving=false;this.air=0;this.orbitSnap=true;this.player.position.y=SWIM_SITE.water-.19;this.vy=0;this.grounded=true;
    if(message)this.toast(message);
  }
  private discoveryTick(dt:number){
    if(this.stage!==OPEN_WORLD_STAGE)return;
    const save=this.discoverySave();
    if(this.activeVault){
      const {room,boss}=this.activeVault;room.tick(this.player.position,this.time,dt);
      if(room.state.solved&&!this.currentStage().fight){this.currentStage().fight=boss;this.resetFight();this.toast('Seal opened! A secret guardian awaits.');this.emitHud(true);}
      return;
    }
    const site=this.discoveries.get(this.openRegion??this.currentStage().theme??'forest');
    if(site&&site.update(save,this.player.position,this.time,dt,this.diving)&&markDiscovery(save,'missions',site.theme)){
      this.profile.xp+=20;saveProfile(this.profile);this.toast('Side mission complete! Follow the map to the treasure. +20 XP');this.emitHud(true);
    }
  }
  private discoveryInteract(){
    if(this.stage!==OPEN_WORLD_STAGE)return false;
    if(this.activeVault){
      const result=this.activeVault.room.action(this.player.position,this.time);
      if(result?.exit)this.leaveVault();else if(result){this.toast(result.message);this.discoveryTick(0);this.emitHud(true);}else this.toast('Approach a rune pedestal or the exit arch.');
      return true;
    }
    const site=this.discoveries.get(this.openRegion??this.currentStage().theme??'forest'),save=this.discoverySave();
    if(!site)return false;
    const result=site.action(save,this.player.position,this.time,this.diving);
    if(!result)return false;
    if(result.kind==='map'&&markDiscovery(save,'maps',site.theme)){this.toast('Treasure map found: '+site.spec.title);saveProfile(this.profile);}
    else if(result.kind==='task')this.toast(result.message??'Recorded');
    else if(result.kind==='treasure'&&markDiscovery(save,'treasures',site.theme)){this.profile.coins+=site.spec.reward;this.profile.xp+=15;saveProfile(this.profile);this.toast('Hidden treasure! +'+site.spec.reward+' coins · vault unlocked.');}
    else if(result.kind==='vault'){this.enterVault(site.theme);return true;}
    this.discoveryTick(0);this.emitHud(true);return true;
  }
  private enterVault(theme:Biome){
    if(this.activeVault||!this.discoverySave().treasures.includes(theme))return;
    this.surfaceDive();
    let cached=this.vaultCache.get(theme);
    if(!cached){
      const room=new VaultRoom(this.worldArt,this.scene,theme),spec=DISCOVERY[theme],palette=ENVIRONMENT[theme];
      const boss=this.newGuardian(room.root,{name:spec.vault,theme,sky:palette.sky,water:palette.sea,top:palette.top,base:palette.rock,accent:palette.accent,path:[],goal:'Solve the gate and defeat the secret guardian.',boss:[spec.boss,12+REGION_PLANS.findIndex(p=>p.theme===theme)%5]},room.arena,this.worldArt.mat(palette.rock),this.worldArt.mat(palette.accent),this.worldArt.mat(palette.top));
      cached={room,boss};this.vaultCache.set(theme,cached);
    }
    const {room,boss}=cached;Object.assign(room.state,freshPuzzle());room.tick(new T.Vector3(...room.spawn),this.time,0);
    const previous=this.currentStage();previous.world!.visible=false;room.root.visible=true;
    this.activeVault={room,boss,previous,returnPos:this.player.position.clone()};
    this.stageInfo[OPEN_WORLD_STAGE]={name:room.spec.vault,world:room.root,coins:[],enemies:[],powerups:[],hazards:[],spawn:room.spawn,theme,sky:previous.sky,water:previous.water,goal:'Solve the runic seal and battle the secret guardian.'};
    boss.g.visible=false;this.bossAwake=false;this.bossDefeated=false;this.bossStunned=false;this.deathTime=0;
    this.clearOrbs();this.debris.clear();this.impulses.clear();this.nav.clear();this.bossReveal?.hide();this.shot=null;this.player.position.set(...room.spawn);this.velX=this.velZ=this.vy=0;this.grounded=true;this.jumps=0;this.orbitSnap=true;this.pendingImpact=undefined;this.strike=0;
    this.health=this.maxHealth();this.toast('Entered '+room.spec.vault);this.emitHud(true);
  }
  private leaveVault(notify=true){
    const active=this.activeVault;if(!active)return;
    active.room.root.visible=false;this.stageInfo[OPEN_WORLD_STAGE]=active.previous;active.previous.world!.visible=true;this.activeVault=undefined;
    this.clearOrbs();this.debris.clear();this.impulses.clear();this.nav.clear();this.bossReveal?.hide();this.deathTime=0;this.shot=null;
    this.player.position.copy(active.returnPos);this.velX=this.velZ=this.vy=0;this.grounded=true;this.jumps=0;this.orbitSnap=true;this.pendingImpact=undefined;this.strike=0;
    this.openRegion=undefined;this.syncOverworld(true);if(notify){this.toast('Back in the kingdom.');this.emitHud(true);}
  }
  private overworld?:OverworldMap;
  private overworldFights=new Map<Biome,BossFight>();
  private openRegion?:Biome;

  private keys: Record<string, boolean> = {};
  private jumpQueued = false;
  private attackQueued = false;
  private dodgeQueued = false;
  private paused = false;
  private won = false;
  private muted = false;
  private score = 0;
  private reefScore = 0;
  private extraScore = 0;
  private vy = 0;
  private grounded = true;
  private time = 0;
  private stage = 1;
  private health = 3;
  private bossHP = 5;
  private bossDefeated = false;
  private bossAwake = false;
  private bossStunned = false;
  private bossPhaseText = 'Approaching';
  private dodgeCooldown = 0;
  private dodgeTime = 0;
  private dodgeX = 0;
  private dodgeZ = 0;
  private checkpoint = 0;
  private immunity = 0;
  private strike = 0;
  private walkPhase = 0;
  private walkBlend = 0;
  private velX = 0;
  private velZ = 0;
  private landSpring = 0;
  private speedTime = 0;
  private shieldTime = 0;
  private powerTime = 0;
  private mobileX = 0;
  private mobileZ = 0;
  private menuMode: MenuMode = 'menu';
  private resumeAfterWardrobe = false;
  private shopResume = false;
  private storyMode = true;
  private wardrobeVisible = false;
  private shopVisible = false;
  private overlayVisible = false;
  private modalIcon = '🌱';
  private modalTitle = 'Claytopia Adventure';
  private modalText = '';
  private resumeLabel = 'Keep exploring';
  private newGameLabel = 'Free play';
  private toastMessage = '';
  private toastVisible = false;
  private errorMessage = '';

  private wideView = false;
  private orbitYaw = 0;
  private orbitYawTarget = 0;
  private orbitPitch = 0.48;
  private orbitPitchTarget = 0.48;
  private orbitDistance = 8.3;
  private orbitZoom = 8.3;
  private orbitSnap = true;
  private cameraShake = 0;
  private cinema: CinemaRenderer|null=null;
  private heroMotion!:HeroMotion;
  private elbows:T.Group[]=[];
  private knees:T.Group[]=[];
  private bootsRig:T.Group[]=[];
  private heroEyes:T.Group[]=[];
  private heroBrows:T.Object3D[]=[];
  private heroMouth!:T.Object3D;
  private scarfTail!:T.Object3D;
  private heroSculpts:T.BufferGeometry[]=[];
  private attackLength=.4;
  private attackType=0;
  private attackSerial=0;
  private hitMotion=0;
  private pendingImpact?:{kind:number;combo:number;sneak:boolean};
  private locomotion?:'climb'|'swim';
  private enemyMovement=new WeakMap<T.Group,{phase:number;speed:number}>();
  private storyScene?:StoryScene;
  private storyWasPaused=false;
  private storyClock=0;
  private storyGuide?:T.Vector3;
  private showStory(scene:StoryScene,guide?:T.Vector3,once=false){
    this.profile.storySeen??=[];
    if(once&&this.profile.storySeen.includes(scene.id))return;
    if(this.storyScene)return;
    const speaker=HEROES.find(h=>h.id===this.wardrobe?.hero)?.name.split(' ')[0]??'Pip';
    if(speaker!=='Pip')scene={...scene,beats:scene.beats.map(b=>b.focus==='hero'?{...b,speaker}:b)};
    this.storyWasPaused=this.paused;this.storyScene=scene;this.storyClock=0;this.storyGuide=guide;
    this.paused=true;this.shot=null;this.mobileX=this.mobileZ=0;this.velX=this.velZ=0;this.pendingImpact=undefined;this.strike=0;
    this.jumpQueued=this.dodgeQueued=this.attackQueued=this.heavyQueued=this.specialQueued=false;
    this.clearInput();
    this.audio?.speak(scene,this.wardrobe?.speech??90);
    this.emitHud(true);
  }
  public advanceStory(skip=false){
    if(!this.storyScene)return;
    const next=skip?null:nextStory(this.storyScene);
    if(next){this.storyScene=next;this.storyClock=0;}
    else{const id=this.storyScene.id;if(!id.startsWith('guide:')){this.profile.storySeen??=[];if(!this.profile.storySeen.includes(id)){this.profile.storySeen.push(id);saveProfile(this.profile);}}
      this.studioHero?.face();
      if(this.storyGuide)this.activeExpedition()?.endPresentation();this.storyScene=undefined;this.storyGuide=undefined;this.paused=this.storyWasPaused;this.orbitSnap=true;}
    this.audio?.speak(this.storyScene,this.wardrobe?.speech??90);
    this.emitHud(true);
  }
  private finale?:{kind:Finale;age:number;length:number;angle:number};
  private finisher=0;
  private hitPoint=new T.Vector3();
  private startFinish(point:T.Vector3){
    if(this.reducedMotion||this.challengeMode==='trial'||this.finale||this.finisher>0)return;
    this.finisher=slowWindow;this.hitPoint.copy(point);this.hitPoint.y+=.9;
  }
  private outcome(kind:Finale){
    if(this.reducedMotion||this.storyScene||this.finale)return;
    this.shot=null;this.clearInput();this.paused=true;
    // Cut to a clear arc. Interpolating straight through the hero on a reverse shot hides the face.
    const center=this.player.position.clone();center.y+=1.28;
    let angle=this.player.rotation.y,best=-1;
    const desired=center.clone(),safe=center.clone();
    for(const offset of [0,.63,-.63,1.25,-1.25,2,-2,Math.PI]){
      const candidate=this.player.rotation.y+offset;
      let room=Infinity;
      for(const sweep of [-.37,0,.37]){
        desired.set(center.x+Math.sin(candidate+sweep)*5.8,center.y+.68,center.z+Math.cos(candidate+sweep)*5.8);
        clipCamera(center,desired,(x,y,z)=>this.cameraBlocked(x,y,z),safe);
        room=Math.min(room,safe.distanceTo(center));
      }
      if(room>best){best=room;angle=candidate;}
      if(room>5.6)break;
    }
    this.orbitSnap=true;
    this.finale={kind,age:0,length:kind==='victory'?1.85:1.25,angle};
    this.body.visible=true;
    if(kind==='victory')this.burst(this.player.position.clone().add(new T.Vector3(0,1.4,0)),'gold');
    else this.sound('hurt',.68);
  }
  public endFinale(){
    const f=this.finale;if(!f)return;
    this.finale=undefined;this.finisher=0;this.orbitSnap=true;
    this.body.rotation.x=0;this.body.position.y=0;
    if(f.kind==='retry'){
      this.health=this.maxHealth();this.paused=false;this.respawn();this.toast('Try again! Your hearts are restored.');
    }
    this.emitHud(true);
  }
  private shot:{kind:'intro'|'crossing'|'boss'|'transform';remaining:number;duration:number}|null=null;
  private deathTime=0;
  private reducedMotion=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private controls?:ReturnType<typeof bindControls>;
  private graphicsLost=false;
  private loadingStage=false;
  private pauseAfterLoad=false;
  private journalVisible=false;
  private playing(){
    return !(this.paused||this.won||this.overlayVisible||this.shopVisible||this.wardrobeVisible||
      this.storyScene||this.adventurePanel||this.journalVisible||this.graphicsLost||this.loadingStage);
  }
  private clearInput(){
    this.controls?.stopDrag();
    for(const key in this.keys)this.keys[key]=false;
    this.mobileX=this.mobileZ=0;
    this.jumpQueued=this.attackQueued=this.heavyQueued=this.specialQueued=this.dodgeQueued=false;
    this.bufferedAttack=null;this.guardAt=-Infinity;
  }
  private suspendPlay(){
    this.audio?.quiet();
    this.clearInput();
    if(this.loadingStage)this.pauseAfterLoad=true;
    else if(!this.paused)this.pause();
    this.rememberWorldPosition(true);
  }
  private cancelOverlay(){
    if(this.loadingStage||this.graphicsLost)return;
    if(this.finale)this.endFinale();
    else if(this.shopVisible)this.closeShop();
    else if(this.wardrobeVisible)this.hideWardrobe();
    else if(this.adventurePanel)this.toggleAdventure();
    else if(this.journalVisible)this.toggleJournal();
    else if(this.storyScene)this.advanceStory(true);
    else this.pause();
  }
  public toggleJournal(){
    if(!this.journalVisible&&(!this.playing()||this.stage!==OPEN_WORLD_STAGE))return;
    this.journalVisible=!this.journalVisible;
    this.paused=this.journalVisible;
    this.clearInput();this.emitHud(true);
  }


  private battleState = {
    phase: 'approach' as 'approach' | 'windup' | 'attack' | 'stunned',
    elapsed: 0,
    round: 0,
    move: 'fan' as BossMove,
    targetX:0,targetZ:0,fired:0,
    heading: 0,
    hit: false,
  };

  private wardrobe: WardrobeState = { ...DEFAULT_WARDROBE };
  private completed = new Set<number>();
  private profile:ExplorerProfile=loadProfile();
  private challengeMode:ChallengeMode='story';
  private challengeElapsed=0;
  private runCount=0;
  private survivalWave=1;
  private rushIndex=0;
  private readonly rushStages=[6,8,30,40,50,60,70,80,90,100];
  private heroSkin!:T.MeshStandardMaterial;
  private suits=new Map<string,T.Object3D>();
  private heroVariants:Record<string,T.Group>={};
  private petCast=new Map<string,T.Object3D>();
  private petModel!:T.Group;
  private petColor!:T.MeshStandardMaterial;
  private petTimer=0;
  private jumps=0;
  private heavyQueued=false;
  private specialQueued=false;
  private specialCooldown=0;
  private attackBonus=0;
  private blockCooldown=0;
  private treasureItems:T.Group[]=[];
  private treasures=0;
  private storeState: StoreState = {
    ...INITIAL_STORE_STATE,
    items: { ...INITIAL_STORE_STATE.items },
  };
  private storeSynced = false;

  private readonly target = new T.Vector3();
  private readonly look = new T.Vector3();
  private readonly desired = new T.Vector3();
  private readonly focus = new T.Vector3();

  private cleanupFns: Array<() => void> = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks, studioAssets?:StudioAssets) {
    this.container = container;
    this.callbacks = callbacks;
    this.compatibilityMode =
      new URLSearchParams(window.location.search).get('compat') === '1';

    try {
      this.renderer = new T.WebGLRenderer({
        antialias: !this.compatibilityMode && !this.budget.mobile,
        powerPreference: this.compatibilityMode ? 'low-power' : 'default',
      });
    } catch (e) {
      const msg =
        'This game needs WebGL. Enable hardware acceleration or try another browser.';
      this.errorMessage = msg;
      this.callbacks.onError(msg);
      window.ClayStore?.graphicsFailed?.();
      throw e;
    }

    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = !this.compatibilityMode;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    this.cleanupFns.push(watchGraphics(this.renderer.domElement,{
      lost:()=>{
        this.graphicsLost=true;
        this.suspendPlay();
        this.errorMessage='Graphics interrupted. Trying to reconnect…';
        this.callbacks.onError(this.errorMessage);
      },
      restored:()=>{
        this.renderer.resetState();
        this.resize();
        this.graphicsLost=false;
        this.prev=performance.now();this.orbitSnap=true;
        this.errorMessage='';this.callbacks.onError('');this.emitHud(true);
      },
      fallback:()=>{
        const url=compatibilityUrl(window.location.href);
        if(url){
          this.errorMessage='Restarting in compatibility mode…';
          this.callbacks.onError(this.errorMessage);
          window.location.replace(url);
        }else{
          this.errorMessage='Graphics unavailable. Reload to try again.';
          this.callbacks.onError(this.errorMessage);
          window.ClayStore?.graphicsFailed?.();
        }
      }
    }));

    this.scene = new T.Scene();
    this.chips=new ImpactArt(this.scene);
    this.scene.background = new T.Color(0xbce7ea);
    this.scene.fog = new T.FogExp2(0xbce7ea, 0.013);
    this.camera = new T.PerspectiveCamera(
      41,
      window.innerWidth / window.innerHeight,
      0.1,
      180,
    );
    this.camera.position.set(0, 19, 29);

    this.initStorage();
    this.initLightsAndMaterials();
    if(studioAssets)this.studio=new StudioArt(studioAssets);
    this.worldArt=new WorldArt(c=>this.mat(c,.055),this.compatibilityMode,this.studio);
    this.initWorlds();
    // Preserve already-earned boss milestones on pre-3.2 saves.
    const guide=this.profile.guide,before=guide.seals.length;
    for(const theme of [...this.profile.openWorld.bosses,...this.profile.discovery?.vaults??[]])unlockSeal(guide,theme);
    for(const index of this.completed){
      const info=this.stageInfo[index];
      if(info?.theme&&(index===2||index===4||info.boss))unlockSeal(guide,info.theme);
    }
    if(guide.seals.length!==before)saveProfile(this.profile);
    this.initAtmosphere();
    this.climate=new WorldClimate(this.scene,this.keyLight,this.rimLight,this.ambientLight,this.renderer,t=>this.worldArt.environment.sky(t));
    this.applyBiomeLook('forest');
    this.initBindings();
    this.applyWardrobe();
    this.mainMenu();
    this.callbacks.onStoreChange({ ...this.storeState });
    this.emitHud(true);
    this.rafId = window.requestAnimationFrame(this.frame);
  }

  private initAtmosphere(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
    const cx=canvas.getContext('2d')!;const radial=cx.createRadialGradient(16,16,0,16,16,16);
    radial.addColorStop(0,'rgba(255,255,255,.95)');radial.addColorStop(.28,'rgba(255,255,255,.65)');radial.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=radial;cx.fillRect(0,0,32,32);
    const map=new T.CanvasTexture(canvas),geo=new T.BufferGeometry();
    const count=this.compatibilityMode?36:90,positions=new Float32Array(count*3);
    for(let n=0;n<count;n++){positions[n*3]=this.range(-24,24);positions[n*3+1]=this.range(.3,13);positions[n*3+2]=this.range(-25,25);}
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    this.atmosphere=new T.Points(geo,new T.PointsMaterial({color:0xffffff,map,size:.18,transparent:true,opacity:.72,depthWrite:false,blending:T.NormalBlending}));
    this.atmosphere.frustumCulled=false;this.scene.add(this.atmosphere);
  }
  private updateAtmosphere(dt:number){
    const theme=this.currentStage().theme||'forest',a=this.atmosphere.geometry.attributes.position;
    const falling=theme==='ice'||theme==='sky',rise=theme==='lava'||theme==='ocean'||theme==='haunted';
    for(let i=0;i<a.count;i++){
      let x=a.getX(i)+dt*(.28+Math.sin(i+this.time*.45)*.25),y=a.getY(i)+dt*(falling?-.55:rise?.7:.04*Math.sin(i+this.time)),z=a.getZ(i);
      if(y>13)y=.35;if(y<.3)y=13;if(x>24)x=-24;
      a.setXYZ(i,x,y,z);
    }a.needsUpdate=true;
  }
  private applyBiomeLook(theme:Biome){
    const art=BIOME_ART[theme],look=ENVIRONMENT[theme];
    this.keyLight.color.setHex(look.key);this.rimLight.color.setHex(look.fill);
    this.ambientLight.groundColor.setHex(art.ground);this.ambientLight.color.setHex(look.fill);
    this.keyLight.intensity=look.sun;this.rimLight.intensity=theme==='haunted'||theme==='space'?1.35:1.05;
    this.ambientLight.intensity=theme==='haunted'||theme==='space'?1.12:1.42;
    (this.scene.fog as T.FogExp2).density=look.fog;
    (this.scene.fog as T.FogExp2).color.setHex(look.horizon);
    if(!this.climate)this.scene.background=this.compatibilityMode?new T.Color(look.horizon):this.worldArt.environment.sky(theme);
    this.renderer.toneMappingExposure=look.exposure;
    this.sea.material.color.setHex(look.sea);
    this.sea.material.roughness=theme==='lava'||theme==='desert'||theme==='space'?.87:theme==='ice'?.42:.35;
    this.seaFlow?.setKind(seaKind(theme));
    const cloudVisible=['forest','ice','sky','candy','castle','desert','prehistoric'].includes(theme);
    this.skyClouds.forEach(g=>g.visible=cloudVisible);
    if(this.atmosphere){
      this.atmosphere.material.color.setHex(theme==='lava'?0xffc267:theme==='haunted'?0xc3f0af:theme==='ocean'?0xa6e9df:theme==='space'?0xcddcff:0xfff2dc);
      this.atmosphere.material.size=theme==='ice'?.24:theme==='space'?.19:.16;
    }
    let outfit=this.biomeOutfits.get(theme);
    if(!outfit){outfit=this.worldArt.outfit(this.body,theme,this.hatMat);this.biomeOutfits.set(theme,outfit);}
    this.biomeOutfits.forEach((o,k)=>o.g.visible=k===theme);
    // Preserve the purchased character silhouette; use the biome backpack on every hero.
    const pip=this.wardrobe.hero==='pip';
    outfit.head.visible=pip;this.basicHat.forEach(o=>o.visible=!pip&&!this.heroVariants[this.wardrobe.hero]?.children[0]?.name.startsWith('Hero_'));
  }

  private rand = (): number => {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  };

  private range = (a: number, b: number): number => a + (b - a) * this.rand();

  private initStorage(): void {
    const saved=readSave('claytopia.wardrobe',isRecord)??{};
    const w=this.wardrobe;
    if(typeof saved.difficulty==='string'&&Object.hasOwn(DIFFICULTIES,saved.difficulty))w.difficulty=saved.difficulty;
    w.haptics=saved.haptics===true;
    if(typeof saved.adaptive==='boolean')w.adaptive=saved.adaptive;
    if(Number.isFinite(saved.volume))w.volume=T.MathUtils.clamp(Math.round(saved.volume),0,100);
    for(const key of ['music','ambience','speech'] as const)if(Number.isFinite(saved[key]))w[key]=T.MathUtils.clamp(Math.round(saved[key]),0,100);
    this.muted=w.muted=saved.muted===true;
    this.audio.setMix(this.muted,w.volume/100);
    if(this.profile.heroes.includes(saved.hero))w.hero=saved.hero;
    if(this.profile.pets.includes(saved.pet))w.pet=saved.pet;
    if(COAT_OPTIONS.some(o=>o.value===saved.coat))w.coat=saved.coat;
    if(HAT_OPTIONS.some(o=>o.value===saved.hat))w.hat=saved.hat;
    if(['scarf','goggles','none'].includes(saved.accessory))w.accessory=saved.accessory;
    if(['cycle','day','dusk','night'].includes(saved.lighting))w.lighting=saved.lighting;
    if(['low','medium','high'].includes(saved.graphics))w.graphics=saved.graphics;
    if(legendary(saved.weapon)?this.profile.village.legends.includes(saved.weapon):isForgeWeapon(saved.weapon)?this.profile.adventure?.forged.includes(saved.weapon):
      WEAPON_OPTIONS.some(o=>o.value===saved.weapon))w.weapon=saved.weapon;
    const legacy=readSave('claytopia.completed',Array.isArray)??[];
    for(const v of [...legacy,...this.profile.completedStages??[]]){
      if(Number.isInteger(v)&&v>=1&&v<=TOTAL_LEVELS)this.completed.add(v);
    }
    this.profile.completedStages=[...this.completed];
  }

  private mat(color: number, b = 0.035): T.MeshStandardMaterial {
    const material=new T.MeshStandardMaterial({
      color,roughness:.78,metalness:0,map:this.pigment,bumpMap:this.bump,
      bumpScale:Math.min(.012,b*.25),envMapIntensity:.3,
    });
    applyClayFinish(material);
    return material;
  }
  private sculpt(p:T.Object3D,m:T.Material,parts:ClayVolume[],detail=34,blend=.055){
    const g=sculptGeometry(parts,this.compatibilityMode?Math.max(20,detail-10):detail,blend,.0045);
    this.heroSculpts.push(g);return this.mesh(g,m,0,0,0,1,1,1,p);
  }

  private mesh<G extends T.BufferGeometry, M extends T.Material>(
    g: G,
    m: M,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    parent: T.Object3D = this.scene,
  ): T.Mesh<G, M> {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  private blob(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    p: T.Object3D = this.scene,
  ): T.Mesh {
    return this.mesh(this.sphere, m, x, y, z, sx, sy, sz, p);
  }

  private disk(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    p: T.Object3D = this.scene,
  ): T.Mesh {
    return this.mesh(this.cyl, m, x, y, z, r, h, r, p);
  }

  private group(
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = this.scene,
  ): T.Group {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  private initLightsAndMaterials(): void {
    const hemi = this.ambientLight=new T.HemisphereLight(0xfff3d4, 0x65778c, 1.22);
    this.scene.add(hemi);
    const sun = this.keyLight=new T.DirectionalLight(0xffe5bd, 2.75);
    sun.position.set(-12, 19, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(
      this.compatibilityMode ? 512 : 2048,
      this.compatibilityMode ? 512 : 2048,
    );
    Object.assign(sun.shadow.camera, {
      left: -24,
      right: 24,
      top: 24,
      bottom: -24,
      near: 1,
      far: 65,
    });
    sun.shadow.bias = -0.0007;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    this.scene.add(sun);this.scene.add(sun.target);
    const fill = this.rimLight=new T.DirectionalLight(0xbdefff, 1.05);
    fill.position.set(12, 9, -15);
    this.scene.add(fill);this.scene.add(fill.target);

    const maps=clayTextures(this.rand,Math.min(this.budget.mobile?2:8,this.renderer.capabilities.getMaxAnisotropy()));
    this.bump=maps.bump;this.pigment=maps.pigment;

    this.grass = this.mat(0x8acb64, 0.065);
    this.grass2 = this.mat(0xb5d975);
    this.soil = this.mat(0xbf8260, 0.07);
    this.sand = this.mat(0xf1ce8a);
    this.leaf = this.mat(0x51a95e);
    this.leaf2 = this.mat(0x79c471);
    this.bark = this.mat(0xa36c4e);
    this.red = this.mat(0xe87860);
    this.pink = this.mat(0xe990a5);
    this.cream = this.mat(0xffebbb);
    this.blue = this.mat(0x6daec8);
    this.white = this.mat(0xfff8df);
    this.dark = this.mat(0x3d3840, 0.005);
    this.yellow = this.mat(0xf7bd44);
    this.orange = this.mat(0xf29145);
    this.stone = this.mat(0x9e9ba3);
    this.violet = this.mat(0xa494cf);
    this.teal = this.mat(0x53a9a0);
    this.hatMat = this.mat(0xe9aa4e);
    this.ice = this.mat(0xc6e7e7);
    this.gold = new T.MeshStandardMaterial({
      color: 0xffc34d,
      roughness: 0.53,
      metalness: 0.12,
      bumpMap: this.bump,
      bumpScale: 0.005,
    });
    this.inset = this.mat(0xf3a62c);
    this.gleam = this.mat(0xffe387);
    this.pickupMaterials = {
      heal: this.mat(0xe97e81),
      speed: this.mat(0xf6c34e),
      shield: this.mat(0x75b4d7),
      power: this.mat(0xb794d7),
    };
    this.warningMat = new T.MeshBasicMaterial({
      color: 0xff774a,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: T.DoubleSide,
    });

    this.sphere = new T.SphereGeometry(1, this.compatibilityMode?20:32, this.compatibilityMode?14:22);
    const arr = this.sphere.attributes.position;
    for (let i = 0; i < arr.count; i++) {
      const x = arr.getX(i);
      const y = arr.getY(i);
      const z = arr.getZ(i);
      const n =
        1 +
        0.018 * Math.sin(x * 5 + y * 4) * Math.sin(z * 6 - y * 5) +
        0.008 * Math.sin(x * 15 + z * 11 + y * 13);
      arr.setXYZ(i, x * n, y * n, z * n);
    }
    this.sphere.computeVertexNormals();
    this.roundedRim = new T.LatheGeometry(
      [
        new T.Vector2(0, -0.24),
        new T.Vector2(0.88, -0.24),
        new T.Vector2(0.97, -0.18),
        new T.Vector2(1, -0.08),
        new T.Vector2(1, 0.1),
        new T.Vector2(0.98, 0.2),
        new T.Vector2(0.94, 0.24),
        new T.Vector2(0, 0.24),
      ],
      96,
    );
    this.cyl = new T.CylinderGeometry(1, 1, 1, 40);
    this.cone = new T.ConeGeometry(1, 1, 40);
    this.torus = new T.TorusGeometry(1, 0.13, 12, 40);
  }

  private tree(
    x: number,
    z: number,
    scale = 1,
    tint: T.Material = this.leaf,
  ): T.Group {
    const g = this.group(x, 0, z);markSolid(g);
    g.scale.setScalar(scale);
    const trunk = this.blob(this.bark, 0, 0.8, 0, 0.32, 1.04, 0.34, g);
    trunk.rotation.z = 0.1;
    this.blob(this.bark, 0.3, 1.35, 0.05, 0.19, 0.65, 0.18, g).rotation.z =
      -0.55;
    this.blob(tint, 0, 2.22, 0, 0.98, 0.98, 0.9, g);
    this.blob(this.leaf2, -0.62, 1.97, 0.13, 0.66, 0.72, 0.63, g);
    this.blob(tint, 0.65, 2.13, 0.07, 0.72, 0.73, 0.73, g);
    this.blob(this.leaf2, 0.14, 2.81, -0.1, 0.6, 0.52, 0.62, g);
    for (let i = 0; i < 4; i++) {
      const fx = this.range(-0.65, 0.65);
      const fy = this.range(1.8, 2.65);
      const fz = this.range(0.64, 0.77);
      this.blob(this.red, fx, fy, fz, 0.145, 0.16, 0.14, g);
      this.blob(this.leaf2, fx + 0.05, fy + 0.15, fz, 0.1, 0.035, 0.065, g)
        .rotation.z = 0.5;
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      const ridge = this.blob(
        this.soil,
        Math.cos(a) * 0.27,
        0.72,
        Math.sin(a) * 0.27,
        0.045,
        0.65,
        0.045,
        g,
      );
      ridge.rotation.z = 0.06;
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.5;
      this.blob(
        tint,
        Math.cos(a) * 0.72,
        2.14 + Math.sin(a * 2) * 0.25,
        Math.sin(a) * 0.67,
        0.42,
        0.38,
        0.42,
        g,
      );
    }
    return g;
  }

  private mushroom(x: number, z: number, s: number, m: T.Material): void {
    const g = this.group(x, 0, z);markSolid(g);
    g.scale.setScalar(s);
    this.blob(this.cream, 0, 0.31, 0, 0.19, 0.43, 0.19, g);
    this.blob(m, 0, 0.68, 0, 0.51, 0.25, 0.49, g);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25;
      this.blob(
        this.cream,
        Math.cos(a) * 0.29,
        0.84,
        Math.sin(a) * 0.29,
        0.095,
        0.035,
        0.085,
        g,
      );
    }
  }

  private flower(x: number, z: number, m: T.Material, s = 1): void {
    const g = this.group(x, 0, z);
    g.scale.setScalar(s);
    this.blob(this.leaf, 0, 0.16, 0, 0.045, 0.19, 0.045, g);
    this.blob(this.leaf, 0.09, 0.12, 0, 0.13, 0.045, 0.08, g).rotation.z = 0.4;
    for (let i = 0; i < 5; i++) {
      const a = (i * 6.28) / 5;
      this.blob(
        m,
        Math.cos(a) * 0.13,
        0.37 + Math.sin(a) * 0.13,
        0,
        0.095,
        0.095,
        0.055,
        g,
      );
    }
    this.blob(this.yellow, 0, 0.37, 0.06, 0.085, 0.085, 0.065, g);
    g.rotation.y = this.range(-0.8, 0.8);
  }

  private makeCoin(
    parent: T.Object3D,
    list: CoinItem[],
    x: number,
    z: number,
    h: number,
  ): T.Group {
    const g = this.group(x, h + 1, z, parent);
    const c = this.mesh(this.cyl, this.gold, 0, 0, 0, 0.42, 0.13, 0.42, g);
    c.rotation.x = Math.PI / 2;
    this.mesh(this.torus, this.gleam, 0, 0, 0.075, 0.32, 0.32, 0.24, g);
    this.mesh(this.torus, this.inset, 0, 0, -0.075, 0.32, 0.32, 0.24, g);
    for (const d of [-1, 1]) {
      this.blob(this.gleam, 0, 0, d * 0.08, 0.09, 0.23, 0.025, g);
      this.blob(this.gleam, 0.09, 0.1, d * 0.08, 0.12, 0.045, 0.025, g);
    }
    list.push({ g, y: h + 1, collected: false });
    return g;
  }

  private roundMesa(
    parent: T.Object3D,
    list: PlatformFloor[],
    x: number,
    z: number,
    r: number,
    h: number,
    top: T.Material,
    base: T.Material,
    rz = r,
  ): T.Group {
    const g = this.group(x, h, z, parent);
    this.mesh(
      this.roundedRim,
      base,
      0,
      -(h + 0.55) / 2 - 0.16,
      0,
      r * 0.98,
      (h + 0.55) / 0.48,
      rz * 0.98,
      g,
    );
    this.mesh(this.roundedRim, top, 0, -0.24, 0, r, 1, rz, g);
    this.blob(base, 0, -0.45, 0, r * 1.005, 0.16, rz * 1.005, g);
    list.push({ x, z, r, rz, h });
    return g;
  }

  private finishArch(
    parent: T.Object3D,
    x: number,
    z: number,
    h: number,
    color: T.Material,
  ): ExitArch {
    const g = this.group(x, h, z, parent);
    for (const u of [-1.0, 1.0]) {
      this.blob(color, u, 0.85, 0, 0.25, 0.87, 0.3, g);
      this.blob(this.cream, u, 1.69, 0, 0.32, 0.22, 0.32, g);
    }
    this.mesh(this.torus, color, 0, 1.35, 0, 1.08, 1.08, 0.8, g);
    const ring = this.mesh(
      this.torus,
      this.yellow,
      0,
      0.95,
      0.05,
      0.79,
      0.79,
      0.6,
      g,
    );
    ring.visible = false;
    for (let i = 0; i < 4; i++) {
      this.blob(this.yellow, (i - 1.5) * 0.29, 2.15, 0.05, 0.11, 0.09, 0.09, g);
    }
    return { g, ring, x, z, h };
  }

  private groundRing(
    parent: T.Object3D,
    r: number,
    color: T.Material = this.warningMat,
  ): T.Mesh {
    const o = this.mesh(
      new T.RingGeometry(r * 0.93, r, 64),
      color,
      0,
      0.045,
      0,
      1,
      1,
      1,
      parent,
    );
    o.rotation.x = -Math.PI / 2;
    o.castShadow = false;
    o.visible = false;
    return o;
  }

  private batchStatic(root:T.Object3D,excluded:Set<T.Object3D>){
    this.worldArt.environment.animated(root).forEach(o=>excluded.add(o));
    batchScenery(root,excluded);
  }

  private initWorlds(): void {
    this.sea = new T.Mesh(
      new T.PlaneGeometry(500, 500),
      new T.MeshStandardMaterial({
        color: 0x68bec4,
        roughness: 0.58,
        bumpMap: this.bump,
        bumpScale: 0.003,
      }),
    );
    this.seaFlow=applyFlowFinish(this.sea.material,'water');
    this.sea.rotation.x = -Math.PI / 2;
    this.sea.position.y = -1.05;
    this.sea.receiveShadow = true;
    this.scene.add(this.sea);

    // Stage 1: Golden Sprout Meadow
    const makeIsland = (x: number, z: number, r: number, rz: number, h = 0) => {
      this.mesh(
        this.roundedRim,
        this.soil,
        x,
        -0.62 + h,
        z,
        r * 0.99,
        1.55,
        rz * 0.99,
      );
      const g = this.mesh(this.roundedRim, this.grass, x, h - 0.24, z, r, 1, rz);
      this.blob(this.sand, x, h - 0.49, z, r * 1.015, 0.19, rz * 1.012);
      return g;
    };
    makeIsland(0, 0, 12.4, 12.1);

    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const r = this.range(15, 42);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const rad = this.range(1.4, 3.5);
      this.blob(this.sand, x, -1, z, rad, 0.28, rad * 0.7);
      this.blob(this.grass2, x, -0.84, z, rad * 0.93, 0.27, rad * 0.65);
      if (i % 2 === 0) {
        this.blob(this.leaf, x, 0.2, z, 0.85, 1.4, 0.85);
        this.blob(this.leaf2, x + 0.5, 0.1, z, 0.8, 1.05, 0.7);
      }
    }
    const waveMat = new T.MeshStandardMaterial({
      color: 0xc3e9df,
      roughness: 0.8,
    });
    for (let i = 0; i < 36; i++) {
      const a = this.range(0, Math.PI * 2);
      const r = this.range(13.5, 38);
      const wave = this.blob(
        waveMat,
        Math.cos(a) * r,
        -1.025,
        Math.sin(a) * r,
        this.range(0.4, 1.5),
        0.025,
        0.045,
      );
      wave.castShadow = false;
      wave.rotation.y = this.range(-0.6, 0.6);
    }

    const addPlatform = (
      x: number,
      z: number,
      r: number,
      h: number,
      m: T.Material = this.grass2,
    ) => {
      this.mesh(
        this.roundedRim,
        this.soil,
        x,
        h * 0.4 - 0.03,
        z,
        r * 0.98,
        (h + 0.2) / 0.48,
        r * 0.98,
      );
      this.disk(m, x, h - 0.15, z, r, 0.3);
      this.blob(m, x, h - 0.2, z, r * 1.025, 0.21, r * 1.025);
      this.platforms.push({ x, z, r, h });
    };
    addPlatform(4.7, 2.5, 1.65, 0.85);
    addPlatform(6.8, -0.35, 1.45, 1.65);
    addPlatform(4.5, -3, 1.55, 2.45);
    addPlatform(1.8, -4.8, 1.4, 1.65);
    addPlatform(-5, -2.4, 1.7, 0.8);
    addPlatform(-6.8, -5.3, 1.4, 1.6);

    const avoid = (x: number, z: number) =>
      this.platforms.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.7);

    for (const [x, z, s] of [
      [-9, 4, 1.05],
      [-10.1, 0.1, 0.92],
      [-8.5, -4.1, 0.9],
      [-4.8, -8.7, 1.08],
      [6.6, -8.3, 1.18],
      [9.4, -4.7, 0.9],
      [10, 2.5, 0.95],
      [8, 7.4, 1.0],
      [-5.9, 8.1, 0.9],
      [1.2, -10.4, 0.7],
    ]) {
      this.tree(x, z, s);
    }
    for (let i = 0; i < 25; i++) {
      const a = this.range(0, 6.28);
      const r = this.range(8, 11.2);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!avoid(x, z)) {
        this.mushroom(x, z, this.range(0.55, 1.1), i % 2 ? this.red : this.violet);
      }
    }
    for (let i = 0; i < 91; i++) {
      const x = this.range(-11, 11);
      const z = this.range(-11, 11);
      if (x * x + z * z > 120 || avoid(x, z) || Math.abs(x) < 1.7) continue;
      const palette = [this.pink, this.cream, this.violet, this.red];
      this.flower(x, z, palette[i % 4], this.range(0.6, 1.25));
    }
    for (let i = 0; i < 65; i++) {
      const a = this.rand() * 6.28;
      const r = this.range(9.8, 11.9);
      this.blob(
        i % 2 ? this.stone : this.sand,
        Math.cos(a) * r,
        0.03,
        Math.sin(a) * r,
        this.range(0.12, 0.36),
        this.range(0.065, 0.13),
        this.range(0.15, 0.35),
      );
    }
    for (let i = 0; i < 15; i++) {
      const z = 8.8 - i * 1.12;
      const x = Math.sin(z * 0.43) * 0.45;
      this.blob(this.sand, x, 0.015, z, 0.66, 0.055, 0.42).rotation.y =
        this.range(-0.45, 0.45);
    }

    // Cottage
    const house = this.group(-5, 0, 2.9);markSolid(house);
    this.blob(this.cream, 0, 0.77, 0, 1.22, 0.98, 1.03, house);
    this.mesh(this.cone, this.red, 0, 1.85, 0, 1.53, 1.4, 1.35, house);
    this.blob(this.red, 0, 1.14, 0, 1.54, 0.17, 1.36, house);
    this.blob(this.bark, 0, 0.45, 1.005, 0.36, 0.63, 0.11, house);
    this.blob(this.yellow, 0.19, 0.52, 1.11, 0.06, 0.06, 0.06, house);
    this.blob(this.blue, -0.75, 0.86, 0.83, 0.25, 0.25, 0.09, house);
    this.blob(this.blue, 0.75, 0.86, 0.83, 0.25, 0.25, 0.09, house);
    this.mesh(this.cyl, this.soil, 0.65, 2.09, -0.33, 0.19, 0.8, 0.19, house);
    for (let row = 0; row < 4; row++) {
      const rr = 1.4 - row * 0.29;
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6 + row * 0.16;
        const tile = this.blob(
          row % 2 ? this.orange : this.red,
          Math.cos(a) * rr,
          1.23 + row * 0.24,
          Math.sin(a) * rr * 0.89,
          0.28,
          0.1,
          0.3,
          house,
        );
        tile.rotation.y = -a;
      }
    }
    for (const x of [-0.75, 0.75]) {
      this.mesh(this.torus, this.cream, x, 0.86, 0.93, 0.26, 0.27, 0.19, house);
      this.blob(this.cream, x, 0.86, 0.97, 0.025, 0.25, 0.025, house);
      this.blob(this.cream, x, 0.86, 0.97, 0.24, 0.025, 0.025, house);
    }
    for (let i = 0; i < 6; i++) {
      this.blob(this.bark, (i - 2.5) * 0.1, 0.43, 1.095, 0.025, 0.45, 0.018, house);
    }
    this.blob(this.sand, 0, 0.04, 1.35, 0.66, 0.09, 0.3, house);

    for (let i = 0; i < 100; i++) {
      const a = this.rand() * Math.PI * 2;
      const r = this.range(10.1, 11.9);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      for (let j = 0; j < 3; j++) {
        const tuft = this.blob(
          j % 2 ? this.leaf2 : this.leaf,
          x + j * 0.07,
          0.11,
          z,
          0.06,
          0.16 + this.rand() * 0.08,
          0.06,
        );
        tuft.rotation.z = (j - 1) * 0.36;
      }
    }

    // Batch repeated static sculpted props on meadow.
    this.scene.updateMatrixWorld(true);
    const batches = new Map<string, T.Mesh[]>();
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh) return;
      for(let parent:T.Object3D|null=o;parent;parent=parent.parent)if(parent.userData.solidScenery)return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      const key = `${o.geometry.uuid}:${mat.uuid}:${o.castShadow}:${o.receiveShadow}`;
      const a = batches.get(key) || [];
      a.push(o);
      batches.set(key, a);
    });
    for (const list of batches.values()) {
      if (list.length < 3) continue;
      const first = list[0];
      const inst = new T.InstancedMesh(
        first.geometry,
        first.material,
        list.length,
      );
      inst.castShadow = first.castShadow;
      inst.receiveShadow = first.receiveShadow;
      for (let i = 0; i < list.length; i++) {
        inst.setMatrixAt(i, list[i].matrixWorld);
        list[i].removeFromParent();
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.scene.add(inst);
    }

    // Garden Gate
    const gate = this.group(0, 0, -9.1);
    for (const x of [-1.15, 1.15]) {
      markSolid(this.blob(this.bark, x, 1.13, 0, 0.34, 1.17, 0.34, gate));
      this.blob(this.leaf2, x, 2.22, 0, 0.53, 0.42, 0.5, gate);
    }
    this.mesh(this.torus, this.leaf, 0, 1.64, 0, 1.22, 1.2, 1.25, gate);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 6;
      this.blob(
        this.pink,
        Math.cos(a) * 1.22,
        1.64 + Math.sin(a) * 1.2,
        0.14,
        0.15,
        0.15,
        0.13,
        gate,
      );
    }
    this.gateFace = this.group(0, 1.12, 0.19, gate);
    const gateMat = this.mat(0xb98253);
    for (let i = 0; i < 6; i++) {
      this.blob(gateMat, (i - 2.5) * 0.35, 0, 0, 0.18, 0.94, 0.12, this.gateFace);
    }
    const plaque = document.createElement('canvas');
    plaque.width = 256;
    plaque.height = 128;
    const pc = plaque.getContext('2d')!;
    pc.fillStyle = '#f9dc86';
    pc.fillRect(0, 0, 256, 128);
    pc.fillStyle = '#745333';
    pc.font = 'bold 34px Trebuchet MS';
    pc.textAlign = 'center';
    pc.fillText('GARDEN', 128, 52);
    pc.fillText('GATE', 128, 92);
    const placetex = new T.CanvasTexture(plaque);
    placetex.colorSpace = T.SRGBColorSpace;
    this.mesh(
      new T.PlaneGeometry(1.05, 0.52),
      new T.MeshStandardMaterial({ map: placetex }),
      0,
      2.53,
      0.19,
      1,
      1,
      1,
      gate,
    );
    this.portal = this.mesh(this.torus, this.yellow, 0, 1.1, 0, 0.9, 0.95, 0.9, gate);
    this.portal.visible = false;

    // Player character (Pip)
    this.player = this.group(0, 0, 8);
    this.body = this.group(0, 0, 0, this.player);
    const skin = this.mat(0xf8ca93);
    this.heroSkin=skin;
    const boots = this.mat(0x9b634a);
    const trouser = this.mat(0x64898b);
    this.sculpt(this.body,this.teal,[[0,.69,0,.38,.40,.28],[0,.89,0,.31,.22,.25],[0,.47,0,.32,.19,.258]],36,.055);
    this.sculpt(this.body,skin,[[0,1.40,-.015,.465,.405,.425],[0,1.23,.035,.38,.26,.365],[-.255,1.26,.18,.19,.20,.24],[.255,1.26,.18,.19,.20,.24],[-.45,1.33,0,.125,.16,.13],[.45,1.33,0,.125,.16,.13],[0,1.285,.407,.12,.096,.112]],46,.055);
    this.basicHat.push(this.blob(this.hatMat, 0, 1.63, -0.035, 0.59, 0.2, 0.52, this.body));
    this.basicHat.push(this.blob(this.hatMat, 0, 1.81, -0.04, 0.43, 0.24, 0.42, this.body));
    this.basicHat.push(this.blob(this.leaf, 0, 2.03, -0.04, 0.075, 0.17, 0.075, this.body));
    this.sprout = this.blob(
      this.leaf2,
      0.14,
      2.16,
      -0.035,
      0.23,
      0.085,
      0.1,
      this.body,
    );
    this.sprout.rotation.z = 0.5;
    this.basicHat.push(this.sprout);
    for(const side of [-1,1]){
      const eye=this.group(side*.172,1.405,.385,this.body);
      this.blob(this.cream,0,0,.012,.107,.131,.065,eye);
      this.blob(this.bark,side*-.012,-.006,.065,.071,.095,.032,eye);
      this.blob(this.dark,side*-.012,-.006,.088,.055,.077,.022,eye);
      this.blob(this.white,-.032,.031,.105,.022,.027,.013,eye);
      this.blob(this.white,.019,-.036,.104,.010,.013,.008,eye);
      this.heroEyes.push(eye);
      this.blob(this.pink,side*.315,1.268,.369,.095,.047,.025,this.body);
      this.blob(skin,side*.474,1.33,.088,.067,.09,.046,this.body);
    }
    this.heroMouth=this.blob(this.dark,0,1.175,.397,.067,.031,.019,this.body);
    this.blob(this.pink,0,1.162,.412,.042,.012,.012,this.body);
    const hair = this.mat(0x875d42);
    const hatBand = this.mat(0xb97b44);
    const stitch = this.mat(0xead6a2);
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI) / 4.5;
      this.blob(
        hair,
        Math.cos(a) * 0.42,
        1.55,
        Math.sin(a) * 0.37,
        0.105,
        0.1,
        0.105,
        this.body,
      );
    }
    const brim = this.mesh(
      this.torus,
      hatBand,
      0,
      1.69,
      -0.035,
      0.47,
      0.47,
      0.46,
      this.body,
    );
    this.basicHat.push(brim);
    brim.rotation.x = Math.PI / 2;
    brim.scale.z = 0.44;
    for (const x of [-0.16, 0.16]) {
      const b = this.blob(hair, x, 1.557, .367, .120, .034, .035, this.body);
      b.rotation.z = x*.6;this.heroBrows.push(b);
    }
    for (const x of [-0.12, 0.12]) {
      this.blob(this.yellow, x, 0.89, 0.266, 0.049, 0.053, 0.026, this.body);
      this.blob(stitch, x, 0.61, 0.278, 0.025, 0.025, 0.017, this.body);
    }
    this.blob(this.teal, 0, 0.54, 0.273, 0.19, 0.14, 0.04, this.body);
    this.blob(stitch, 0, 0.46, 0.306, 0.15, 0.018, 0.016, this.body);
    for (let i = 0; i < 5; i++) {
      this.blob(stitch, -0.16 + i * 0.08, 0.46, 0.309, 0.014, 0.027, 0.014, this.body);
    }
    for(const side of [-1,1]){
      const a=this.group(side*.35,.88,0,this.body);this.arms.push(a);
      this.sculpt(a,this.teal,[[side*.035,-.09,0,.141,.15,.135],[side*.067,-.16,0,.117,.12,.117]],27,.035);
      const elbow=this.group(side*.067,-.18,0,a);this.elbows.push(elbow);
      this.sculpt(elbow,this.teal,[[0,-.055,0,.112,.115,.114]],26,.025);
      this.blob(stitch,0,-.105,.005,.117,.038,.119,elbow);
      this.sculpt(elbow,skin,[[side*.025,-.185,.006,.117,.127,.113],[side*.085,-.161,.064,.066,.078,.066],[side*.00,-.226,.05,.097,.055,.078]],29,.032);
      for(let j=0;j<3;j++)this.blob(skin,(j-1)*.043,-.247,.067,.022,.027,.048,elbow);

      const leg=this.group(side*.185,.43,0,this.body);this.legs.push(leg);
      this.sculpt(leg,trouser,[[0,-.075,0,.136,.151,.14],[0,-.15,0,.122,.10,.12]],27,.028);
      const knee=this.group(0,-.17,0,leg);this.knees.push(knee);
      this.sculpt(knee,trouser,[[0,-.035,0,.12,.09,.12]],24,.025);
      const boot=this.group(0,-.17,.035,knee);this.bootsRig.push(boot);
      this.sculpt(boot,boots,[[0,.023,.018,.15,.13,.15],[0,-.025,.118,.16,.10,.20]],31,.04);
      this.blob(this.dark,0,-.091,.10,.167,.032,.205,boot);
      for(let i=0;i<3;i++)this.blob(stitch,0,.067,.14-i*.055,.075,.016,.019,boot);
      this.blob(hatBand,side*.10,.02,.03,.025,.04,.07,boot);
    }
    // Core procedural geometry retained as a graceful fallback.
    this.body.traverse(o=>{if(o instanceof T.Mesh&&!this.basicHat.includes(o))this.legacyHeroParts.push(o);});
    this.blob(boots, 0, 0.76, -0.31, 0.29, 0.32, 0.16, this.body);
    this.blob(hatBand, 0, 0.92, -0.42, 0.28, 0.13, 0.06, this.body);
    for (const x of [-0.2, 0.2]) {
      this.blob(stitch, x, 0.72, -0.445, 0.026, 0.17, 0.018, this.body);
      this.blob(this.yellow, x, 0.78, -0.47, 0.035, 0.035, 0.018, this.body);
    }
    this.blob(this.yellow, 0, 0.74, -0.44, 0.1, 0.07, 0.035, this.body);
    const legacyStrap=this.blob(boots, 0, 0.75, 0.28, 0.055, 0.42, 0.035, this.body);
    legacyStrap.rotation.z=.6;this.legacyHeroParts.push(legacyStrap);

    // Accessories & weapons
    this.scarf = this.group(0, 0, 0, this.body);
    this.blob(this.red, 0, 1.045, 0, 0.36, 0.105, 0.31, this.scarf);
    this.scarfTail=this.blob(this.red, .29, .9, -.22, .13, .29, .06, this.scarf);this.scarfTail.rotation.z=.4;
    this.goggles = this.group(0, 0, 0, this.body);
    for (const side of [-1, 1]) {
      this.mesh(
        this.torus,
        this.bark,
        side * 0.16,
        1.41,
        0.46,
        0.14,
        0.13,
        0.09,
        this.goggles,
      );
      this.blob(
        this.blue,
        side * 0.16,
        1.41,
        0.48,
        0.105,
        0.1,
        0.025,
        this.goggles,
      );
    }
    this.blob(this.bark, 0, 1.4, 0.47, 0.09, 0.035, 0.035, this.goggles);

    // Distinct sculpted silhouette additions for the six selectable heroes.
    for(const hero of HEROES){
      const g=this.group(0,0,0,this.body);this.heroVariants[hero.id]=g;
      if(this.studio?.cast('Hero_'+hero.id,g))continue;
      if(hero.id==='mage'){
        this.mesh(this.cone,this.violet,0,2.12,-.04,.44,.86,.44,g).rotation.z=-.15;
        this.blob(this.gleam,0,2.38,.11,.09,.09,.09,g);
      }else if(hero.id==='ninja'){
        this.blob(this.dark,0,1.46,.40,.45,.13,.075,g);
        this.blob(this.red,-.39,1.45,-.22,.16,.11,.36,g).rotation.y=.6;
      }else if(hero.id==='robot'){
        this.blob(this.stone,0,1.54,-.03,.53,.26,.48,g);
        this.blob(this.blue,0,2.25,-.04,.12,.12,.12,g);
        this.blob(this.bark,0,2.04,-.04,.045,.20,.045,g);
      }else if(hero.id==='dragon'){
        for(const side of [-1,1]){
          this.mesh(this.cone,this.cream,side*.38,1.97,0,.14,.48,.14,g).rotation.z=-side*.25;
          this.blob(this.leaf,side*.37,.88,-.30,.25,.31,.10,g).rotation.z=side*.45;
        }
        this.blob(this.leaf,0,.43,-.49,.13,.13,.37,g);
      }else if(hero.id==='titan'){
        for(const side of [-1,1])this.blob(this.stone,side*.43,.93,0,.24,.23,.25,g);
        this.blob(this.stone,0,1.72,-.04,.52,.31,.50,g);
      }
    }
    this.petModel=this.group(0,0,0);
    this.petColor=this.mat(0xd9965d);
    for(const {id} of PETS){
      if(id==='none')continue;
      const pet=this.studio?.cast('Pet_'+id,this.petModel);
      if(pet)this.petCast.set(id,pet);
    }
    if(this.petCast.size!==PETS.length-1){
      this.petModel.clear();this.petCast.clear();
    this.blob(this.petColor,0,.25,0,.30,.24,.34,this.petModel);
    this.blob(this.petColor,0,.49,.19,.29,.28,.27,this.petModel);
    for(const side of [-1,1]){
      this.blob(this.petColor,side*.17,.75,.16,.10,.19,.095,this.petModel).rotation.z=side*.22;
      this.blob(this.dark,side*.105,.52,.43,.044,.052,.031,this.petModel);
      this.blob(this.cream,side*.14,.11,.12,.095,.09,.13,this.petModel);
    }
    this.blob(this.cream,0,.42,.42,.16,.11,.08,this.petModel);
    this.blob(this.petColor,.16,.34,-.38,.14,.22,.25,this.petModel).rotation.x=-.45;
    }
    this.petModel.visible=false;
    this.heroMotion=new HeroMotion(this.body,this.arms,this.elbows,this.legs,this.knees,this.heroEyes,this.heroBrows,this.heroMouth,this.scarfTail);
    const hand = this.group(.035,-.19,.11,this.elbows[1]);
    const sword = this.group(0, 0, 0, hand);
    this.blob(this.bark, 0, -0.13, 0, 0.075, 0.15, 0.075, sword);
    this.blob(this.yellow, 0, -0.26, 0, 0.18, 0.055, 0.07, sword);
    this.blob(this.leaf2, 0, -0.58, 0, 0.11, 0.32, 0.055, sword);
    this.blob(this.cream, 0, -0.87, 0, 0.08, 0.09, 0.04, sword);

    const hammer = this.group(0, 0, 0, hand);
    this.blob(this.bark, 0, -0.3, 0, 0.07, 0.34, 0.07, hammer);
    this.blob(this.stone, 0, -0.62, 0, 0.26, 0.17, 0.19, hammer);
    this.blob(this.yellow, -0.24, -0.62, 0, 0.07, 0.18, 0.18, hammer);
    this.blob(this.yellow, 0.24, -0.62, 0, 0.07, 0.18, 0.18, hammer);

    const wand = this.group(0, 0, 0, hand);
    this.blob(this.violet, 0, -0.33, 0, 0.065, 0.37, 0.065, wand);
    for (let j = 0; j < 5; j++) {
      const a = j * 1.256;
      this.blob(
        this.yellow,
        Math.sin(a) * 0.16,
        -0.72 + Math.cos(a) * 0.15,
        0,
        0.09,
        0.12,
        0.055,
        wand,
      );
    }
    this.blob(this.cream, 0, -0.72, 0.045, 0.1, 0.1, 0.035, wand);

    const crystal = this.group(0, 0, 0, hand);
    this.blob(this.bark, 0, -0.13, 0, 0.075, 0.15, 0.075, crystal);
    this.blob(this.yellow, 0, -0.28, 0, 0.22, 0.065, 0.09, crystal);
    this.blob(this.blue, 0, -0.59, 0, 0.14, 0.36, 0.075, crystal);
    this.blob(this.cream, 0, -0.64, 0.055, 0.035, 0.26, 0.025, crystal);
    this.blob(this.violet, 0, -0.96, 0, 0.09, 0.11, 0.055, crystal);

    const sunstaff = this.group(0, 0, 0, hand);
    this.blob(this.bark, 0, -0.35, 0, 0.07, 0.42, 0.07, sunstaff);
    this.blob(this.yellow, 0, -0.81, 0, 0.22, 0.19, 0.09, sunstaff);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      this.blob(
        this.yellow,
        Math.sin(a) * 0.25,
        -0.81 + Math.cos(a) * 0.25,
        0,
        0.07,
        0.085,
        0.045,
        sunstaff,
      );
    }
    this.blob(this.cream, 0, -0.81, 0.075, 0.12, 0.12, 0.035, sunstaff);
    const thornaxe=this.group(0,0,0,hand),moonlance=this.group(0,0,0,hand);
    this.blob(this.bark,0,-.38,0,.08,.44,.08,thornaxe);
    this.blob(this.leaf,0,-.65,0,.34,.24,.12,thornaxe);
    this.blob(this.cream,.27,-.65,0,.12,.25,.095,thornaxe);
    this.blob(this.yellow,0,-.66,.10,.13,.12,.05,thornaxe);
    for(const side of [-1,1])this.blob(this.leaf2,side*.12,-.42,0,.08,.18,.065,thornaxe).rotation.z=side*.55;
    this.blob(this.violet,0,-.35,0,.065,.42,.065,moonlance);
    this.blob(this.yellow,0,-.76,0,.19,.065,.08,moonlance);
    this.blob(this.blue,0,-1.0,0,.12,.28,.075,moonlance);
    this.blob(this.cream,0,-1.14,.04,.053,.15,.035,moonlance);
    const dawnblade=this.group(0,0,0,hand),tidebell=this.group(0,0,0,hand);
    this.blob(this.violet,0,-.2,0,.077,.32,.077,dawnblade);
    this.blob(this.yellow,0,-.65,0,.15,.55,.084,dawnblade);
    this.blob(this.cream,0,-.8,.055,.075,.40,.043,dawnblade);
    this.blob(this.blue,0,-.28,0,.29,.08,.12,dawnblade);
    this.blob(this.yellow,0,-.29,.12,.094,.094,.065,dawnblade);
    this.blob(this.bark,0,-.32,0,.078,.47,.078,tidebell);
    this.blob(this.blue,0,-.76,0,.44,.25,.24,tidebell);
    for(const side of [-1,1]){
      this.blob(this.yellow,side*.31,-.76,0,.087,.26,.25,tidebell);
      this.blob(this.violet,side*.41,-.76,0,.105,.22,.21,tidebell);
    }
    this.blob(this.cream,0,-.76,.2,.1,.13,.07,tidebell);
    this.equipMeshes = { sword, hammer, wand, crystal, sunstaff, thornaxe, moonlance, dawnblade, tidebell };
    this.weaponGrip=hand;
    this.studioHero=this.studio?.makeHero(this.body);
    if(this.studioHero){
      this.heroRigs.set('pip',this.studioHero);
      this.legacyHeroParts.forEach(o=>o.visible=false);
      this.body.attach(hand);
      const spine=this.studioHero.root.getObjectByName('Spine');
      if(spine)for(const {id} of HEROES){
        const suit=this.studio?.cast('Suit_'+id,this.body);
        if(suit){spine.attach(suit);this.suits.set(id,suit);}
      }
      const head=this.studioHero.root.getObjectByName('Head');
      if(head){
        for(const variant of Object.values(this.heroVariants)){
          if(variant.children[0]?.name.startsWith('Hero_'))head.attach(variant);
        }
      }
    }

    // Snail & bees
    this.snail = this.group(-3.4, 0, 6);
    if(!this.studio?.cast('Snail',this.snail)){
    this.blob(this.cream, 0, 0.2, 0, 0.6, 0.23, 0.29, this.snail);
    this.blob(this.cream, 0.43, 0.42, 0, 0.22, 0.38, 0.23, this.snail);
    this.blob(this.pink, -0.18, 0.58, 0, 0.39, 0.4, 0.36, this.snail);
    this.mesh(this.torus, this.red, -0.18, 0.58, 0.3, 0.22, 0.22, 0.22, this.snail);
    for (const z of [-0.13, 0.13]) {
      this.blob(this.cream, 0.53, 0.73, z, 0.045, 0.19, 0.045, this.snail);
      this.blob(this.dark, 0.54, 0.88, z, 0.07, 0.08, 0.07, this.snail);
    }
    }
    for (let i = 0; i < 3; i++) {
      const b = this.group(0, 0, 0);
      if(!this.studio?.cast('Bee',b)){
      this.blob(this.yellow, 0, 0, 0, 0.22, 0.17, 0.17, b);
      this.blob(this.dark, 0, 0, 0, 0.062, 0.18, 0.18, b);
      this.blob(this.cream, -0.08, 0.16, 0, 0.12, 0.085, 0.19, b);
      this.blob(this.cream, 0.1, 0.15, 0, 0.12, 0.085, 0.19, b);
      this.blob(this.dark, 0.18, 0.02, 0.09, 0.035, 0.045, 0.035, b);
      }
      this.bees.push(b);
    }

    // Meadow coins
    const coinPositions: Array<[number, number, number]> = [
      [0, 6.3, 0],
      [0, 4.5, 0],
      [1.8, 2.9, 0],
      [3.8, 5, 0],
      [4.7, 2.5, 0.85],
      [6.8, -0.35, 1.65],
      [4.5, -3, 2.45],
      [1.8, -4.8, 1.65],
      [-0.8, -5.2, 0],
      [-3, -6.7, 0],
      [-6.8, -5.3, 1.6],
      [-5, -2.4, 0.8],
      [-7, 0, 0],
      [-8, 3.3, 0],
      [-2.8, 1.1, 0],
      [-2.4, -1.9, 0],
      [7.8, 5.3, 0],
      [5.4, -6.7, 0],
    ];
    for (const [x, z, h] of coinPositions) {
      const g = this.group(x, h + 1, z);
      const c = this.mesh(this.cyl, this.gold, 0, 0, 0, 0.42, 0.13, 0.42, g);
      c.rotation.x = Math.PI / 2;
      this.mesh(this.torus, this.gleam, 0, 0, 0.074, 0.32, 0.32, 0.24, g);
      this.mesh(this.torus, this.inset, 0, 0, -0.074, 0.32, 0.32, 0.24, g);
      for (const d of [-1, 1]) {
        this.blob(this.gleam, 0, -0.04, d * 0.082, 0.075, 0.19, 0.022, g);
        const m = this.blob(
          this.gleam,
          0.085,
          0.08,
          d * 0.082,
          0.12,
          0.055,
          0.023,
          g,
        );
        m.rotation.z = 0.65;
      }
      this.coins.push({ g, y: h + 1, collected: false });
    }

    const meadow = this.group(0, 0, 0);
    for (const o of [...this.scene.children]) {
      if (o !== meadow && o !== this.player && o !== this.petModel && o !== this.sea && !(o instanceof T.Light)) {
        meadow.add(o);
      }
    }

    // Stage 2: Mushroom Reef
    const reef = this.group(0, 0, 0);
    const violetGrass = this.mat(0x9acbad, 0.065);
    const mauveSoil = this.mat(0xb87e9b, 0.07);
    const coral = this.mat(0xe68e78);
    const lilac = this.mat(0xb79adb);
    const reefIsland = (x: number, z: number, rx: number, rz: number) => {
      this.mesh(
        this.roundedRim,
        mauveSoil,
        x,
        -0.62,
        z,
        rx * 0.99,
        1.55,
        rz * 0.99,
        reef,
      );
      this.mesh(this.roundedRim, violetGrass, x, -0.24, z, rx, 1, rz, reef);
      this.blob(this.sand, x, -0.49, z, rx * 1.015, 0.19, rz * 1.012, reef);
    };
    reefIsland(0, 9, 9.1, 5.25);
    reefIsland(0, -9, 9.1, 5.25);

    const beforeReefProps = new Set(this.scene.children);
    for (const [x, z, s] of [
      [-6, 9, 1.1],
      [6.4, 9, 1],
      [7.2, -10, 1.15],
      [-7.3, -9, 1],
      [-3.7, 12, 0.85],
      [4.7, -12, 0.9],
    ]) {
      this.tree(x, z, s, this.leaf);
    }
    for (const [x, z, s] of [
      [-4.9, 6, 2],
      [5.6, 6.5, 1.8],
      [-5, -6, 2],
      [6, -7.5, 1.7],
      [-2, -12.4, 1.5],
      [3.4, 12, 1.2],
    ]) {
      this.mushroom(x, z, s, lilac);
    }
    for (let i = 0; i < 48; i++) {
      const z = (i % 2 ? 1 : -1) * this.range(6.3, 12);
      const x = this.range(-7, 7);
      if ((x / 8.4) ** 2 + ((Math.abs(z) - 9) / 4.8) ** 2 < 1) {
        this.flower(
          x,
          z,
          [this.pink, this.cream, this.violet][i % 3],
          this.range(0.8, 1.2),
        );
      }
    }
    for (const o of [...this.scene.children]) {
      if (!beforeReefProps.has(o)) reef.add(o);
    }
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const z = side * this.range(7, 12.4);
      const x = side * this.range(5.7, 8.1);
      if ((x / 8.8) ** 2 + ((Math.abs(z) - 9) / 5) ** 2 < 1) {
        markSolid(this.blob(this.stone, x, 0.12, z, 0.3, 0.22, 0.37, reef));
      }
    }
    for (let i = 0; i < 2; i++) {
      const g = this.group(i ? 3.4 : 0, 0, 0, reef);
      this.blob(this.bark, 0, -0.16, 0, 1.48, 0.28, 1.49, g);
      this.disk(this.orange, 0, 0.11, 0, 1.42, 0.26, g);
      this.blob(this.yellow, 0, 0.18, 0, 1.39, 0.12, 1.39, g);
      for (let j = 0; j < 5; j++) {
        this.blob(this.cream, (j - 2) * 0.42, 0.28, 0, 0.032, 0.022, 1.03, g);
      }
      this.ferries.push({ g, x: g.position.x, z: 0, r: 1.38, h: 0.3, phase: i * Math.PI });
    }
    for (const [x, z] of [
      [0, 11],
      [-3, 8],
      [3, 8],
      [0, 5.1],
      [-3, -6],
      [3, -6],
      [-3.5, -10],
      [3.5, -10],
    ]) {
      const g = this.group(x, 1, z, reef);
      const c = this.mesh(this.cyl, this.gold, 0, 0, 0, 0.42, 0.13, 0.42, g);
      c.rotation.x = Math.PI / 2;
      this.mesh(this.torus, this.gleam, 0, 0, 0.074, 0.32, 0.32, 0.24, g);
      this.mesh(this.torus, this.inset, 0, 0, -0.074, 0.32, 0.32, 0.24, g);
      this.blob(this.gleam, 0, 0, 0.09, 0.08, 0.24, 0.025, g);
      this.reefCoins.push({ g, y: 1, collected: false });
    }

    const makeSlime = (x: number, z: number, phase: number): CritterEnemy => {
      const g = this.group(x, 0, z, reef);
      const b = this.group(0, 0, 0, g);
      const rig=this.studio?.creature('forest','Enemy',b);if(rig)return {g,b:rig.body,x,z,phase,alive:true};
      this.blob(lilac, 0, 0.54, 0, 0.61, 0.58, 0.53, b);
      this.blob(this.violet, 0, 0.22, 0, 0.67, 0.21, 0.55, b);
      for (let k = -1; k <= 1; k += 2) {
        this.blob(this.cream, k * 0.2, 0.63, 0.46, 0.13, 0.16, 0.07, b);
        this.blob(this.dark, k * 0.2, 0.61, 0.518, 0.066, 0.085, 0.032, b);
        this.blob(this.pink, k * 0.38, 0.45, 0.43, 0.09, 0.06, 0.035, b);
      }
      this.blob(this.dark, 0, 0.42, 0.5, 0.09, 0.025, 0.02, b);
      return { g, b, x, z, phase, alive: true };
    };
    this.critters = [
      makeSlime(-3.8, 9, 0),
      makeSlime(3.6, 7, 2),
      makeSlime(-4.8, -8, 4),
      makeSlime(4.1, -8.8, 6),
    ];

    const boss = this.group(0, 0, -10, reef);
    const bossBody = this.group(0, 0, 0, boss);
    const bossCap = this.group(0, 0, 0, bossBody);
    this.blob(this.cream, 0, 1.2, 0, 1.1, 1.25, 0.93, bossBody);
    this.blob(coral, 0, 2.32, 0, 1.86, 0.85, 1.49, bossCap);
    this.blob(this.red, 0, 1.9, 0, 1.89, 0.21, 1.48, bossCap);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      this.blob(
        this.cream,
        Math.cos(a) * 1.19,
        2.65 + Math.sin(i * 4) * 0.09,
        Math.sin(a) * 0.9,
        0.27,
        0.14,
        0.26,
        bossCap,
      );
    }
    for (const x of [-0.4, 0.4]) {
      this.blob(this.white, x, 1.39, 0.82, 0.25, 0.32, 0.16, bossBody);
      this.blob(this.dark, x, 1.36, 0.957, 0.112, 0.17, 0.055, bossBody);
      this.blob(this.pink, x * 1.5, 1.05, 0.77, 0.2, 0.1, 0.065, bossBody);
      this.blob(this.cream, x * 2, 0.67, 0.1, 0.38, 0.25, 0.52, bossBody);
    }
    this.blob(this.dark, 0, 0.99, 0.87, 0.16, 0.06, 0.035, bossBody);
    const bossArms: T.Group[] = [];
    for (const s of [-1, 1]) {
      const a = this.group(s * 0.95, 1.05, 0, bossBody);
      this.blob(this.cream, s * 0.3, -0.13, 0, 0.4, 0.31, 0.37, a);
      bossArms.push(a);
    }
    const dangerMat = new T.MeshBasicMaterial({
      color: 0xff6c51,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const danger = this.mesh(
      new T.RingGeometry(2.6, 2.82, 64),
      dangerMat,
      0,
      0.045,
      0,
      1,
      1,
      1,
      boss,
    );
    danger.rotation.x = -Math.PI / 2;
    danger.castShadow = false;
    danger.visible = false;
    const stunStars: T.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const g = this.group(0, 3.35, 0, boss);
      this.blob(this.yellow, 0, 0, 0, 0.16, 0.16, 0.16, g);
      g.visible = false;
      stunStars.push(g);
    }
    this.mushroomFight = {
      g: boss,
      b: bossBody,
      arms: bossArms,
      stars: stunStars,
      ring: danger,
      max: 5,
      name: 'Mushroom King',
      base: 0,
      kind: 'spore',
      x: 0,
      z: -10,
    };

    const mushroomRig=this.studio?.creature('forest','Boss',boss);
    if(mushroomRig){bossBody.removeFromParent();Object.assign(this.mushroomFight,{b:mushroomRig.body,arms:mushroomRig.arms,eyes:mushroomRig.eyes,brows:mushroomRig.brows,restScale:mushroomRig.body.scale.clone()});}

    // Contact shadow & attack swipe
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 128;
    const sc = shadowCanvas.getContext('2d')!;
    const grad = sc.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(24,38,30,.45)');
    grad.addColorStop(0.5, 'rgba(24,38,30,.19)');
    grad.addColorStop(1, 'rgba(24,38,30,0)');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, 128, 128);
    const shadowMap = new T.CanvasTexture(shadowCanvas);
    this.contact = new T.Mesh(
      new T.PlaneGeometry(1.7, 1.7),
      new T.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.contact.rotation.x = -Math.PI / 2;
    this.scene.add(this.contact);

    this.swipe=swingRibbon();
    this.player.add(this.swipe);
    reef.visible = false;

    // Stages 3 & 4: Terracotta Canyon & Frosted Peaks
    const canyon = this.group(0, 0, 0);
    const frost = this.group(0, 0, 0);
    const clayRed = this.mat(0xc77d55, 0.065);
    const clayLight = this.mat(0xf4b477, 0.055);
    const clayDark = this.mat(0x99604d);
    const clayGold = this.mat(0xe6b75a);
    const cactusMat = this.mat(0x489e86);
    const iceBlue = this.mat(0x6daacb);
    const snow = this.mat(0xf5f5e9, 0.025);
    const pine = this.mat(0x397d89);

    const makeCactus = (x: number, z: number, h: number, s: number) => {
      const g = this.group(x, h, z, canyon);
      markSolid(g);g.scale.setScalar(s);
      this.blob(cactusMat, 0, 0.66, 0, 0.27, 0.74, 0.27, g);
      for (const d of [-1, 1]) {
        const a = this.blob(cactusMat, d * 0.25, 0.64, 0, 0.15, 0.43, 0.15, g);
        a.rotation.z = -d * 0.85;
        this.blob(cactusMat, d * 0.42, 0.88, 0, 0.13, 0.34, 0.13, g);
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 1.7;
        this.blob(
          this.cream,
          Math.cos(a) * 0.24,
          0.3 + (i % 5) * 0.22,
          Math.sin(a) * 0.24,
          0.025,
          0.055,
          0.025,
          g,
        );
      }
      this.blob(this.pink, 0, 1.4, 0, 0.14, 0.09, 0.13, g);
    };

    const canyonPath = [
      [0, 9, 4.1, 0],
      [-1.5, 4.4, 2.15, 0.65],
      [2, 1, 2.3, 1.25],
      [-1.5, -2.7, 2.3, 1.85],
      [2, -6.1, 2.2, 2.45],
      [0, -10.2, 3.4, 3.05],
    ];
    for (let i = 0; i < canyonPath.length; i++) {
      const [x, z, r, h] = canyonPath[i];
      const g = this.roundMesa(canyon, this.canyonFloors, x, z, r, h, clayLight, clayRed);
      if (h > 0) {
        for (let j = 0; j < Math.floor(h / 0.5); j++) {
          this.blob(
            j % 2 ? clayGold : clayDark,
            0,
            -0.65 - j * 0.48,
            0,
            r * 0.93,
            0.1,
            r * 0.93,
            g,
          );
        }
      }
      this.makeCoin(canyon, this.canyonCoins, x, z, h);
      if (i === 0 || i === 5) {
        this.makeCoin(canyon, this.canyonCoins, x + 1.7, z + 0.9, h);
        this.makeCoin(canyon, this.canyonCoins, x - 1.7, z - 0.8, h);
      }
      makeCactus(x - r * 0.7, z, h, 0.8 + (i % 3) * 0.15);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4;
        const r2 = r * 0.77;
        this.blob(
          j % 2 ? clayGold : clayRed,
          x + Math.cos(a) * r2,
          h + 0.055,
          z + Math.sin(a) * r2,
          0.18,
          0.095,
          0.16,
          canyon,
        );
      }
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4;
      const x = Math.cos(a) * this.range(12, 18);
      const z = Math.sin(a) * this.range(12, 20);
      this.blob(
        clayRed,
        x,
        -0.2,
        z,
        this.range(0.7, 1.8),
        this.range(1, 3.5),
        this.range(0.7, 1.7),
        canyon,
      );
      this.blob(clayLight, x, 1, z, 0.6, 0.2, 0.6, canyon);
    }
    this.canyonExit = this.finishArch(canyon, 0.25, -11.7, 3.05, clayDark);

    const snowPath = [
      [0, 9, 5.5, 0, 4.15],
      [0, 0, 4.3, 0.35, 3.15],
      [0, -9, 5.6, 0.7, 4.2],
    ];
    for (const [x, z, r, h, rz] of snowPath) {
      this.roundMesa(frost, this.frostFloors, x, z, r, h, snow, iceBlue, rz);
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        this.blob(
          this.ice,
          x + Math.cos(a) * r * 0.86,
          h + 0.05,
          z + Math.sin(a) * rz * 0.86,
          0.27,
          0.12,
          0.22,
          frost,
        );
      }
    }
    const snowyTree = (x: number, z: number, h: number, s: number) => {
      const g = this.group(x, h, z, frost);
      markSolid(g);g.scale.setScalar(s);
      this.blob(this.bark, 0, 0.66, 0, 0.18, 0.74, 0.17, g);
      for (let i = 0; i < 3; i++) {
        const y = 0.75 + i * 0.52;
        const r = 0.75 - i * 0.16;
        this.mesh(this.cone, pine, 0, y, 0, r, 1.25, r, g);
        this.blob(snow, 0, y + 0.31, 0, r * 0.76, 0.2, r * 0.76, g);
      }
    };
    for (const [x, z, h, s] of [
      [-3.7, 9, 0, 1.0],
      [4, 9, 0, 0.85],
      [-3, 0, 0.35, 0.8],
      [3.1, 0, 0.35, 0.9],
      [-4, -9, 0.7, 1.1],
      [3.7, -10, 0.7, 0.95],
    ]) {
      snowyTree(x, z, h, s);
    }
    for (const [x, z, h] of [
      [0, 10, 0],
      [-2.7, 8, 0],
      [2.6, 8, 0],
      [0, 5.85, 0],
      [0, 1.2, 0.35],
      [-1.9, -0.6, 0.35],
      [2.1, -0.6, 0.35],
      [0, -7, 0.7],
      [-2.8, -8.5, 0.7],
      [2.6, -10, 0.7],
    ]) {
      this.makeCoin(frost, this.frostCoins, x, z, h);
    }
    for (let i = 0; i < 2; i++) {
      const z = i ? -4.5 : 4.5;
      const h = i ? 0.52 : 0.18;
      const g = this.group(0, h, z, frost);
      this.blob(iceBlue, 0, -0.23, 0, 1.58, 0.3, 1.58, g);
      this.mesh(this.roundedRim, this.ice, 0, -0.24, 0, 1.57, 1, 1.57, g);
      this.blob(snow, 0.34, 0.025, 0.3, 0.55, 0.035, 0.46, g);
      this.iceFloes.push({ g, x: 0, z, h, r: 1.52, phase: z });
    }
    for (const [z, h, phase] of [
      [8.3, 0, 0],
      [0, 0.35, 2],
      [-8.2, 0.7, 4],
    ]) {
      const g = this.group(0, h + 0.54, z, frost);
      this.blob(snow, 0, 0, 0, 0.57, 0.57, 0.57, g);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        this.blob(
          this.ice,
          Math.cos(a) * 0.31,
          Math.sin(a * 3) * 0.35,
          Math.sin(a) * 0.31,
          0.2,
          0.18,
          0.21,
          g,
        );
      }
      this.frostHazards.push({ g, z, h, phase });
    }
    this.frostExit = this.finishArch(frost, 0, -11.7, 0.7, iceBlue);

    // Frost Boss
    const frostBoss = this.group(0, 0.7, -9.6, frost);
    const frostBody = this.group(0, 0, 0, frostBoss);
    const frostArms: T.Group[] = [];
    const frostBossMat = this.mat(0x9ad4e7, 0.07);
    const frostBossDark = this.mat(0x629db9, 0.05);
    this.blob(frostBossMat, 0, 1.1, 0, 1.06, 1.17, 0.85, frostBody);
    this.blob(snow, 0, 2.08, 0, 0.94, 0.81, 0.83, frostBody);
    for (const side of [-1, 1]) {
      this.blob(frostBossDark, side * 0.64, 2.68, 0, 0.3, 0.39, 0.25, frostBody);
      this.blob(this.ice, side * 0.64, 2.73, 0.15, 0.21, 0.27, 0.16, frostBody);
      this.blob(this.white, side * 0.35, 2.17, 0.74, 0.2, 0.24, 0.12, frostBody);
      this.blob(this.dark, side * 0.35, 2.15, 0.85, 0.085, 0.115, 0.045, frostBody);
      this.blob(frostBossDark, side * 0.69, 1.91, 0.65, 0.16, 0.085, 0.06, frostBody);
      this.blob(frostBossDark, side * 0.49, 0.19, 0.22, 0.45, 0.23, 0.5, frostBody);
      const a = this.group(side * 0.88, 1.43, 0, frostBody);
      this.blob(frostBossMat, side * 0.27, -0.24, 0, 0.45, 0.55, 0.43, a);
      this.blob(this.ice, side * 0.45, -0.55, 0.07, 0.38, 0.35, 0.37, a);
      frostArms.push(a);
    }
    this.blob(iceBlue, 0, 1.96, 0.83, 0.18, 0.14, 0.13, frostBody);
    this.blob(this.dark, 0, 1.72, 0.73, 0.18, 0.065, 0.035, frostBody);
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.28;
      this.blob(
        this.white,
        Math.sin(a) * 0.82,
        1.02 + Math.abs(i - 2) * 0.09,
        0.79,
        0.12,
        0.11,
        0.08,
        frostBody,
      );
    }
    const iceCrown = this.group(0, 2.76, 0, frostBody);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.17;
      const spike = this.mesh(
        this.cone,
        iceBlue,
        x,
        0.15,
        0,
        0.15,
        0.42 + (2 - Math.abs(i - 2)) * 0.12,
        0.15,
        iceCrown,
      );
      spike.rotation.z = -(i - 2) * 0.2;
    }
    const frostStars: T.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const q = this.group(0, 3.25, 0, frostBoss);
      this.blob(this.gleam, 0, 0, 0, 0.13, 0.13, 0.13, q);
      q.visible = false;
      frostStars.push(q);
    }
    const frostRing = this.groundRing(frostBoss, 3.0);
    this.iceFight = {
      g: frostBoss,
      b: frostBody,
      arms: frostArms,
      stars: frostStars,
      ring: frostRing,
      max: 4,
      name: 'Frost Guardian',
      base: 0.7,
      kind: 'ice',
      x: 0,
      z: -9.6,
    };

    const frostRig=this.studio?.creature('ice','Boss',frostBoss);
    if(frostRig){frostBody.removeFromParent();Object.assign(this.iceFight,{b:frostRig.body,arms:frostRig.arms,eyes:frostRig.eyes,brows:frostRig.brows,restScale:frostRig.body.scale.clone()});}

    this.chargeWarning = this.mesh(
      new T.PlaneGeometry(1.6, 4.7),
      new T.MeshBasicMaterial({
        color: 0xff8753,
        transparent: true,
        opacity: 0.36,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      0,
      0.04,
      0,
    );
    this.chargeWarning.rotation.x = -Math.PI / 2;
    this.chargeWarning.castShadow = false;
    this.chargeWarning.visible = false;
    this.bossTargetWarning=this.groundRing(this.scene,1);

    this.stageInfo = [
      null,
      {
        name: 'Golden Sprout Meadow',
        world: meadow,
        coins: this.coins,
        spawn: [0, 0, 8],
        sky: 0xbce7ea,
        water: 0x68bec4,theme: 'forest',
      },
      {
        name: 'Mushroom Reef',
        world: reef,
        coins: this.reefCoins,
        spawn: [0, 0, 12],
        sky: 0xd7e7d9,
        water: 0x76bcb9,theme: 'forest',
      },
      {
        name: 'Terracotta Canyon',
        world: canyon,
        coins: this.canyonCoins,
        spawn: [0, 0, 10],
        sky: 0xf1d4b9,
        water: 0xca9b81,theme: 'desert',
      },
      {
        name: 'Frosted Peaks',
        world: frost,
        coins: this.frostCoins,
        spawn: [0, 0, 11],
        sky: 0xd0e3f0,
        water: 0x86b9d0,theme: 'ice',
      },
    ];

    // Dress the four existing hand-built stages without changing their collision maps.
    const meadowArt=this.group(0,0,0,meadow);
    this.worldArt.dress(meadowArt,{x:0,z:0,h:0,r:12,rz:12},'forest',1,false);

    this.worldArt.dress(reef,{x:0,z:9,h:0,r:8.5,rz:4.8},'forest',0,true);
    this.worldArt.dress(reef,{x:0,z:-9,h:0,r:8.5,rz:4.8},'forest',2,true);
    this.canyonFloors.forEach((f,i)=>this.worldArt.dress(canyon,f,'desert',i,i===0||i===this.canyonFloors.length-1));
    this.frostFloors.forEach((f,i)=>this.worldArt.dress(frost,f,'ice',i,i===0||i===this.frostFloors.length-1));
    const classicStarts:PlatformFloor[]=[{x:0,z:0,h:0,r:12.35,rz:12.05},{x:0,z:9,h:0,r:9.04,rz:5.2},this.canyonFloors[0],this.frostFloors[0]];
    for(let i=1;i<=4;i++){
      const info=this.stageInfo[i]!;
      const anchor=classicStarts[i-1],route=i===3?this.canyonFloors:i===4?this.frostFloors:[anchor];
      const plan=expeditionPlan(i,info.theme||'forest',anchor,route);
      this.worldArt.skyline(i===1?meadowArt:info.world!,info.theme??'forest',i,plan.cave);
      info.expedition=new ExpeditionWorld(this.worldArt,info.world!,i,info.theme||'forest',anchor,{plan});
      const [x,h,z]=info.spawn;
      const exit=i===3?this.canyonExit:i===4?this.frostExit:undefined;
      info.solids=new SceneryColliders();
      info.solids.addScene(info.world!,[{x,z,h},...info.coins.map(c=>({x:c.g.position.x,z:c.g.position.z,h:c.y-1})),...missionClearance(info.expedition.plan),...(exit?[{x:exit.g.position.x,z:exit.g.position.z,h:exit.g.position.y}]:[])]);
    }
    this.batchStatic(meadow,new Set([...meadow.children.filter(o=>!o.userData.solidScenery&&o!==meadowArt),...this.worldArt.environment.animated(meadowArt)]));
    this.batchStatic(
      reef,
      new Set([
        this.stageInfo[2]!.expedition!.root,
        ...this.ferries.map((f) => f.g),
        ...this.reefCoins.map((c) => c.g),
        ...this.critters.map((c) => c.g),
        boss,
      ]),
    );
    this.batchStatic(
      canyon,
      new Set([this.stageInfo[3]!.expedition!.root,...this.canyonCoins.map((c) => c.g), this.canyonExit.g]),
    );
    this.batchStatic(
      frost,
      new Set([
        this.stageInfo[4]!.expedition!.root,
        ...this.frostCoins.map((c) => c.g),
        ...this.iceFloes.map((f) => f.g),
        ...this.frostHazards.map((h) => h.g),
        this.frostExit.g,frostBoss,
      ]),
    );
    canyon.visible = false;
    frost.visible = false;

    // Decorative clouds
    const cloudMaterial = new T.MeshStandardMaterial({
      color: 0xfff4da,
      roughness: 0.92,
      bumpMap: this.bump,
      bumpScale: 0.004,
    });
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const dist = 29 + this.rand() * 16;
      const c = this.group(
        Math.sin(a) * dist,
        8 + this.rand() * 5,
        Math.cos(a) * dist,
      );
      c.rotation.y = a;
      this.skyClouds.push(c);this.cloudPositions.push(c.position.clone());
      for (let j = 0; j < 5; j++) {
        const cloud = this.blob(
          cloudMaterial,
          (j - 2) * 1.25,
          Math.sin(j * 2) * 0.25,
          0,
          1.55,
          this.range(0.65, 0.95),
          1.1,
          c,
        );
        cloud.castShadow = false;
        cloud.receiveShadow = false;
      }
    }

    this.worldSpecs = createWorldSpecs();
    // An internal arena uses the same renderer but isn't counted as campaign level 101.
    this.worldSpecs.push({name:'Survival Arena', theme:'castle',sky:0xb1c9bd,water:0x779283,top:0x8d9f6a,base:0x77634e,accent:0xe8bb70,
      goal:'Survive advancing waves of clay guards.',path:[[0,0,9,0]],hazard:'sweep'});
    for (const spec of this.worldSpecs) {
      this.stageInfo.push({
        ...spec,
        world: null,
        coins: [],
        spawn: [0, 0, 12],
      });
    }

    for (let i = 1; i <= 4; i++) {
      const info = this.stageInfo[i];
      if (info) this.addPowerups(info);
    }
  }

  private addPowerups(info: StageEntry): void {
    if (info.powerups || !info.world) return;
    info.powerups = [];
    const floors =
      info.floors ||
      (info.name === 'Frosted Peaks'
        ? this.frostFloors
        : info.name === 'Terracotta Canyon'
          ? this.canyonFloors
          : null);
    const spots: Array<[number, number, number]> = floors
      ? floors
          .filter(
            (_, i) =>
              i === 0 ||
              i === Math.floor(floors.length / 2) ||
              i === floors.length - 1,
          )
          .map((p, i) => [p.x + (i % 2 ? -0.95 : 0.95), p.h, p.z + 1.15])
      : info.name === 'Mushroom Reef'
        ? [
            [2, 0, 11],
            [-2, 0, -7],
            [2, 0, -10],
          ]
        : [
            [2, 0, 7],
            [-2, 0, 0],
            [2, 0, -7],
          ];
    const kinds: Array<PowerupItem['kind']> = ['heal', 'speed', 'shield', 'power'];
    const idx = this.stageInfo.indexOf(info);
    for (let i = 0; i < spots.length; i++) {
      const [x, h, z] = spots[i];
      const kind = kinds[(i + idx + 4) % 4];
      const g = this.group(x, h + 0.75, z, info.world);
      const m = this.pickupMaterials[kind];
      this.mesh(new T.OctahedronGeometry(1, 0), m, 0, 0, 0, 0.26, 0.39, 0.26, g);
      this.mesh(this.torus, this.cream, 0, 0, 0, 0.38, 0.38, 0.38, g).rotation.x =
        Math.PI / 2;
      info.powerups.push({ g, h, kind, taken: false });
    }
  }

  private newGuardian(
    root: T.Group,
    spec: WorldSpec,
    arena: PlatformFloor,
    matMain: T.Material,
    matAccent: T.Material,
    matBase: T.Material,
  ): BossFight {
    const g = this.group(arena.x, arena.h, arena.z - 0.6, root);
    this.worldArt.shadow(g,0,0,1.6,1.25);
    const {body:b,arms,eyes,brows}=this.worldArt.guardian(g,spec.theme,spec.boss![0]);
    const stars:T.Group[]=[];
    for(let i=0;i<3;i++){
      const a=this.group(0,3.25,0,g);
      this.worldArt.gem(a,0xffe387,0,0,0,.14,.19,.14);a.visible=false;stars.push(a);
    }
    const r = this.groundRing(g, 3.05);
    return {
      g,
      b,
      arms,eyes,brows,restScale:b.scale.clone(),visualTheme:spec.theme,
      stars,
      ring: r,
      max: spec.boss![1],
      name: spec.boss![0],
      base: arena.h,
      kind: ['crystal','ice','ocean'].includes(spec.theme) ? 'ice' : 'spore',
      x: arena.x,
      z: arena.z - 0.6,
      arena,
    };
  }

  private buildWorld(k: number): void {
    const spec = this.worldSpecs[k];
    this.seed=(341+Math.imul(k+1,9137))>>>0;
    const root = this.group(0, 0, 0);
    const floors: PlatformFloor[] = [];
    const cc: CoinItem[] = [];
    const moving: MovingPlatform[] = [];
    const hazards: WorldHazard[] = [];
    const enemies: WorldEnemy[] = [];
    const top = this.mat(spec.top, 0.055);
    const base = this.mat(spec.base, 0.065);
    const accent = this.mat(spec.accent, 0.035);
    const design=spec.design;
    const tiles:NonNullable<StageEntry['tiles']>=[];
    const markers:NonNullable<StageEntry['markers']>=[];
    const cracked=this.mat(0xd78c48,.09);
    const wallMat=this.mat(0x9b765c,.07);

    const makeGuard=(x:number,z:number,h:number)=>{
      const g=this.group(x,h,z,root),b=this.group(0,0,0,g);
      this.worldArt.shadow(g,0,0,.7,.62);
      const role:CombatRole=design?.objective==='guards'?(enemies.length===0?'elite':(['scout','shield','caster'] as const)[(enemies.length-1)%3]):'scout';
      const dedicated=role==='elite'?this.studio?.creature(spec.theme,'Sentinel',b):undefined;
      const rig=dedicated??this.studio?.creature(spec.theme,'Enemy',b);
      if(!rig){
      this.blob(role==='caster'?this.violet:role==='shield'?this.stone:accent,0,.46,0,.5,.48,.46,b);
      this.blob(base,0,.78,0,.39,.19,.38,b);
      for(const side of [-1,1]){
        this.blob(this.cream,side*.17,.49,.39,.12,.15,.075,b);
        this.blob(this.dark,side*.17,.49,.46,.05,.07,.035,b);
        this.blob(this.orange,side*.42,.32,0,.19,.30,.23,b);
      }
      this.blob(this.dark,0,.29,.43,.14,.045,.035,b);
      const themed=this.worldArt.group(b,0,.12,0);
      // The local creature's silhouette complements its tactical role.
      if(spec.theme==='forest'){this.worldArt.ball(themed,0xad5846,0,.77,0,.59,.24,.54);for(let j=0;j<5;j++){let q=j*2.4;this.worldArt.ball(themed,0xffe3b5,Math.cos(q)*.34,.91,Math.sin(q)*.31,.07,.035,.07);}}
      else if(spec.theme==='ocean'){for(const side of [-1,1])this.worldArt.ball(themed,0xe6aa96,side*.46,.20,0,.28,.13,.20);}
      else if(spec.theme==='space'||spec.theme==='castle'){this.worldArt.cube(themed,0x636c88,0,.61,0,.43,.19,.43);this.worldArt.gem(themed,spec.accent,0,.61,.46,.12,.15,.05);}
      else if(spec.theme==='haunted'){this.worldArt.taper(themed,spec.base,0,.94,-.04,.35,.39,.32).rotation.z=.28;}
      else if(spec.theme==='ice'){for(const side of [-1,1])this.worldArt.ball(themed,0xeaf3e7,side*.37,.57,0,.21,.32,.19);}
      else if(spec.theme==='prehistoric'){for(let j=0;j<3;j++)this.worldArt.taper(themed,spec.accent,0,.7,-.25+j*.22,.13,.24,.11);}
      else if(spec.theme==='lava'||spec.theme==='crystal'){for(const side of [-1,1])this.worldArt.gem(themed,spec.accent,side*.30,.72,0,.16,.30,.16);}
      else if(spec.theme==='candy'){this.worldArt.ball(themed,0xffefd6,0,.71,0,.46,.22,.43);this.worldArt.ball(themed,0xde6680,0,.93,0,.12);}
      else if(spec.theme==='sky'){for(const side of [-1,1])this.worldArt.ball(themed,0xffe9c7,side*.49,.41,0,.29,.18,.12).rotation.z=side*.4;}
      else if(spec.theme==='desert'){this.worldArt.drum(themed,spec.accent,0,.66,0,.49,.08);this.worldArt.ball(themed,spec.base,0,.8,0,.36,.22,.35);}
      }
      if(role==='shield'){
        this.blob(this.blue,0,.38,.43,.36,.43,.14,b);
        this.blob(this.gold,0,.4,.56,.13,.15,.07,b);
      }else if(role==='caster'){
        this.blob(this.violet,0,.89,0,.36,.17,.36,b);
        this.mesh(this.cone,this.violet,0,1.12,0,.34,.67,.34,b);
        this.blob(this.gleam,.38,.75,.17,.15,.15,.15,b);
      }
      const hp=role==='elite'?6+Math.floor(k/35):(design?.objective==='guards'?2+Math.floor(k/35):2)+(role==='shield'?1:0);
      if(role==='elite'){if(dedicated)g.scale.setScalar(1.42);else this.styleElite(g,b,spec.theme);}
      enemies.push({g,b,x,z,h,hp,maxHP:hp,role,rig,eliteName:role==='elite'?SENTINEL_NAMES[spec.theme]:undefined,warning:this.groundRing(g,role==='elite'?1.8:1.35),t:0,cool:0,alive:true});
    };
    const makeHazard=(x:number,z:number,h:number,kind:WorldHazard['kind'])=>{
      const g=this.group(x,h+.48,z,root);
      let warning:T.Mesh|undefined;
      if(kind==='sweep'){
        this.blob(base,0,0,0,.25,.45,.25,g);
        this.blob(this.red,0,.05,0,1.34,.17,.18,g);
      }else if(kind==='crusher'){
        this.mesh(this.slab,this.stone,0,0,0,.78,2.7,.78,g);
        for(const side of [-1,1])this.blob(this.red,side*.33,.1,.75,.2,.16,.08,g);
        const zone=this.group(x,h,z,root);warning=this.groundRing(zone,.98);warning.visible=true;
      }else{
        this.blob(kind==='roll'?this.orange:accent,0,0,0,.48,.48,.48,g);
        for(let j=0;j<5;j++)this.blob(base,Math.sin(j*1.256)*.4,Math.cos(j*1.256)*.4,.18,.13,.13,.09,g);
      }
      hazards.push({g,x,z,h,kind,warning,amp:1.05,phase:hazards.length*1.6,cool:1.5});
    };

    for (let i = 0; i < spec.path.length; i++) {
      const [x, z, r, h] = spec.path[i];
      const art=design?.floors[i],rz=art?.depth??r,ground=art?.effect==='crumble'?cracked:top;
      let tile:T.Group;
      if(!art?.effect){
        const floor:PlatformFloor={x,z,r,rz,h,shape:art?.shape==='box'?'box':undefined};
        floors.push(floor);tile=this.worldArt.environment.terrain(root,floor,spec.theme,i+k*13);
      }else if(art?.shape==='box'){
        tile=this.group(x,h,z,root);
        this.mesh(this.slab,base,0,-(h+.55)/2-.16,0,r*.98,(h+.55)/.48,rz*.98,tile);
        this.mesh(this.slab,ground,0,-.24,0,r,1,rz,tile);
        floors.push({x,z,r,rz,h,shape:'box'});
      }else tile=this.roundMesa(root,floors,x,z,r,h,ground,base,rz);
      const p = floors[floors.length - 1];
      p.effect=art?.effect;
      if(art?.effect){
        tiles.push({floor:p,g:tile,elapsed:0,rest:0,cool:0});
        if(art.effect==='crumble'){
          for(let j=0;j<6;j++){
            const line=this.blob(this.dark,(j%3-1)*r*.46,.014,(j<3?-.38:.38)*rz,.038,.025,rz*.46,tile);
            line.rotation.y=(j%2?1:-1)*.5;
          }
        }else{
          this.disk(this.teal,0,.055,0,.87,.11,tile);
          this.disk(this.leaf2,0,.16,0,.69,.15,tile);
          for(let j=0;j<3;j++)this.mesh(this.torus,this.cream,0,.18+j*.07,0,.50,.50,.43,tile).rotation.x=Math.PI/2;
        }
      }
      if(!art?.effect&&design?.layout!=='maze')this.worldArt.dress(root,p,spec.theme,i,i===0||i===spec.path.length-1);
      if(design?.layout==='maze'&&i!==1&&!art?.effect)this.worldArt.dress(root,p,spec.theme,i,true);
      if (!design && i > 0 && i < spec.path.length - 1) {
        const g = this.group(x, h + 0.48, z, root);
        if (spec.hazard === 'sweep') {
          this.blob(base, 0, 0, 0, 0.22, 0.38, 0.22, g);
          this.blob(accent, 0, 0.05, 0, 1.22, 0.15, 0.2, g);
        } else {
          this.blob(accent, 0, 0, 0, 0.48, 0.48, 0.48, g);
        }
        for (let j = 0; j < 5; j++) {
          const a = j * 1.256;
          this.blob(
            base,
            Math.sin(a) * 0.4,
            Math.cos(a) * 0.4,
            0.18,
            0.12,
            0.13,
            0.09,
            g,
          );
        }
        hazards.push({
          g,
          x,
          z,
          h,
          amp: Math.min(1.3, r - 0.65),
          phase: i * 2,
          kind: spec.hazard || 'roll',
          cool: 1.5,
        });
      }
      if (!design && (i === 1 || i === spec.path.length - 2) && spec.theme !== 'sky') {
        const g = this.group(x - 0.7, h, z + 0.5, root);
        const b = this.group(0, 0, 0, g);
        this.blob(accent, 0, 0.43, 0, 0.48, 0.47, 0.46, b);
        for (const j of [-1, 1]) {
          this.blob(this.cream, j * 0.16, 0.49, 0.37, 0.105, 0.14, 0.075, b);
          this.blob(this.dark, j * 0.16, 0.48, 0.44, 0.05, 0.07, 0.03, b);
        }
        this.blob(base, 0, 0.32, 0.43, 0.08, 0.035, 0.025, b);
        enemies.push({
          g,
          b,
          x: x - 0.7,
          z: z + 0.5,
          h,
          hp: 2,
          t: 0,
          cool: 0,
          alive: true,
        });
      }
    }

    for(const coin of coinLayout(k+5,spec))this.makeCoin(root,cc,coin.x,coin.z,coin.h);
    if(design?.layout==='maze'){
      const f=floors[1];
      for(const side of [-1,1]){
        const p=this.group(f.x+side*f.r*.91,f.h,f.z+f.rz*.75,root);
        this.worldArt.prop(p,spec.theme,.54,side===1?0:1);
      }
    }
    for(const [x,z,h] of design?.guardSpots||[])makeGuard(x,z,h);
    for(const [x,z,h,kind] of design?.hazards||[])makeHazard(x,z,h,kind);
    for(const [x,z,y,w,d,h] of design?.walls||[]){
      const wall=this.group(x,y,z,root);
      this.mesh(this.slab,wallMat,0,h/2,0,w/2,h/.48,d/2,wall);
      for(let pos=-w/2+.4;pos<w/2;pos+=.8)this.blob(base,pos,h-.07,0,.35,.16,d*.54,wall);
    }
    for(const [x,z,h] of design?.markers||[]){
      const g=this.group(x,h,z,root);
      this.disk(base,0,.09,0,.57,.18,g);
      const mesh=this.blob(design?.objective==='switches'?this.orange:this.violet,0,.48,0,.31,.42,.31,g);
      this.mesh(this.torus,this.gold,0,.48,0,.43,.43,.34,g).rotation.x=Math.PI/2;
      markers.push({g,mesh,done:false,x,z,h});
    }
    for (const [x, z, h, r] of spec.ferries || []) {
      const g = this.group(x, h, z, root);
      this.mesh(this.roundedRim, base, 0, -0.19, 0, r, 1.7, r, g);
      this.mesh(this.roundedRim, accent, 0, -0.19, 0, r * 0.96, 0.8, r * 0.96, g);
      moving.push({
        g,
        x,
        z,
        h,
        r,
        baseX: x,
        baseZ: z,
        phase: moving.length * 2.2,
        motion:design?.ferryAxes?.[moving.length],
      });
    }
    const arena = floors[floors.length - 1];
    if(design?.layout==='boss'||design?.layout==='arena'){
      const courts=design.layout==='boss'?[arena]:floors.slice(1,-1);
      for(const court of courts)this.worldArt.court(root,court,spec.theme,design.layout==='boss');
    }
    const exit = this.finishArch(root, arena.x, arena.z - arena.r * 0.57, arena.h, base);
    this.worldArt.gate(exit.g,spec.theme);
    const fight = spec.boss
      ? this.newGuardian(root, spec, arena, top, accent, base)
      : null;
    const expedition=k+5<=TOTAL_LEVELS?new ExpeditionWorld(this.worldArt,root,k+5,spec.theme,floors[0],{plan:expeditionPlan(k+5,spec.theme,floors[0],floors,markers)}):undefined;
    this.worldArt.skyline(root,spec.theme,k,expedition?.plan.cave);
    const solids=new SceneryColliders();
    solids.addScene(root,[{x:floors[0].x,z:floors[0].z+1.5,h:0},...cc.map(c=>({x:c.g.position.x,z:c.g.position.z,h:c.y-1})),...markers,...(expedition?missionClearance(expedition.plan):[]),{x:exit.g.position.x,z:exit.g.position.z,h:exit.g.position.y},...floors.map(f=>({x:f.x,z:f.z,h:f.h}))]);
    this.batchStatic(
      root,
      new Set([
        ...(expedition?[expedition.root]:[]),
        ...cc.map((c) => c.g),
        ...moving.map((f) => f.g),
        ...hazards.map((h) => h.g),
        ...hazards.flatMap(h=>h.warning?[h.warning.parent!]:[]),
        ...tiles.map(t=>t.g),...markers.map(m=>m.g),
        ...enemies.map((e) => e.g),
        exit.g,
        ...(fight ? [fight.g] : []),
      ]),
    );
    root.visible = false;
    const entry: StageEntry = {
      ...spec,expedition,solids,
      world: root,
      coins: cc,
      floors,
      moving,
      hazards,
      enemies,tiles,markers,
      exit,
      fight,
      spawn: [floors[0].x, 0, floors[0].z + 1.5],
    };
    this.stageInfo[k + 5] = entry;
    this.addPowerups(entry);
  }

  private buildOverworld(){
    const root=this.group(0,0,0);
    root.name='continuous-overworld';
    const map=this.overworld=new OverworldMap(this.worldArt,root);
    this.village=new VillageWorld(this.worldArt,root);
    const coins:CoinItem[]=[],enemies:WorldEnemy[]=[],powerups:PowerupItem[]=[],hazards:WorldHazard[]=[];
    for(const region of map.regions){
      const p=region.plan,theme=p.theme,palette=ENVIRONMENT[theme];
      const base=this.worldArt.mat(palette.rock),accent=this.worldArt.mat(palette.accent),top=this.worldArt.mat(palette.top);
      const spec:WorldSpec={name:p.name,theme,sky:palette.sky,water:palette.sea,top:palette.top,base:palette.rock,accent:palette.accent,goal:'Explore the region.',path:[],boss:[BIOME_ART[theme].boss,5+p.row+p.col]};
      const court=this.worldArt.court(region.root,p.arena,theme,true);
      const boss=this.newGuardian(region.root,spec,p.arena,top,accent,base);
      this.overworldFights.set(theme,boss);
      const dynamic=new Set<T.Object3D>([region.expedition.root,boss.g]);
      for(const [i,point] of p.coins.entries()){
        const g=this.makeCoin(region.root,coins,point.x,point.z,point.h);
        coins.at(-1)!.id=theme+':'+i;dynamic.add(g);
      }
      const reserved=[...p.coins,...p.guards,p.spawn,...missionClearance(region.expedition.plan),{x:p.x+5,z:p.z+2,h:0},{x:p.x+10,z:p.z-6,h:0}];
      const eliteSpot=findEliteSpot(p,p.arena,reserved,overworldHeight,(x,z,h)=>this.overworld!.blocked(x,z,h));
      const placements=eliteSpot?[...p.guards,eliteSpot]:p.guards;
      for(const [i,point] of placements.entries()){
        const {x,z,h}=point,g=this.group(x,h,z,region.root),b=this.group(0,0,0,g);
        const role:CombatRole=i===3||(!eliteSpot&&i===2)?'elite':(['scout','shield','caster'] as const)[i];
        this.worldArt.shadow(g,0,0,.7,.62);
        const dedicated=role==='elite'?this.studio?.creature(theme,'Sentinel',b):undefined;
        const rig=dedicated??this.studio?.creature(theme,'Enemy',b);
        if(!rig){
          this.worldArt.ball(b,palette.rock,0,.49,0,.49,.47,.44);
          this.worldArt.ball(b,palette.accent,0,.85,0,.37,.19,.36);
          for(const side of [-1,1]){this.worldArt.ball(b,0xffe6c3,side*.17,.53,.39,.13,.15,.07);this.worldArt.ball(b,0x3a3035,side*.17,.53,.45,.05,.07,.035);this.worldArt.ball(b,palette.edge,side*.42,.32,0,.17,.27,.17);}
        }
        if(role==='shield'){this.worldArt.ball(b,0x7188ad,0,.42,.48,.32,.37,.12);this.worldArt.gem(b,palette.accent,0,.42,.60,.14,.15,.07);}
        if(role==='caster'){this.worldArt.taper(b,palette.accent,0,1.03,0,.24,.41,.24);}
        const hp=role==='elite'?8+p.row:role==='shield'?4:3;
        if(role==='elite'){if(dedicated)g.scale.setScalar(1.42);else this.styleElite(g,b,theme);}
        enemies.push({g,b,x,z,h,hp,maxHP:hp,role,rig,region:theme,eliteName:role==='elite'?SENTINEL_NAMES[theme]:undefined,t:0,cool:0,alive:true,warning:this.groundRing(g,role==='elite'?1.8:1.35)});dynamic.add(g);
      }
      // Optional local obstacle encounters, away from the cave and cross-region trails.
      const hazardKinds:Record<Biome,WorldHazard['kind']>={forest:'spitter',lava:'spitter',candy:'roll',crystal:'crusher',sky:'sweep',castle:'crusher',ice:'roll',desert:'roll',ocean:'spitter',haunted:'sweep',prehistoric:'roll',space:'sweep'};
      const hx=p.x+10,hz=p.z-6,hh=overworldHeight(hx,hz),kindHazard=hazardKinds[theme];
      const hazardGroup=this.group(hx,hh+.48,hz,region.root);
      let warning:T.Mesh|undefined;
      if(kindHazard==='sweep'){
        this.worldArt.ball(hazardGroup,palette.rock,0,0,0,.30,.50,.29);
        this.worldArt.cube(hazardGroup,palette.accent,0,.06,0,1.25,.13,.17);
      }else if(kindHazard==='crusher'){
        this.worldArt.cube(hazardGroup,palette.rock,0,0,0,.65,1.1,.65);
        this.worldArt.gem(hazardGroup,palette.accent,0,.26,.68,.20,.23,.07);
        const zone=this.group(hx,hh,hz,region.root);warning=this.groundRing(zone,.98);warning.visible=true;dynamic.add(zone);
      }else{
        this.worldArt.ball(hazardGroup,palette.rock,0,0,0,.48,.48,.48);
        for(let i=0;i<5;i++)this.worldArt.ball(hazardGroup,palette.accent,Math.cos(i*1.256)*.36,Math.sin(i*1.256)*.36,.3,.12,.12,.12);
      }
      hazards.push({g:hazardGroup,x:hx,z:hz,h:hh,amp:1.18,phase:p.col+p.row*1.7,kind:kindHazard,cool:1.5,warning});
      dynamic.add(hazardGroup);
      const spot={x:p.x+5,z:p.z+2},h=overworldHeight(spot.x,spot.z);
      const kind=(['heal','shield','power','speed'] as const)[(p.row+p.col)%4];
      const pg=this.group(spot.x,h+.75,spot.z,region.root);
      this.worldArt.gem(pg,palette.accent,0,0,0,.26,.39,.26);
      this.worldArt.hoop(pg,0xffe9ca,0,0,0,.38).rotation.x=Math.PI/2;
      powerups.push({g:pg,h,kind,taken:false});dynamic.add(pg);
      this.overworld.solids.addScene(court,[...p.coins,...placements,p.spawn,...missionClearance(region.expedition.plan),{x:spot.x,z:spot.z,h}]);
      const layout=discoveryLayout(p,(x,z,y)=>map.blocked(x,z,y),[...reserved,...placements,{x:hx,z:hz,h:hh},{x:spot.x,z:spot.z,h}]);
      const discovery=new RegionDiscovery(this.worldArt,region.root,theme,layout);this.discoveries.set(theme,discovery);dynamic.add(discovery.root);
      discovery.update(this.discoverySave(),new T.Vector3(10000,0,10000),this.time,0,false);
      const adventure=new AdventureRegion(this.worldArt,region.root,p,adventureLayout(p,(x,z,y)=>map.blocked(x,z,y),[...reserved,...placements,...layout.tasks,layout.map,layout.entrance]));
      map.solids.addScene(adventure.shop);
      const raid=raidLayout(p,(x,z,y)=>map.blocked(x,z,y),[...reserved,...placements,...layout.tasks,layout.map,layout.entrance,
        adventure.layout.shop,...adventure.layout.resources,...adventure.layout.routes.flat()]);
      const camp=new RescueCamp(this.worldArt,region.root,p,raid);
      this.camps.set(theme,camp);dynamic.add(camp.root);
      adventure.nextEvent=this.time+15;this.adventures.set(theme,adventure);dynamic.add(adventure.root);
      this.batchStatic(region.root,dynamic);
      court.name='guardian-court-'+theme;
    }
    this.stageInfo[OPEN_WORLD_STAGE]={name:START_REGION.name,world:root,coins,enemies,powerups,hazards,spawn:[START_REGION.spawn.x,0,START_REGION.spawn.z],sky:ENVIRONMENT.forest.sky,water:ENVIRONMENT.forest.sea,theme:'forest',goal:'Explore all twelve interconnected regions, discover caves and defeat their guardians.'};
    root.visible=false;
  }

  private syncOverworld(force=false){
    if(this.stage!==OPEN_WORLD_STAGE||!this.overworld||this.activeVault)return;
    const pos=this.player.position,region=this.overworld.region(pos.x,pos.z),p=region.plan;
    this.overworld.updateVisibility(pos.x,pos.z,this.budget.tier==='low'?46:58);
    if(!force&&this.openRegion===p.theme)return;
    const info=this.currentStage();this.openRegion=p.theme;
    // State is updated in place: no stage change, teleport, reset, or loading screen.
    const previous=info.fight;if(previous){this.selectBossVisual(previous,1);previous.ring.visible=false;previous.stars.forEach(s=>s.visible=false);}
    if(this.shot?.kind==='transform')this.shot=null;this.bossReveal?.hide();
    this.clearOrbs();this.deathTime=0;
    info.name=p.name;info.theme=p.theme;info.expedition=region.expedition;
    info.spawn=[p.spawn.x,p.spawn.h,p.spawn.z];
    const open=this.profile.openWorld;
    const boss=this.overworldFights.get(p.theme)!;
    info.fight=open.bosses.includes(p.theme)?null:boss;
    boss.g.visible=!!info.fight;
    if(info.fight)this.resetFight();else{this.bossDefeated=true;this.bossAwake=false;this.bossStunned=false;}
    const first=!open.visited.includes(p.theme);
    if(first){
      open.visited.push(p.theme);this.profile.xp+=10;
      if(!force&&!this.reducedMotion&&!this.compatibilityMode){
        const duration=entrances[p.theme][5];this.shot={kind:'crossing',duration,remaining:duration};
      }
    }
    if(open.region!==p.theme)delete open.checkpoint;
    open.region=p.theme;saveProfile(this.profile);
    this.applyBiomeLook(p.theme);this.keyLight?.position.set(pos.x-12,19,pos.z+10);this.keyLight?.target.position.set(pos.x,0,pos.z);this.atmosphere?.position.set(pos.x,0,pos.z);this.toast(first?'Discovered '+p.name+'! +10 XP':'Entering '+p.name);
    this.emitHud(true);
  }

  private nextCheckpoint=0;
  private rememberWorldPosition(force=false){
    if(this.stage!==OPEN_WORLD_STAGE||!this.overworld||this.activeVault||this.mounted||this.diving||
      !this.grounded||this.detected||this.bossAwake&&!this.bossDefeated||this.health<=0)return;
    if(!force&&this.time<this.nextCheckpoint)return;
    this.nextCheckpoint=this.time+4;
    const {x,y,z}=this.player.position,open=this.profile.openWorld,info=this.currentStage();
    if(open.checkpoint&&Math.hypot(open.checkpoint.x-x,open.checkpoint.z-z)<.3)return;
    if(this.camp()?.unsafeCheckpoint(x,z))return;
    const h=safeGround(this.overworld,open.region,{x,z},info.enemies,info.hazards);
    if(h===undefined||Math.abs(y-h)>.12)return;
    open.checkpoint={x,z};saveProfile(this.profile);
  }

  private resetOverworld(){
    if(!this.overworld)return;
    for(const camp of this.camps.values())camp.reset(this.profile);
    if(this.village)this.village.fishing.bite=0;
    this.petReady=0;
    const open=this.profile.openWorld;
    const p=REGION_PLANS.find(r=>r.theme===open.region)??START_REGION;
    this.player.position.set(p.spawn.x,p.spawn.h,p.spawn.z);
    for(const r of this.overworld.regions){
      r.expedition.reset(open.quests.includes(r.plan.theme),this.profile.caveCaches.includes(cacheId(r.plan.theme)));
      this.discoveries.get(r.plan.theme)?.update(this.discoverySave(),new T.Vector3(10000,0,10000),this.time,0,false);
      const boss=this.overworldFights.get(r.plan.theme)!;boss.g.visible=!open.bosses.includes(r.plan.theme);
      boss.g.position.set(boss.x,boss.base,boss.z);boss.b.scale.set(1,1,1);
      boss.ring.visible=false;boss.stars.forEach(s=>s.visible=false);
    }
    if(open.checkpoint){
      const info=this.currentStage();
      const y=safeGround(this.overworld,open.region,open.checkpoint,info.enemies,info.hazards);
      if(y!==undefined&&!this.camps.get(open.region)?.unsafeCheckpoint(open.checkpoint.x,open.checkpoint.z))this.player.position.set(open.checkpoint.x,y,open.checkpoint.z);
      else delete open.checkpoint;
    }
    this.nextCheckpoint=this.time+4;
    this.openRegion=undefined;this.syncOverworld(true);
    this.village?.tick(this.player.position,this.profile.village,this.time,Date.now(),false);
  }

  private sound(cue:Cue,pitch=1,at?:T.Vector3){
    if(!this.muted)this.audio?.play(cue,pitch,at);
  }
  private contactSound(distance:number){
    if(!this.grounded||this.diving||this.mounted||this.dodgeTime>0){this.stepDistance=0;return;}
    this.stepDistance+=Math.min(.42,distance);
    const stride=this.keys.shift?1.64:this.sneaking?.96:1.23;
    if(this.stepDistance<stride)return;
    this.stepDistance%=stride;
    this.rightFoot=!this.rightFoot;
    const theme=this.currentStage().theme;
    const cue=this.sneaking?'sneak':this.locomotion==='swim'?'swim':theme==='ice'||theme==='desert'?'snow':'step';
    this.sound(cue,this.rightFoot?1.04:.95);
  }

  private toast(msg: string): void {
    this.toastMessage = msg;
    this.toastVisible = true;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastVisible = false;
      this.emitHud(true);
    }, 1800);
    this.emitHud(true);
  }

  private burst(pos:T.Vector3,kind:BurstKind='gold'){
    this.chips.emit(pos,kind,this.budget.mobile||this.budget.tier==='low',this.reducedMotion);
  }
  private signal(label:string,kind:NonNullable<HudSnapshot['feedback']>['kind']){
    if(this.wardrobe.haptics&&!this.paused&&this.time>=this.nextPulse){
      pulse(kind);
      this.nextPulse=this.time+.10;
    }
    this.feedback={label,kind,serial:++this.feedbackSerial};
    this.feedbackUntil=this.time+.58;
    this.emitHud(true);
  }
  private connects(target:T.Object3D){
    return inSwing(this.player.position,this.player.rotation.y,target.position,this.attackBonus);
  }
  private impact(target:T.Object3D,amount:number,boss=false){
    if(amount<=0)return;
    const point=target.position.clone();point.y+=boss?1.38:.62;
    const heavy=boss||this.attackBonus>0||this.comboDamage===2||this.counterStrike;
    this.burst(point,this.attackBonus===2?'magic':'clay');
    this.impactTime=Math.max(this.impactTime,hitPause(heavy?1:0,this.comboDamage===2||this.counterStrike,this.reducedMotion));
    if(heavy&&!this.reducedMotion)this.cameraShake=Math.max(this.cameraShake,.12);
    this.sound(boss?'boss':heavy?'smash':'hit',1,point);
    const tag=this.counterStrike?'COUNTER':this.comboDamage===2?'FINISHER':this.combo.count>1?this.combo.count+'× HIT':'HIT';
    this.signal(tag+'  −'+amount,this.counterStrike?'counter':'hit');
  }

  private spawnOrb(
    x: number,
    y: number,
    z: number,
    angle: number,
    speed: number,
    kind: 'spore' | 'ice',
  ): void {
    const m = this.blob(kind === 'ice' ? this.ice : this.orange, x, y, z, 0.22, 0.22, 0.22);
    m.castShadow = false;
    this.projectiles.push({
      m,
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      life: 2.2,
      kind,
    });
  }

  private clearOrbs(): void {
    for (const p of this.projectiles) this.scene.remove(p.m);
    this.projectiles.length = 0;
    this.chargeWarning.visible = false;
    this.bossTargetWarning.visible=false;
  }

  private tickOrbs(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const ox=p.m.position.x,oz=p.m.position.z,nx=ox+p.vx*dt,nz=oz+p.vz*dt;
      if(!this.clearCombatLine(ox,p.m.position.y,oz,nx,p.m.position.y,nz,true))p.life=0;
      else {p.m.position.x=nx;p.m.position.z=nz;}
      p.m.rotation.x += dt * 7;
      if (
        p.life>0&&Math.hypot(
          p.m.position.x - this.player.position.x,
          p.m.position.z - this.player.position.z,
        ) < 0.72 &&
        Math.abs(p.m.position.y - this.player.position.y - 0.75) < 0.85
      ) {
        this.hurt();
        p.life = 0;
      }
      if (p.life <= 0) {
        this.scene.remove(p.m);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private currentStage(): StageEntry {
    return this.stageInfo[this.stage]!;
  }

  private activeExpedition(){
    const site=this.currentStage()?.expedition;
    return site?.root.visible?site:undefined;
  }
  private expeditionEvent(event:ExpeditionEvent){
    if(event.at&&event.debris){
      const d=event.debris,at=new T.Vector3(event.at.x,event.at.h+(d.kind==='gate'?1:.45),event.at.z);
      const kick=awayImpulse(at.x,at.z,this.player.position.x,this.player.position.z,d.kind==='gate'?3.4:4.6,this.player.rotation.y);
      this.debris.spawn(this.scene,at,[this.worldArt.mat(d.color),this.worldArt.mat(d.trim)],kick,this.reducedMotion?5:d.kind==='gate'?22:12);
      if(!this.reducedMotion)this.cameraShake=Math.max(this.cameraShake,.13);
    }else if(event.at)this.burst(new T.Vector3(event.at.x,event.at.h+.5,event.at.z));
    if(event.dialogue==='offer'||event.dialogue==='progress')this.tracked='cave';
    if(event.cache){
      const loot=claimCache(this.profile,this.currentStage().theme??'forest',this.stage===OPEN_WORLD_STAGE?undefined:this.stage);
      if(loot){event.message=loot;saveProfile(this.profile);}
    }
    if(event.heal)this.health=Math.min(this.maxHealth(),this.health+1);
    if(event.reward){
      const theme=this.currentStage().theme||'forest',open=this.profile.openWorld;
      if(this.stage===OPEN_WORLD_STAGE){
        if(!open.quests.includes(theme)){open.quests.push(theme);this.profile.coins+=event.reward;this.profile.xp+=25;saveProfile(this.profile);}
      }else if(!questClaimed(this.profile.secretMissions,this.stage)){
        this.profile.secretMissions=claimQuest(this.profile.secretMissions,this.stage);
        this.profile.coins+=event.reward;this.profile.xp+=25;saveProfile(this.profile);
      }
    }
    if(event.message){this.toast(event.message);this.sound(event.debris?'break':(event.reward||event.cache)?'reward':'step');this.emitHud(true);}
    if(event.dialogue)this.learnAction('talk');
    if(event.dialogue){const site=this.activeExpedition();if(site){const p=site.plan;this.showStory(guideScene(this.currentStage().theme??'forest',p.guide,event.message,event.dialogue),new T.Vector3(p.npc.x,p.npc.h,p.npc.z));}}
  }
  public interact(){
    if(!this.playing())return;
    if(this.mounted){this.toast('Dismount before exploring or interacting.');return;}
    const action=this.villageAction();
    if(action?.forge){this.toggleAdventure();return;}
    const result=action?.run()??this.camp()?.release(this.profile,this.player.position);
    if(result){
      if(result.heal)this.health=this.maxHealth();
      if(result.ok){
        saveProfile(this.profile);this.sound('reward');
        this.village?.tick(this.player.position,this.profile.village,this.time,Date.now(),false);
      }
      this.toast(result.message);this.emitHud(true);return;
    }
    if(this.adventureInteract())return;
    if(this.discoveryInteract())return;
    const site=this.activeExpedition();if(site)this.expeditionEvent(site.act(this.player.position));
  }

  private currentScore(): number {
    if(this.activeVault)return 0;
    return this.stage === 1
      ? this.score
      : this.stage === 2
        ? this.reefScore
        : this.extraScore;
  }

  private stageExit(): ExitArch {
    return this.stage === 3
      ? this.canyonExit
      : this.stage === 4
        ? this.frostExit
        : this.currentStage().exit!;
  }

  private hasBoss(): boolean {
    return this.stage === 2 || this.stage === 4 || !!this.currentStage().fight;
  }

  private canFight(): boolean {
    return this.stage === 2 || this.stage === 4 || this.stage >= 5;
  }

  private floorList(): PlatformFloor[] {
    return this.stage === 3
      ? this.canyonFloors
      : this.stage === 4
        ? this.frostFloors
        : this.currentStage().floors || [];
  }

  private activeBoss(): BossFight {
    return this.stage === 2
      ? this.mushroomFight
      : this.stage === 4
        ? this.iceFight
        : this.currentStage().fight!;
  }

  private weapon() {
    return WEAPON_INFO[this.wardrobe.weapon] || WEAPON_INFO.sword;
  }

  private maxHealth(){return (this.wardrobe.hero==='titan'?5:3)+(this.ability('ward')?1:0)+(this.skill('vitality')?1:0);}
  private awardKill(index:number,elite=false){
    const source=this.challengeMode==='survival'?this.survivalWave+'-'+index:index;
    return payReward(this.profile,'guard',this.stage,source,elite);
  }
  private styleElite(g:T.Group,b:T.Group,theme:Biome){
    g.scale.setScalar(1.42);const accent=BIOME_ART[theme].colors[1];
    this.worldArt.hoop(b,0xf6cd72,0,1.06,0,.35).rotation.x=Math.PI/2;
    for(const side of [-1,1]){this.worldArt.cube(b,accent,side*.43,.66,0,.20,.19,.23);this.worldArt.gem(b,0xf9db8b,side*.44,.84,0,.12,.17,.12);}
  }
  private confirmHit(){
    if(this.swingConfirmed)return;this.swingConfirmed=true;
    this.learnAction('hit');
    this.combo=confirmCombo(this.combo,this.time,this.attackBonus);
    if(this.comboDamage===2)this.toast('FINISHER! '+this.combo.count+' hit combo');
  }
  public toggleSneak(){
    if(this.paused||this.mounted||this.overlayVisible||this.wardrobeVisible||this.shopVisible||!this.grounded)return;
    this.sneaking=!this.sneaking;this.emitHud(true);
  }
  private attackRange(kind=this.attackBonus): number {
    return this.weapon().range + (this.powerTime > 0 ? 0.45 : 0)+(this.wardrobe.hero==='mage' ? .65:0)+(kind>1 ? .8:0)+(this.skill('mastery')?.35:0);
  }

  private attackDamage(): number {
    return (this.counterStrike?2:0)+this.weapon().damage + (this.powerTime > 0 ? 1 : 0)+this.attackBonus+this.comboDamage+(this.wardrobe.hero==='titan'?1:0)+(this.attackBonus>0&&this.ability('power')?1:0)+(this.profile?.adventure?.upgrades[this.wardrobe.weapon]??0)+(this.skill('strength')?1:0);
  }

  private hasPack(id: StoreProductId): boolean {
    return !!this.storeState.items?.[id]?.owned;
  }

  private allowedOption(
    key: 'coat' | 'hat' | 'weapon',
    val: string,
  ): boolean {
    if (key === 'coat') {
      const opt = COAT_OPTIONS.find((o) => o.value === val);
      return !opt?.pack || this.hasPack(opt.pack);
    }
    if (key === 'hat') {
      const opt = HAT_OPTIONS.find((o) => o.value === val);
      return !opt?.pack || this.hasPack(opt.pack);
    }
    if(legendary(val))return this.profile.village.legends.includes(val);
    if(isForgeWeapon(val))return !!this.profile.adventure?.forged.includes(val);
    const opt = WEAPON_OPTIONS.find((o) => o.value === val);
    return !!opt&&(!opt.pack || this.hasPack(opt.pack));
  }

  private enforceWardrobe(): void {
    if (!this.allowedOption('coat', this.wardrobe.coat)) {
      this.wardrobe.coat = 'teal';
    }
    if (!this.allowedOption('hat', this.wardrobe.hat)) {
      this.wardrobe.hat = 'gold';
    }
    if (!this.allowedOption('weapon', this.wardrobe.weapon)) {
      this.wardrobe.weapon = 'sword';
    }
  }

  private applyWardrobe(): void {
    if (this.storeSynced||!window.ClayStore) this.enforceWardrobe();
    this.teal.color.setHex(COAT_COLORS[this.wardrobe.coat] || COAT_COLORS.teal);
    this.hatMat.color.setHex(HAT_COLORS[this.wardrobe.hat] || HAT_COLORS.gold);
    for (const name in this.equipMeshes) {
      this.equipMeshes[name].visible = name === this.wardrobe.weapon;
    }
    const hero=HEROES.find(h=>h.id===this.wardrobe.hero)||HEROES[0];
    this.heroSkin.color.setHex(hero.color);
    void this.selectRig(hero.id);
    this.applyBiomeLook(this.currentStage().theme||'forest');
    this.suits.forEach((suit,id)=>suit.visible=id===hero.id);
    for(const id of Object.keys(this.heroVariants))this.heroVariants[id].visible=id===hero.id;
    this.petModel.visible=this.wardrobe.pet!=='none';
    this.petCast.forEach((obj,id)=>obj.visible=id===this.wardrobe.pet);
    this.petColor.color.setHex(PETS.find(p=>p.id===this.wardrobe.pet)?.color||0xd9965d);
    this.health=Math.min(this.health,this.maxHealth());
    this.scarf.visible = this.wardrobe.accessory === 'scarf';
    this.goggles.visible = this.wardrobe.accessory === 'goggles';
    this.budget.configure(this.compatibilityMode?'low':this.wardrobe.graphics,this.wardrobe.adaptive);
    this.resize();
    writeSave('claytopia.wardrobe',this.wardrobe);
    this.emitHud(true);
  }

  private storyFor(n: number): string {
    return n <= 10 ? STORY_FIRST[n - 1] : this.stageInfo[n]?.lore || '';
  }

  private firstUncleared(): number {
    for (let n = 1; n <= TOTAL_LEVELS; n++) {
      if (!this.completed.has(n)) return n;
    }
    return 1;
  }

  private selectBossVisual(b:BossFight,phase:BossPhase){
    if((b.visualForm??1)===phase)return false;
    if(!b.initialRig)b.initialRig={body:b.b,arms:b.arms,eyes:b.eyes??[],brows:b.brows??[]};
    const rig=phase===1?b.initialRig:this.studio?.creature(b.visualTheme??this.currentStage().theme??'forest',phase===2?'Form2':'Form3',b.g);
    if(!rig)return false; // compatibility mode retains its procedural body
    if(b.b!==b.initialRig.body)disposeCreature(b.b);b.b.removeFromParent();b.g.add(rig.body);
    Object.assign(b,{b:rig.body,arms:rig.arms,eyes:rig.eyes,brows:rig.brows,visualForm:phase});
    return true;
  }

  private resetFight(): void {
    const b = this.activeBoss();
    this.selectBossVisual(b,1);
    this.bossHP = b.max;this.bossForm=1;this.transformRemaining=0;this.transformLength=0;
    if(this.shot?.kind==='transform')this.shot=null;this.bossReveal?.hide();
    this.bossAwake = false;
    this.bossStunned = false;
    this.bossDefeated = false;
    this.bossPhaseText = 'Approaching';
    this.battleState = {
      phase: 'approach',
      elapsed: 0,
      round: 0,
      move: 'fan',targetX:0,targetZ:0,fired:0,
      heading: 0,
      hit: false,
    };
    b.g.visible = true;
    this.impulses.delete(b.g);
    b.g.position.set(b.x, b.base, b.z);
    b.b.scale.copy(b.restScale??new T.Vector3(1,1,1));b.b.rotation.set(0,0,0);b.b.position.y=0;
    resetCreature(b.b);b.arms.forEach(a=>a.rotation.set(0,0,0));this.deathTime=0;
    b.ring.visible = false;
    for (const s of b.stars) s.visible = false;
    this.clearOrbs();
  }

  private safeBossMove(b: BossFight, dx: number, dz: number): void {
    const x = b.g.position.x + dx;
    const z = b.g.position.z + dz;
    if(sweptBlocked(b.g.position.x,b.g.position.z,x,z,b.base,(xx,zz,y)=>this.wallBlocked(xx,zz,y)))return;
    if (this.stage === 2) {
      if ((x / 8.1) ** 2 + ((z + 9) / 4.45) ** 2 < 1) {
        b.g.position.x = x;
        b.g.position.z = z;
      }
    } else if (this.stage === 4) {
      if ((x / 4.65) ** 2 + ((z + 9) / 3.35) ** 2 < 1) {
        b.g.position.x = x;
        b.g.position.z = z;
      }
    } else if (
      b.arena &&
      Math.hypot(x - b.arena.x, z - b.arena.z) < b.arena.r - 0.75
    ) {
      b.g.position.x = x;
      b.g.position.z = z;
    }
  }

  private moveFerries(t: number): void {
    for (let i = 0; i < this.ferries.length; i++) {
      const f = this.ferries[i];
      const ox = f.x;
      const oz = f.z;
      f.x = (i ? 3.2 : 0) + Math.sin(t * 0.61 + f.phase) * 0.52;
      f.z = Math.cos(t * 0.85 + f.phase) * 3.15;
      f.g.position.set(f.x, 0, f.z);
      if (
        this.stage === 2 &&
        this.grounded &&
        Math.abs(this.player.position.y - f.h) < 0.12 &&
        Math.hypot(this.player.position.x - ox, this.player.position.z - oz) <
          f.r - 0.04
      ) {
        this.player.position.x += f.x - ox;
        this.player.position.z += f.z - oz;
      }
    }
  }

  private moveIce(t: number): void {
    for (const f of this.iceFloes) {
      const ox = f.x;
      f.x = Math.sin(t * 0.85 + (f.baseZ ?? f.z)) * 1.9;
      f.g.position.x = f.x;
      if (
        this.grounded &&
        Math.abs(this.player.position.y - f.h) < 0.12 &&
        Math.hypot(this.player.position.x - ox, this.player.position.z - f.z) <
          f.r - 0.04
      ) {
        this.player.position.x += f.x - ox;
      }
    }
  }

  private moveNewPlatforms(t: number): void {
    for (const f of this.currentStage().moving || []) {
      const ox = f.x;
      const oz = f.z;
      const [ax,az,speed]=f.motion??[1.15,.65,.92];
      const phase=t*speed+f.phase;
      f.x=(f.baseX??f.x)+Math.sin(phase)*ax;
      f.z=(f.baseZ??f.z)+(f.motion?Math.sin(phase):Math.cos(t*.62+f.phase))*az;
      f.g.position.x = f.x;
      f.g.position.z = f.z;
      if (
        this.grounded &&
        Math.abs(this.player.position.y - f.h) < 0.12 &&
        Math.hypot(this.player.position.x - ox, this.player.position.z - oz) <
          f.r - 0.04
      ) {
        this.player.position.x += f.x - ox;
        this.player.position.z += f.z - oz;
      }
    }
  }

  private floorContains(p:PlatformFloor,x:number,z:number){
    if(p.disabled)return false;
    const xx=Math.abs(x-p.x)/(p.r-.07),zz=Math.abs(z-p.z)/(p.rz-.07);
    return p.shape==='box'?xx<1&&zz<1:xx*xx+zz*zz<1;
  }
  private scenery(){
    if(this.activeVault)return undefined;
    return this.stage===OPEN_WORLD_STAGE?this.overworld?.solids:this.currentStage().solids;
  }
  private staticBlocked(x:number,z:number,y:number,from?:T.Vector3){
    if(this.activeVault)return this.activeVault.room.blocked(x,z);
    if(this.stage===OPEN_WORLD_STAGE){
      if(inVillage(x,z))return villageFloor(x,z)<0||!!this.village?.blocked(this.profile.village,x,z,y);
      if(!inOverworld(x,z,.35)||this.camp()?.blocks(x,z,y))return true;
      return !!this.overworld?.solids.blocked(x,z,y)||!!this.overworld?.regions.some(r=>Math.hypot(r.plan.x-x,r.plan.z-z)<23&&r.expedition.blocked(x,z,y));
    }
    if(this.stage===1&&this.gateFace.visible&&Math.abs(x)<1.26&&Math.abs(z+8.91)<.39&&y<2.1)return true;
    if(this.activeExpedition()?.blocked(x,z,y)||this.scenery()?.blocked(x,z,y,from))return true;
    return (this.currentStage().design?.walls||[]).some(([wx,wz,wy,w,d,h])=>Math.abs(x-wx)<w/2+.20&&Math.abs(z-wz)<d/2+.20&&y<wy+h-.08&&y+1.2>wy);
  }
  private cameraBlocked(x:number,y:number,z:number,r=.20,combat=false){
    if(this.activeVault)return this.activeVault.room.cameraBlocked(x,y,z,r);
    const floor=this.heightAt(x,z);
    if(floor>-4&&y<floor+r)return true;
    if(this.scenery()?.pointBlocked(x,y,z,r))return true;
    if(this.stage===OPEN_WORLD_STAGE){
      if(this.camp()?.blocks(x,z,y,r)||inVillage(x,z)&&this.village?.blocked(this.profile.village,x,z,y,r))return true;
      if(this.overworld?.regions.some(q=>Math.hypot(q.plan.x-x,q.plan.z-z)<23&&q.expedition.cameraBlocked(x,y,z,r,combat)))return true;
    }else if(this.activeExpedition()?.cameraBlocked(x,y,z,r,combat))return true;
    if(this.stage===1&&this.gateFace.visible&&Math.abs(x)<1.1+r&&Math.abs(z+8.91)<.18+r&&y+r>0&&y-r<2.1)return true;
    return (this.currentStage().design?.walls||[]).some(([wx,wz,wy,w,d,h])=>Math.abs(x-wx)<w/2+r&&Math.abs(z-wz)<d/2+r&&y+r>wy&&y-r<wy+h);
  }
  private wallBlocked(x:number,z:number,y:number,from?:T.Vector3){
    if(this.activeVault)return this.activeVault.room.blocked(x,z);
    if(this.stage===OPEN_WORLD_STAGE){
      if(inVillage(x,z))return this.staticBlocked(x,z,y);
      return !!this.camp()?.blocks(x,z,y)||!!this.overworld?.blocked(x,z,y,from);
    }
    return this.staticBlocked(x,z,y,from)||!!this.activeExpedition()?.objectBlocked(x,z,y,from);
  }
  private clearCombatLine(x:number,y:number,z:number,tx:number,ty:number,tz:number,includeEnd=false){
    const n=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y,tz-z)/.14));
    for(let i=1;i<=(includeEnd?n:n-1);i++){
      const t=i/n;if(this.cameraBlocked(x+(tx-x)*t,y+(ty-y)*t,z+(tz-z)*t,.09,true))return false;
    }
    return true;
  }
  private enemyLine(g:T.Group,base:number){
    const p=this.player.position;
    return this.clearCombatLine(g.position.x,base+.72,g.position.z,p.x,p.y+.72,p.z);
  }
  private enemyNav(g:T.Group,base:number,goal:NavPoint,speed:number,dt:number){
    const memory=this.nav.get(g)??navMemory();this.nav.set(g,memory);
    const from={x:g.position.x,z:g.position.z},continuous=this.stage===OPEN_WORLD_STAGE;
    const walk=(a:NavPoint,b:NavPoint)=>{
      const h=this.heightAt(b.x,b.z),old=this.heightAt(a.x,a.z);
      return h>-3&&old>-3&&Math.abs(h-old)<(continuous&&(traversalAt(b.x,b.z)||traversalAt(a.x,a.z))?.65:continuous?.21:.13)&&(continuous||Math.abs(h-base)<.13)&&!this.wallBlocked(b.x,b.z,h);
    };
    const before=memory.replanAt,way=nextWaypoint(memory,from,goal,this.time,walk,this.navBudget>0);
    if(memory.replanAt!==before)this.navBudget--;
    if(!way)return false;
    const dx=way.x-from.x,dz=way.z-from.z,d=Math.hypot(dx,dz);if(d<.02)return false;
    const traversal=continuous?traversalAt(from.x,from.z):undefined;const step=Math.min(d,dt*speed*(traversal?.65:1)),nx=from.x+dx/d*step,nz=from.z+dz/d*step;
    if(!clearWalk(from,{x:nx,z:nz},walk)){memory.route=[];memory.replanAt=0;return false;}
    g.position.x=nx;g.position.z=nz;g.rotation.y=Math.atan2(dx,dz);
    if(continuous)g.position.y=traversalAt(nx,nz)==='swim'?SWIM_SITE.water-.19:this.heightAt(nx,nz);
    return true;
  }
  /** Impact translation is swept and restricted to ground; bosses retain arena bounds. */
  private knockback(g:T.Group,strength:number){
    this.impulses.set(g,awayImpulse(g.position.x,g.position.z,this.player.position.x,this.player.position.z,strength,this.player.rotation.y));
  }
  private tickKnockback(g:T.Group,dt:number,height:number,boss?:BossFight){
    const v=this.impulses.get(g);if(!v)return false;
    const x=g.position.x,z=g.position.z;
    if(boss)this.safeBossMove(boss,v.vx*dt,v.vz*dt);
    else{
      const p=slideMove(x,z,v.vx*dt,v.vz*dt,(nx,nz)=>Math.abs(this.heightAt(nx,nz)-height)<.25&&!this.wallBlocked(nx,nz,height));
      g.position.x=p.x;g.position.z=p.z;
    }
    if(Math.hypot(g.position.x-x,g.position.z-z)<.001||!dampImpulse(v,dt,boss?12:8))this.impulses.delete(g);
    return true;
  }
  private tileTick(dt:number){
    const p=this.player.position;
    for(const t of this.currentStage().tiles||[]){
      const f=t.floor;t.cool=Math.max(0,t.cool-dt);
      if(f.disabled){
        t.rest-=dt;
        if(t.rest<=0){f.disabled=false;t.elapsed=0;t.g.visible=true;t.g.position.set(f.x,f.h,f.z);t.g.rotation.z=0;}
        continue;
      }
      const on=this.grounded&&Math.abs(p.y-f.h)<.12&&this.floorContains(f,p.x,p.z);
      if(f.effect==='spring'&&on&&Math.hypot(p.x-f.x,p.z-f.z)<.85&&t.cool===0){
        this.vy=12.7;this.grounded=false;this.jumps=1;t.cool=.8;this.toast('Spring boost!');this.landSpring=1;
      }
      if(f.effect==='crumble'&&(on||t.elapsed>0)){
        t.elapsed+=dt;t.g.rotation.z=Math.sin(t.elapsed*34)*.025;t.g.position.y=f.h-Math.min(.08,t.elapsed*.05);
        if(t.elapsed>=1.65){f.disabled=true;t.rest=3;t.g.visible=false;if(on)this.grounded=false;this.toast('Platform collapsed!');}
      }
    }
    for(const m of this.currentStage().markers||[]){
      if(m.done)continue;
      m.mesh.rotation.y+=dt*1.4;
      if(Math.hypot(p.x-m.x,p.z-m.z)<.95&&Math.abs(p.y-m.h)<.9){
        m.done=true;
        if(this.currentStage().design?.objective==='switches')m.mesh.material=this.leaf2;else m.g.visible=false;
        this.burst(m.g.position.clone().add(new T.Vector3(0,.5,0)));
        this.toast(this.missionProgress());this.emitHud(true);
      }
    }
  }
  private missionReady(){
    const info=this.currentStage();
    if(this.challengeMode==='treasure'&&this.treasures<3)return false;
    if(this.hasBoss()&&!this.bossDefeated)return false;
    switch(info.design?.objective){
      case 'switches':case 'relics':return !!info.markers?.every(m=>m.done);
      case 'guards':return !!info.enemies?.every(e=>!e.alive);
      case 'race':return this.challengeElapsed<(info.design.timeLimit??90);
      case 'boss':return this.bossDefeated;
      default:return this.currentScore()===info.coins.length;
    }
  }
  private missionProgress(){
    if(this.activeVault)return this.activeVault.room.state.solved?'SECRET GUARDIAN':'RUNIC SEAL';
    if(this.stage===OPEN_WORLD_STAGE)return this.profile.openWorld.visited.length+'/12 regions · '+this.profile.openWorld.bosses.length+'/12 guardians';
    const info=this.currentStage(),d=info.design;
    if(!d)return '';
    if(d.objective==='race')return 'TIME LEFT · '+Math.max(0,Math.ceil((d.timeLimit??90)-this.challengeElapsed))+'s';
    if(this.missionReady())return 'GATE OPEN';
    if(d.objective==='guards')return 'GUARDS · '+(info.enemies||[]).filter(e=>!e.alive).length+'/'+(info.enemies||[]).length;
    if(d.objective==='relics'||d.objective==='switches')return (d.objective==='relics'?'RELICS':'RUNESTONES')+' · '+(info.markers||[]).filter(m=>m.done).length+'/'+(info.markers||[]).length;
    if(d.objective==='boss')return 'DEFEAT THE GUARDIAN';
    return 'COINS · '+this.currentScore()+'/'+info.coins.length;
  }
  private heightAt(x: number, z: number): number {
    if(this.activeVault)return this.activeVault.room.height(x,z);
    if(this.stage===OPEN_WORLD_STAGE)return inVillage(x,z)?villageFloor(x,z):overworldHeight(x,z);
    const side=this.activeExpedition()?.plan.floors.find(p=>this.floorContains(p,x,z));
    if(side)return side.h;
    if (this.stage >= 5) {
      let h = -5;
      const info = this.currentStage();
      for (const p of info.floors || []) {
        if (this.floorContains(p,x,z)) {
          h = Math.max(h, p.h);
        }
      }
      for (const f of info.moving || []) {
        if (Math.hypot(x - f.x, z - f.z) < f.r - 0.04) h = Math.max(h, f.h);
      }
      return h;
    }
    if (this.stage === 3 || this.stage === 4) {
      let h = -5;
      const list = this.stage === 3 ? this.canyonFloors : this.frostFloors;
      for (const p of list) {
        if (((x - p.x) / (p.r - 0.07)) ** 2 + ((z - p.z) / (p.rz - 0.07)) ** 2 < 1) {
          h = Math.max(h, p.h);
        }
      }
      if (this.stage === 4) {
        for (const f of this.iceFloes) {
          if (Math.hypot(x - f.x, z - f.z) < f.r - 0.04) h = Math.max(h, f.h);
        }
      }
      return h;
    }
    if (this.stage === 2) {
      let h =
        (x / 9.04) ** 2 + ((Math.abs(z) - 9) / 5.2) ** 2 < 1 ? 0 : -5;
      for (const f of this.ferries) {
        if (Math.hypot(x - f.x, z - f.z) < f.r - 0.04) h = Math.max(h, f.h);
      }
      return h;
    }
    let h = -5;
    if ((x / 12.35) ** 2 + (z / 12.05) ** 2 < 1) h = 0;
    for (const p of this.platforms) {
      if (Math.hypot(x - p.x, z - p.z) < p.r - 0.07) h = Math.max(h, p.h);
    }
    return h;
  }

  private respawn(): void {
    this.stopMount();this.diving=false;this.air=0;
    if(this.stage>=3&&this.checkpoint){
      const p=this.floorList()[this.checkpoint];
      if(!p||p.disabled||p.effect==='crumble'||this.wallBlocked(p.x,p.z,p.h))this.checkpoint=0;
    }
    const spot=this.profile.openWorld?.checkpoint;
    const ground=this.stage===OPEN_WORLD_STAGE&&!this.activeVault&&spot&&this.overworld
      ?safeGround(this.overworld,this.profile.openWorld.region,spot,this.currentStage().enemies,this.currentStage().hazards):undefined;
    if(spot&&ground!==undefined&&!this.camp()?.unsafeCheckpoint(spot.x,spot.z)&&!this.currentStage().enemies?.some(e=>e.alive&&Math.hypot(e.g.position.x-spot.x,e.g.position.z-spot.z)<4)){
      this.player.position.set(spot.x,ground,spot.z);
    } else if (this.stage === 2 && this.checkpoint && !this.wallBlocked(0,-6.2,0)) {
      this.player.position.set(0, 0, -6.2);
    } else if (this.stage === 3 && this.checkpoint) {
      const p = this.canyonFloors[this.checkpoint];
      this.player.position.set(p.x, p.h, p.z);
    } else if (this.stage >= 4 && this.checkpoint) {
      const p = this.floorList()[this.checkpoint];
      if (p) this.player.position.set(p.x, p.h, p.z);
      else this.player.position.set(...this.currentStage().spawn);
    } else {
      this.player.position.set(...this.currentStage().spawn);
    }
    this.petModel.position.copy(this.player.position).add(new T.Vector3(.8,.1,.4));
    this.velX = this.velZ = 0;this.locomotion=undefined;this.pendingImpact=undefined;this.strike=0;
    this.vy = 0;
    this.grounded = true;this.jumps=0;
    this.orbitSnap = true;
    this.toast('Splash! Back to safety.');
    this.sound('splash');
  }

  private hurt(): void {
    if (
      this.immunity > 0 ||
      this.won || this.finale ||
      this.dodgeTime > 0 ||
      this.shieldTime > 0
    ) {
      return;
    }
    const rules=this.combatRules();
    const guard=guardResult(this.time,this.guardAt,this.keys.control,this.blockCooldown,rules.parry);
    if(guard!=='hurt'){
      const perfect=guard==='parry';
      this.blockCooldown=perfect?1.25:2;this.immunity=perfect?.5:.3;
      if(perfect)this.counterUntil=this.time+1.6;
      this.burst(this.player.position.clone().add(new T.Vector3(0,.83,0)),'block');
      this.sound(perfect?'parry':'guard');
      this.signal(perfect?'PARRY · STRIKE NOW':'BLOCK',perfect?'counter':'guard');
      return;
    }
    this.health--;this.hitMotion=.36;this.pendingImpact=undefined;this.strike=0;this.combo=emptyCombo();this.bufferedAttack=null;this.sneaking=false;
    this.counterUntil=0;this.counterStrike=false;
    this.cameraShake = this.reducedMotion?0:0.18;
    this.burst(this.player.position.clone().add(new T.Vector3(0,.67,0)),'damage');
    this.immunity = rules.grace;
    this.sound('hurt');
    this.signal('−1 ♥','hurt');
    if (this.health <= 0) {
      if(this.challengeMode==='survival'||this.challengeMode==='trial'||this.challengeMode==='bossRush'){this.failChallenge('No hearts left');return;}
      this.outcome('retry');
      if(this.finale){this.emitHud(true);return;}
      this.health = this.maxHealth();
      this.respawn();
      this.toast('Try again! Your hearts are restored.');
    } else {
      this.toast(`Ouch! ${this.health} hearts left`);
    }
    this.emitHud(true);
  }

  private frostCombat(): void {
    for (const s of this.frostHazards) {
      s.g.position.x =
        Math.sin(this.time * 1.45 + s.phase) * (s.h === 0.35 ? 2.75 : 3.75);
      s.g.rotation.z = -this.time * 3.1;
      if (
        Math.hypot(
          this.player.position.x - s.g.position.x,
          this.player.position.z - s.z,
        ) < 0.86 &&
        this.player.position.y < s.h + 0.88
      ) {
        this.hurt();
      }
    }
  }

  private reefCombat(dt: number, attacking: boolean): void {
    if (this.player.position.z < -5.2 && this.grounded && !this.checkpoint) {
      this.checkpoint = 1;
      this.emitHud(true);
      this.toast('Checkpoint! The Mushroom King awaits.');
    }
    for (const e of this.critters) {
      if (!e.alive){if(e.deathAnimation){e.deathAnimation=Math.max(0,e.deathAnimation-dt);poseCreature(e.b,dt,'defeat');e.b.scale.y=damp(e.b.scale.y,.15,dt,9);if(!e.deathAnimation)e.g.visible=false;}continue;}
      e.hp ??= 2;
      e.state ??= 'patrol';
      e.timer ??= 0;
      e.angle ??= 0;
      e.timer += dt;
      const recoiling=this.tickKnockback(e.g,dt,0);e.b.rotation.x=damp(e.b.rotation.x,recoiling?-.18:0,dt,15);
      if(recoiling){poseCreature(e.b,dt,'hit');continue;}
      const dx = this.player.position.x - e.g.position.x;
      const dz = this.player.position.z - e.g.position.z;
      const d = Math.hypot(dx, dz);
      const visible=d<7.5&&this.enemyLine(e.g,0);
      const sameShore =
        this.player.position.z * e.z > 0 && Math.abs(this.player.position.z) > 3.9;
      if (e.state === 'patrol') {
        const a = this.time * 1.1 + e.phase;
        const tx = e.x + Math.sin(a) * 0.9;
        const tz = e.z + Math.cos(a) * 0.5;
        const step=slideMove(e.g.position.x,e.g.position.z,(tx-e.g.position.x)*dt*2.5,(tz-e.g.position.z)*dt*2.5,(x,z)=>this.heightAt(x,z)===0&&!this.wallBlocked(x,z,0));
        e.g.position.x=step.x;e.g.position.z=step.z;
        if (sameShore && d < 5.3&&detectHero(d,visible,Math.cos(Math.atan2(dx,dz)-e.g.rotation.y),this.sneaking,this.noiseUntil>this.time)) {
          e.state = 'chase';
          e.timer = 0;
        }
      } else if (e.state === 'chase') {
        if (!sameShore || d > 6.5) {
          e.state = 'patrol';
          e.timer = 0;
        } else if (d < 2.0&&visible) {
          e.state = 'windup';
          e.timer = 0;
          e.angle = Math.atan2(dx, dz);
        } else {
          this.enemyNav(e.g,0,this.player.position,2.4,dt);
        }
      } else if (e.state === 'windup' && e.timer > 0.65) {
        e.state = 'lunge';
        e.timer = 0;
      } else if (e.state === 'lunge') {
        const nx = e.g.position.x + Math.sin(e.angle) * dt * 5.8;
        const nz = e.g.position.z + Math.cos(e.angle) * dt * 5.8;
        if (this.heightAt(nx, nz) === 0&&!sweptBlocked(e.g.position.x,e.g.position.z,nx,nz,0,(x,z,y)=>this.wallBlocked(x,z,y))) {
          e.g.position.x = nx;
          e.g.position.z = nz;
        }
        if (d < 0.85 && visible&&this.player.position.y < 0.8) this.hurt();
        if (e.timer > 0.4) {
          e.state = 'recover';
          e.timer = 0;
        }
      } else if (e.state === 'recover' && e.timer > 0.65) {
        e.state = 'patrol';
        e.timer = 0;
      }
      if(e.state!=='patrol'&&sameShore&&d<6.5)this.detected=true;
      if(e.state==='patrol')e.g.rotation.y+=dt*.42;
      if(e.state!=='chase'&&e.state!=='patrol')e.g.rotation.y = e.state === 'lunge' ? e.angle : Math.atan2(dx, dz);
      e.g.position.y = Math.abs(Math.sin(this.time * 5 + e.phase)) * 0.08;
      e.b.scale.y =
        e.state === 'windup'
          ? 0.72 + Math.sin(this.time * 20) * 0.08
          : 1 + Math.sin(this.time * 8 + e.phase) * 0.1;
      poseCreature(e.b,dt,e.state==='windup'?'windup':e.state==='lunge'?'strike':e.state==='recover'?'recover':e.state==='chase'?'run':'walk',e.state==='chase'?2.4:1.1,e.state==='windup'?e.timer/.65:e.timer/.4,'forest');
      const stomp =
        d < 0.85 &&
        !this.grounded &&
        this.vy < 0 &&
        this.player.position.y > 0.55 &&
        this.player.position.y < 1.2;
      if (
        e.state !== 'recover' &&
        ((attacking && visible&&this.connects(e.g)&&d < this.attackRange() && this.player.position.y < 1.7) ||
          stomp)
      ) {
        const before=e.hp;
        e.hp = Math.max(0, e.hp - this.attackDamage());
        if(attacking)this.confirmHit();
        this.impact(e.g,before-e.hp);
        if(e.hp>0)this.knockback(e.g,4.0+this.attackBonus*1.7);
        e.state = 'recover';
        e.timer = 0;

        if (!this.grounded) this.vy = 5;
        if (e.hp <= 0) {
          this.awardKill(this.critters.indexOf(e));
          e.alive = false;this.nav.delete(e.g);this.impulses.delete(e.g);
          e.deathAnimation=.48;
          this.toast('Critter defeated!');
        } else {
          this.toast('One more hit!');
        }
      } else if (
        attacking && visible&&this.connects(e.g)&&
        d < this.attackRange() &&
        e.state === 'recover' &&
        e.timer > 0.18
      ) {
        const before=e.hp;
        e.hp = Math.max(0, e.hp - this.attackDamage());
        if(attacking)this.confirmHit();
        this.impact(e.g,before-e.hp);
        if(e.hp>0)this.knockback(e.g,4.0+this.attackBonus*1.7);
        if (e.hp <= 0) {
          this.awardKill(this.critters.indexOf(e));
          e.alive = false;this.nav.delete(e.g);this.impulses.delete(e.g);
          e.deathAnimation=.48;

        }
      }
    }
    this.bossBattle(dt, attacking);
  }

  private newWorldTick(dt: number, attacking: boolean): void {
    const info = this.currentStage();
    for (const s of info.hazards || []) {
      if (s.kind === 'sweep') {
        s.g.rotation.y = this.time * 1.8 + s.phase;
        const dx = this.player.position.x - s.x;
        const dz = this.player.position.z - s.z;
        const ang = s.g.rotation.y;
        const localX = dx * Math.cos(ang) - dz * Math.sin(ang);
        const localZ = dx * Math.sin(ang) + dz * Math.cos(ang);
        if (
          Math.abs(localX) < 1.25 &&
          Math.abs(localZ) < 0.42 &&
          Math.abs(this.player.position.y - s.h) < 0.62
        ) {
          this.hurt();
        }
      } else if(s.kind==='crusher'){
        const cycle=(this.time+s.phase)%3.8;
        s.g.position.y=s.h+.65+(cycle<2.3?2.7:cycle<2.65?2.7*(1-(cycle-2.3)/.35):cycle<3.2?0:2.7*(cycle-3.2)/.6);
        if(s.warning)s.warning.visible=cycle>1.25;
        if(cycle>=2.59&&cycle<=3.22&&Math.hypot(this.player.position.x-s.x,this.player.position.z-s.z)<.98&&Math.abs(this.player.position.y-s.h)<1.3)this.hurt();
      } else if (s.kind === 'spitter') {
        s.cool -= dt;
        s.g.rotation.y = this.time * 1.4;
        if (
          s.cool <= 0 &&
          Math.hypot(this.player.position.x - s.x, this.player.position.z - s.z) <
            5 &&
          Math.abs(this.player.position.y - s.h) < 1.2
        ) {
          s.cool = 2.75;
          this.spawnOrb(
            s.x,
            s.h + 0.65,
            s.z,
            Math.atan2(this.player.position.x - s.x, this.player.position.z - s.z),
            4.4,
            'spore',
          );
        }
      } else {
        s.g.position.x = s.x + Math.sin(this.time * 1.6 + s.phase) * s.amp;
        s.g.rotation.z = this.time * 3.5;
        if (
          Math.hypot(
            this.player.position.x - s.g.position.x,
            this.player.position.z - s.g.position.z,
          ) < 0.75 &&
          Math.abs(this.player.position.y - s.h) < 0.75
        ) {
          this.hurt();
        }
      }
    }
    const camp=this.camp();
    const roster=camp?[...(info.enemies??[]),...camp.enemies]:info.enemies??[];
    for(const e of roster){if(e.alive||!e.deathAnimation)continue;
      e.deathAnimation=Math.max(0,e.deathAnimation-dt);poseCreature(e.rig?.body??e.b,dt,'defeat');
      e.b.scale.y=damp(e.b.scale.y,.22,dt,9);if(!e.deathAnimation)e.g.visible=false;
    }
    const squad=roster.filter(e=>e.alive&&(this.stage!==OPEN_WORLD_STAGE||e.region===info.theme));
    const senses=squad.map((e,id)=>{
      const dx=this.player.position.x-e.g.position.x,dz=this.player.position.z-e.g.position.z,d=Math.hypot(dx,dz);
      const eligible=Math.abs(this.player.position.y-e.h)<1;
      const visible=eligible&&d<10.5&&this.enemyLine(e.g,e.h);
      const memory=this.nav.get(e.g)??navMemory();this.nav.set(e.g,memory);
      const unaware=memory.alertUntil<=this.time;
      const front=Math.cos(Math.atan2(dx,dz)-e.g.rotation.y);
      const sensed=eligible&&detectHero(d,visible,front,this.sneaking,this.noiseUntil>this.time);
      if(sensed){memory.alertUntil=this.time+4;memory.lastKnown={x:this.player.position.x,z:this.player.position.z};}
      return {e,id,d,eligible,visible,unaware,sensed,memory,front};
    });
    // Share sightings with nearby squadmates on the same terrain level, not across disconnected islands.
    for(const observer of senses)if(observer.sensed)for(const other of senses){
      if(Math.abs(observer.e.h-other.e.h)>.35||Math.hypot(observer.e.g.position.x-other.e.g.position.x,observer.e.g.position.z-other.e.g.position.z)>9)continue;
      other.memory.alertUntil=Math.max(other.memory.alertUntil,this.time+3.2);
      other.memory.lastKnown={...observer.memory.lastKnown!};
    }
    const assignments=squadAssignments(senses.map(q=>({id:q.id,role:q.e.role??'scout',distance:q.d,alerted:q.memory.alertUntil>this.time,
      visible:q.visible,ready:!q.e.attackPhase&&q.d<(q.e.role==='caster'?5.2:q.e.role==='elite'?2.45:1.65),winding:q.e.attackPhase==='windup'})));
    this.detected ||= senses.some(q=>q.memory.alertUntil>this.time&&q.d<10);
    for (const sense of senses) {
      const e=sense.e;
      const oldX=e.g.position.x,oldZ=e.g.position.z;
      if (!e.alive) continue;
      if(this.stage===OPEN_WORLD_STAGE&&e.region!==info.theme)continue;
      e.cool = Math.max(0, e.cool - dt);
      const recoiling=this.tickKnockback(e.g,dt,e.h);
      e.b.rotation.x=damp(e.b.rotation.x,recoiling?-.19:0,dt,15);
      if(recoiling){
        if(this.stage===OPEN_WORLD_STAGE){e.h=this.heightAt(e.g.position.x,e.g.position.z);e.g.position.y=e.h;}
        if(e.warning)e.warning.visible=false;poseCreature(e.rig?.body??e.b,dt,'hit');continue;
      }
      const dx = this.player.position.x - e.g.position.x;
      const dz = this.player.position.z - e.g.position.z;
      const d = Math.hypot(dx, dz);
      const {eligible,visible,memory,unaware,front}=sense;
      const role=e.role??'scout',ranged=role==='caster',elite=role==='elite',rage=elite&&e.hp<=(e.maxHP??8)*.5;
      const speed=elite?(rage?2.05:1.45):role==='shield'?1.38:ranged?1.8:2.55;
      const reach=ranged?5.2:elite?2.45:role==='shield'?1.55:1.36;
      const homeDistance=Math.hypot(e.g.position.x-e.x,e.g.position.z-e.z);
      const alert=memory.alertUntil>this.time&&homeDistance<12;
      const assignment=assignments.get(sense.id);
      e.t=Math.max(0,e.t-dt);
      if(e.attackPhase==='recovery'&&e.t===0)e.attackPhase=undefined;
      if(!e.attackPhase){
        if(alert){
          let retreat=false;
          if(ranged&&visible&&d<2.8&&d>.01){
            retreat=this.enemyNav(e.g,e.h,{x:e.g.position.x-dx/d*1.7,z:e.g.position.z-dz/d*1.7},speed,dt);
          }
          if(!retreat&&visible&&d<reach&&assignment?.attack){
            e.g.rotation.y=Math.atan2(dx,dz);
            e.attackPhase='windup';e.t=elite?(rage?.78:1.02):ranged?.77:role==='shield'?.84:.46;e.heading=e.g.rotation.y;
          }else if(!retreat&&d>.07){
            const last=memory.lastKnown??this.player.position;
            let gx=last.x,gz=last.z;
            const flanking=visible&&assignment&&!assignment.attack&&d<5.5;
            if(flanking&&d>.05){
              const radius=ranged?4.2:elite?2.8:2.15;
              const side=assignment.side,angle=Math.atan2(-dx,-dz)+side*(.8+assignment.rank*.18);
              gx=this.player.position.x+Math.sin(angle)*radius;gz=this.player.position.z+Math.cos(angle)*radius;
            }else if(role==='scout'&&visible&&d>2.2&&d>.05){
              const side=assignment?.side??1;
              gx=this.player.position.x+this.velX*.13+dz/d*side*.48;gz=this.player.position.z+this.velZ*.13-dx/d*side*.48;
            }
            if(this.heightAt(gx,gz)<-3||this.wallBlocked(gx,gz,this.heightAt(gx,gz))){gx=last.x;gz=last.z;}
            this.enemyNav(e.g,e.h,{x:gx,z:gz},speed*(flanking?.78:1),dt);
            if(!sense.sensed&&Math.hypot(e.g.position.x-last.x,e.g.position.z-last.z)<.45){
              memory.alertUntil=Math.min(memory.alertUntil,this.time+.7);e.g.rotation.y+=dt*2;
            }
          }
        }else if(homeDistance>.45){
          this.enemyNav(e.g,e.h,{x:e.x,z:e.z},speed*.66,dt);
        }else e.g.rotation.y+=dt*.42;
        if(this.stage===OPEN_WORLD_STAGE)e.h=e.g.position.y;
      }else if(e.attackPhase==='windup'&&e.t===0){
        e.attackPhase='recovery';e.t=elite?1.35:ranged?1.48:role==='shield'?1.05:.68;
        if(elite){
          const round=e.eliteRound??0;e.eliteRound=round+1;
          if(round%2===0){this.burst(e.g.position.clone().add(new T.Vector3(0,.12,0)));if(visible&&d<2.55&&this.player.position.y-e.h<.72)this.hurt();}
          else if(visible){for(let j=-1;j<=1;j++)this.spawnOrb(e.g.position.x,e.h+.88,e.g.position.z,(e.heading??e.g.rotation.y)+j*.3,rage?6.2:4.8,'spore');}
        }else if(ranged&&visible){this.spawnOrb(e.g.position.x,e.h+.65,e.g.position.z,e.heading??e.g.rotation.y,5.1,'spore');}
        else if(!ranged&&visible&&d<reach&&Math.cos(Math.atan2(dx,dz)-(e.heading??e.g.rotation.y))>.42)this.hurt();
      }
      const wind=e.attackPhase==='windup';
      if(e.warning){e.warning.visible=wind;e.warning.scale.setScalar(1+.07*Math.sin(this.time*15));}
      this.enemyMovement??=new WeakMap();const gait=this.enemyMovement.get(e.g)??{phase:0,speed:0};
      const actual=Math.hypot(e.g.position.x-oldX,e.g.position.z-oldZ)/Math.max(.001,dt);
      gait.speed=damp(gait.speed,actual,dt,12);gait.phase+=dt*(2+gait.speed*4.7);this.enemyMovement.set(e.g,gait);
      const traversal=this.stage===OPEN_WORLD_STAGE?traversalAt(e.g.position.x,e.g.position.z):undefined;
      const stride=Math.min(1,gait.speed/2.1),wave=Math.sin(gait.phase);
      e.b.scale.y=damp(e.b.scale.y,wind?.85:1+Math.abs(wave)*stride*.075,dt,18);
      e.b.rotation.z=damp(e.b.rotation.z,wave*stride*.10,dt,14);
      e.b.rotation.x=damp(e.b.rotation.x,wind?-.24:traversal==='swim'?-.44:traversal==='climb'?-.18:-stride*.11,dt,15);
      if(elite)e.b.scale.x=e.b.scale.z=rage?1.12:1;
      if(e.rig){
        const state=wind?'windup':e.attackPhase==='recovery'?(e.t>.47?'strike':'recover'):traversal==='swim'?'swim':traversal==='climb'?'climb':gait.speed>1.9?'run':gait.speed>.2?'walk':'idle';
        const windLength=elite?(rage?.78:1.02):ranged?.77:role==='shield'?.84:.46;
        const recoverLength=elite?1.35:ranged?1.48:role==='shield'?1.05:.68;
        const skinned=poseCreature(e.rig.body,dt,state,gait.speed,wind?1-e.t/windLength:1-e.t/recoverLength,info.theme);
        if(!skinned)e.rig.arms.forEach((arm,i)=>{const swing=Math.sin(gait.phase+i*Math.PI);arm.rotation.x=damp(arm.rotation.x,wind?-1.2:e.attackPhase==='recovery'?.52:traversal==='swim'?-1.1+swing*.8:traversal==='climb'?-1.8+swing*.5:swing*stride*.65,dt,20);});
        e.rig.eyes.forEach(eye=>{eye.scale.y=wind?1.18:Math.max(.08,1-Math.pow(Math.max(0,Math.cos(this.time*1.1)),48));});
      }
      if(eligible&&visible&&attacking&&this.connects(e.g)&&d<this.attackRange()&&e.cool===0){
        if(e.role==='shield'&&!this.counterStrike&&this.attackBonus===0&&this.powerTime<=0&&e.attackPhase!=='recovery'&&Math.cos(Math.atan2(dx,dz)-e.g.rotation.y)>.25){
          e.cool=.35;this.sound('guard');this.burst(e.g.position.clone().add(new T.Vector3(0,.64,0)),'block');this.toast('Shield blocked! Dodge then counter, or use G heavy.');continue;
        }
        const surprise=this.sneakStrike&&unaware&&front<.25?2:0;
        const before=e.hp;
        e.hp=Math.max(0,e.hp-this.attackDamage()-surprise);e.cool=.35;this.confirmHit();
        this.impact(e.g,before-e.hp);
        if(surprise)this.toast('Surprise strike! +2 damage');
        if(e.hp>0)this.knockback(e.g,(elite?1.5:e.role==='shield'?2.8:4.5)+this.attackBonus*(elite?.6:1.8));
        if(e.attackPhase==='windup'&&(this.attackBonus>0||this.powerTime>0)){
          e.attackPhase='recovery';e.t=.85;if(e.warning)e.warning.visible=false;
          this.toast('Interrupted! Counterattack now.');
        }
        if(e.hp>0&&e.attackPhase!=='recovery'){e.attackPhase='recovery';e.t=.75;}

        if(!e.hp){
          if(elite||this.comboDamage===2||this.counterStrike)this.startFinish(e.g.position);
          this.finishGuard(e);
        }
      }
    }
    if (info.fight) this.bossBattle(dt, attacking);
  }

  private bossBattle(dt: number, attacking: boolean): void {
    const b = this.activeBoss();
    const a = this.battleState;
    const g = b.g, oldX=g.position.x,oldZ=g.position.z;
    if (this.bossDefeated) return;
    this.tickKnockback(g,dt,b.base,b);
    if(this.stage===OPEN_WORLD_STAGE&&b.arena&&Math.hypot(this.player.position.x-b.arena.x,this.player.position.z-b.arena.z)>12){
      if(this.bossAwake)this.resetFight();
      return;
    }
    if (!this.bossAwake) {
      const trigger =
        (this.stage === 2 && this.player.position.z < -5.3) ||
        (this.stage === 4 && this.player.position.z < -5.7 && this.grounded) ||
        (this.stage >= 5 &&
          this.grounded &&
          Math.abs(this.player.position.y - b.base) < 0.15 &&
          !!b.arena &&
          Math.hypot(
            this.player.position.x - b.arena.x,
            this.player.position.z - b.arena.z,
          ) <
            b.arena.r - 0.2);
      if (trigger) {
        this.bossAwake = true;
        if(!this.reducedMotion&&!this.compatibilityMode&&(this.challengeMode==='story'||this.challengeMode==='free'))this.shot={kind:'boss',duration:1.35,remaining:1.35};
        this.bossPhaseText = 'Approaching';
        this.emitHud(true);
        this.toast(`${b.name} awakens!`);
        if(this.activeVault&&!this.reducedMotion&&!this.compatibilityMode)this.shot={kind:'boss',duration:1.6,remaining:1.6};
        if(!this.activeVault&&(this.challengeMode==='story'||this.challengeMode==='overworld')&&this.profile){this.showStory(guardianScene(this.stage===OPEN_WORLD_STAGE?this.currentStage().theme??'forest':String(this.stage),b.name,this.currentStage().theme??'forest'),undefined,true);if(this.storyScene)return;}
      } else {
        b.b.scale.y=1+Math.sin(this.time*2.1)*.025;poseCreature(b.b,dt,'idle');
        if(b.eyes)for(const e of b.eyes)e.scale.y=Math.max(.05,1-Math.pow(Math.max(0,Math.cos(this.time*1.18)),42));
        return;
      }
    }

    const form=this.bossForm??1;
    const next=nextBossPhase(this.bossHP,b.max,form);
    if(next!==form){
      this.bossForm=next;this.transformLength=transformationDuration(this.reducedMotion||this.compatibilityMode);
      this.transformRemaining=this.transformLength;this.bossStunned=false;this.clearOrbs();
      this.impulses.delete(g);b.stars.forEach(s=>s.visible=false);
      this.bossPhaseText='TRANSFORMING · '+BOSS_FORMS[this.currentStage().theme??'forest'][next-1];
      if(!this.reducedMotion&&!this.compatibilityMode&&!this.wideView)this.shot={kind:'transform',duration:this.transformLength,remaining:this.transformLength};
      this.burst(g.position.clone().add(new T.Vector3(0,1,0)));this.sound('roar',1,g.position);this.emitHud(true);
    }
    if(this.transformRemaining>0){
      const before=1-this.transformRemaining/this.transformLength;
      this.transformRemaining=Math.max(0,this.transformRemaining-dt);
      const p=1-this.transformRemaining/this.transformLength,pose=transformationPose(p,this.bossForm,this.reducedMotion||this.compatibilityMode);
      if(before<.46&&pose.reveal){
        this.selectBossVisual(b,this.bossForm);
        this.burst(g.position.clone().add(new T.Vector3(0,1.8,0)));
        if(!this.reducedMotion&&!this.compatibilityMode){this.burst(g.position.clone().add(new T.Vector3(0,.4,0)));this.cameraShake=Math.max(this.cameraShake,.28);}
        this.sound('roar',this.bossForm===3?.7:.85,g.position);
        this.bossPhaseText=BOSS_FORMS[this.currentStage().theme??'forest'][this.bossForm-1]+' — revealed';this.emitHud(true);
      }
      b.b.scale.set(pose.scaleX,pose.scaleY,pose.scaleX);b.b.position.y=pose.height;
      b.b.rotation.set(pose.tilt,pose.turn,0);
      if(!poseCreature(b.b,dt,'transform',0,p))b.arms.forEach((arm,i)=>{arm.rotation.x=-pose.arms*.5;arm.rotation.z=(i?1:-1)*pose.arms;});
      if(!this.reducedMotion&&!this.compatibilityMode){
        this.bossReveal??=new BossRevealEffect(this.scene);
        this.bossReveal.update(g.getWorldPosition(new T.Vector3()),p,BIOME_ART[this.currentStage().theme??'forest'].colors[1]);b.ring.visible=false;
      }else{b.ring.visible=true;b.ring.scale.setScalar(pose.ring);}
      if(this.transformRemaining===0){
        b.ring.visible=false;this.bossReveal?.hide();b.b.rotation.set(0,0,0);b.b.position.y=0;b.b.scale.setScalar(this.bossForm===3?1.22:1.11);
        a.phase='approach';a.elapsed=0;a.round=0;this.bossPhaseText='New form — get ready';this.emitHud(true);
      }
      return;
    }
    const dx = this.player.position.x - g.position.x;
    const dz = this.player.position.z - g.position.z;
    const d = Math.hypot(dx, dz);
    const near = b.arena?d<11:this.player.position.z < -4.8;
    a.elapsed += dt;
    const enraged=(this.bossForm??1)>=2,finalForm=this.bossForm===3;
    const profile=BOSS_PROFILES[this.currentStage().theme||'forest'];
    const variant=[...b.name].reduce((sum,c)=>sum+c.charCodeAt(0),0);
    const wind=profile.wind*(finalForm?.66:enraged?.83:1)*(1+(variant%3)*.035);
    const radius=attackRadius(a.move,enraged),duration=attackDuration(a.move);
    const groundY=this.player.position.y-b.base;

    if (a.phase === 'approach') {
      if (d > .01 && near) {
        g.rotation.y = Math.atan2(dx, dz);
        const radial=d>profile.distance+.25?1:d<profile.distance-.8&&profile.distance>3.7?-.45:0;
        const lateral=profile.strafe*(a.round%2?1:-1),speed=profile.pace*(finalForm?1.55:enraged?1.24:1)*dt;
        const x=g.position.x,z=g.position.z;
        this.safeBossMove(b,(dx/d*radial+dz/d*lateral)*speed,(dz/d*radial-dx/d*lateral)*speed);
        if(radial>0&&Math.hypot(g.position.x-x,g.position.z-z)<.001){
          const side=a.round%2?1:-1;this.safeBossMove(b,dz/d*speed*side,-dx/d*speed*side);
        }
      }
      if (a.elapsed > (finalForm?.82:enraged?1.18:1.62)) {
        a.phase = 'windup';a.elapsed=0;
        a.move=bossMove(profile,a.round,finalForm||enraged,variant);a.heading=Math.atan2(dx,dz);a.hit=false;a.fired=0;
        // Lock the target before the warning; keep targeted attacks inside the boss court.
        let tx=this.player.position.x+this.velX*.16,tz=this.player.position.z+this.velZ*.16;
        if(b.arena){const ax=tx-b.arena.x,az=tz-b.arena.z,len=Math.hypot(ax,az),max=Math.max(.3,b.arena.r-.85);if(len>max){tx=b.arena.x+ax/len*max;tz=b.arena.z+az/len*max;}}
        if(Math.abs(this.heightAt(tx,tz)-b.base)>.24){tx=g.position.x;tz=g.position.z;}
        if(a.move==='pounce'){
          const px=tx-g.position.x,pz=tz-g.position.z,len=Math.hypot(px,pz),max=4.2;
          if(len>max){tx=g.position.x+px/len*max;tz=g.position.z+pz/len*max;}
        }
        a.targetX=tx;a.targetZ=tz;
        this.bossPhaseText=MOVE_LABEL[a.move];this.emitHud(true);
      }
    } else if (a.phase === 'windup') {
      g.rotation.y=a.heading;
      const radial=a.move==='slam'||a.move==='frost'||a.move==='sweep';
      b.ring.visible=radial;
      b.ring.scale.setScalar(Math.max(.2,radius/3.05));
      const target=a.move==='meteor'||a.move==='pounce'||a.move==='frost';
      this.bossTargetWarning.visible=target;
      if(target){
        this.bossTargetWarning.position.set(a.move==='frost'?g.position.x:a.targetX,b.base+.06,a.move==='frost'?g.position.z:a.targetZ);
        this.bossTargetWarning.scale.setScalar(a.move==='frost'?1.28:radius);
      }
      const line=a.move==='rush'||a.move==='beam'||a.move==='sweep';
      this.chargeWarning.visible=line;
      if(line){
        const length=a.move==='beam'?7.3:a.move==='rush'?(enraged?5.4:4.7):2.7,width=a.move==='sweep'?3.5:1.5;
        this.chargeWarning.scale.set(width/1.6,length/4.7,1);
        this.chargeWarning.position.set(g.position.x+Math.sin(a.heading)*length/2,b.base+.052,g.position.z+Math.cos(a.heading)*length/2);
        this.chargeWarning.rotation.set(-Math.PI/2,0,-a.heading);
      }
      if(a.elapsed>=wind){
        a.phase='attack';a.elapsed=0;b.ring.visible=false;this.chargeWarning.visible=false;this.bossTargetWarning.visible=false;this.sound('smash',.81,g.position);
      }
    } else if (a.phase === 'attack') {
      const move=a.move;
      const waves=shotWaves(move,a.heading,enraged);
      while(a.fired<waves.length&&a.elapsed>=waves[a.fired].at){
        const w=waves[a.fired++];for(const angle of w.angles)this.spawnOrb(g.position.x,b.base+.83,g.position.z,angle,w.speed*(finalForm?1.1:1),b.kind);
      }
      if(move==='rush'){
        this.safeBossMove(b,Math.sin(a.heading)*dt*(enraged?8:6.6),Math.cos(a.heading)*dt*(enraged?8:6.6));
        if(!a.hit&&Math.hypot(g.position.x-this.player.position.x,g.position.z-this.player.position.z)<1.55&&groundY<1.25&&this.enemyLine(g,b.base)){a.hit=true;this.hurt();}
      }else if(move==='pounce'){
        const px=a.targetX-g.position.x,pz=a.targetZ-g.position.z,len=Math.hypot(px,pz);
        if(len>.035&&a.elapsed<.61){const speed=Math.min(len,(enraged?9:7.8)*dt);this.safeBossMove(b,px/len*speed,pz/len*speed);}
      }
      if(!a.hit&&waves.length===0&&move!=='rush'&&a.elapsed>=(move==='pounce'?.61:.095)){
        a.hit=true;
        const targeted=move==='meteor'||move==='pounce';
        const x=targeted?a.targetX:g.position.x,z=targeted?a.targetZ:g.position.z;
        const px=this.player.position.x-x,pz=this.player.position.z-z;
        const landed=move!=='pounce'||Math.hypot(g.position.x-a.targetX,g.position.z-a.targetZ)<.95;
        if(move!=='beam')this.burst(new T.Vector3(x,b.base+.25,z));
        else{
          // A short visible laser pulse follows the marked lane and stops against solid cover.
          const length=7.3;
          for(let i=1;i<9;i++){const t=i/8*length,xx=g.position.x+Math.sin(a.heading)*t,zz=g.position.z+Math.cos(a.heading)*t;
            if(!this.clearCombatLine(g.position.x,b.base+.65,g.position.z,xx,b.base+.65,zz,true))break;
            this.burst(new T.Vector3(xx,b.base+.65,zz));}
        }
        const clear=targeted?this.clearCombatLine(x,b.base+.6,z,this.player.position.x,this.player.position.y+.6,this.player.position.z):this.enemyLine(g,b.base);
        if(landed&&clear&&zoneHit(move,px,pz,a.heading,radius,groundY))this.hurt();
      }
      if(a.elapsed>duration){
        a.phase='stunned';a.elapsed=0;this.bossStunned=true;this.bossPhaseText='STUNNED — attack now!';this.emitHud(true);
      }
    } else {
      if (
        this.bossStunned &&
        ((attacking &&
          this.connects(g)&&d < Math.max(2.35, this.attackRange()) && this.enemyLine(g,b.base)&&
          Math.abs(this.player.position.y - b.base) < 1.8) ||
          (d < 1.1 &&
            !this.grounded &&
            this.vy < 0 &&
            this.player.position.y > b.base + 1.1 &&
            this.player.position.y < b.base + 1.6))
      ) {
        const before=this.bossHP;
        this.bossHP=remainingBossHealth(this.bossHP,b.max,this.bossForm??1,this.attackDamage(),
          this.comboDamage===2,this.profile?.adventure?.upgrades[this.wardrobe.weapon]??0);
        if(attacking)this.confirmHit();
        if(this.bossHP>0)this.knockback(g,2.2+this.attackBonus*.65);
        this.bossStunned = false;
        this.impact(g,before-this.bossHP,true);
        this.emitHud(true);
        if (this.bossHP === 0) {
          this.startFinish(g.position);
          const biome=this.currentStage().theme??'forest';
          const newSeal=unlockSeal(this.profile.guide,biome);
          if(!payReward(this.profile,this.activeVault?'vault':'boss',this.stage,biome)&&newSeal)saveProfile(this.profile);
          if(newSeal)this.lastSeal=SEALS[biome][0];
          this.bossDefeated = true;
          if(this.stage>=5&&this.challengeMode!=='bossRush'){this.deathTime=.85;this.cameraShake=this.reducedMotion?0:.28;}else g.visible=false;
          this.clearOrbs();
          this.bossPhaseText = 'Defeated';
          this.emitHud(true);
          if(this.activeVault){
            const theme=this.activeVault.room.theme,save=this.discoverySave();
            if(markDiscovery(save,'vaults',theme)){
              this.profile.coins+=45;this.profile.xp+=65;saveProfile(this.profile);
              const unlocked=ABILITIES.find(a=>a.requirement===save.vaults.length);
              if(unlocked){if(unlocked.id==='ward')this.health=this.maxHealth();this.toast('Vault cleared! Ability unlocked: '+unlocked.name+' · +45 coins');}
              else this.toast('Secret guardian defeated! +45 coins · +65 XP');
            }else this.toast('Guardian defeated again! No duplicate vault reward.');
            this.emitHud(true);
          } else if(this.stage===OPEN_WORLD_STAGE){
            const theme=this.currentStage().theme||'forest',open=this.profile.openWorld;
            if(!open.bosses.includes(theme)){open.bosses.push(theme);this.profile.coins+=18;this.profile.xp+=35;saveProfile(this.profile);}
            this.toast(open.bosses.length===12?'All twelve guardians defeated! Keep exploring.':b.name+' defeated! +18 coins · +35 XP');
            this.emitHud(true);
          } else if (this.stage === 2 || this.challengeMode==='bossRush') {
            this.win();
          } else {
            if (this.missionReady()) {
              this.stageExit().ring.visible = true;
            }
            this.toast(`${b.name} defeated! Reach the gate.`);
          }
          return;
        }
        this.toast(`Great strike! ${this.bossHP} HP left`);
        a.elapsed = 3;
        if (!this.grounded) this.vy = 5;
      }
      if (a.elapsed > profile.recovery*(finalForm?.69:enraged?.84:1)) {
        a.phase = 'approach';
        a.elapsed = 0;
        a.round++;
        this.bossStunned = false;
        this.bossPhaseText = enraged ? 'Enraged' : 'Approaching';
        this.emitHud(true);
      }
    }

    const idle=Math.sin(this.time*3.1)*.027;
    const windWeight=a.phase==='windup'?smooth(a.elapsed/wind):0;
    const attackWeight=a.phase==='attack'?Math.sin(Math.PI*Math.min(1,a.elapsed/duration)):0;
    const stunned=a.phase==='stunned',charging=a.move==='rush'||a.move==='pounce',smash=a.move==='slam'||a.move==='meteor'||a.move==='frost',casting=['fan','spiral','cross','volley','ring','beam'].includes(a.move);
    const formScale=finalForm?1.22:enraged?1.11:1;
    b.b.scale.x=damp(b.b.scale.x,formScale,dt,8);b.b.scale.z=damp(b.b.scale.z,formScale,dt,8);
    b.b.scale.y=damp(b.b.scale.y,formScale*(stunned?.78:a.phase==='windup'?1.09+windWeight*.13:a.phase==='attack'&&smash?.82+attackWeight*.28:1+idle),dt,12);
    b.b.rotation.x=damp(b.b.rotation.x,stunned?.17:charging&&(a.phase==='attack'||a.phase==='windup')?-.22:smash?-.14*windWeight:0,dt,10);
    b.b.rotation.z=damp(b.b.rotation.z,a.move==='sweep'&&a.phase==='attack'?attackWeight*.32:0,dt,10);
    b.b.position.y=damp(b.b.position.y,a.phase==='attack'?(a.move==='pounce'?1.07*attackWeight:smash?.19*attackWeight:0):0,dt,14);
    for(let i=0;i<b.stars.length;i++){
      const q=this.time*3+i*2.094;b.stars[i].visible=this.bossStunned;b.stars[i].position.set(Math.cos(q)*1.16,3.12+Math.sin(q*2)*.12,Math.sin(q)*1.16);
      b.stars[i].rotation.y=this.time*2;
    }
    const actualSpeed=Math.hypot(g.position.x-oldX,g.position.z-oldZ)/Math.max(dt,.001);
    const skinned=poseCreature(b.b,dt,stunned?'stun':a.phase==='windup'?'windup':a.phase==='attack'?'strike':actualSpeed>2?'run':actualSpeed>.1?'walk':'idle',actualSpeed,a.phase==='windup'?a.elapsed/wind:a.elapsed/duration,a.phase==='attack'||a.phase==='windup'?a.move:this.currentStage().theme);
    if(!skinned)for(let i=0;i<b.arms.length;i++){
      const side=i?1:-1,limb=b.arms[i];
      limb.rotation.z=damp(limb.rotation.z,stunned?side*.28:side*(windWeight*(smash?1.35:.62)+attackWeight*(a.move==='sweep'?1.6:.52))+Math.sin(this.time*4+i*Math.PI)*.13,dt,13);
      limb.rotation.x=damp(limb.rotation.x,casting?-windWeight*.8-attackWeight*.72:charging?attackWeight*.35:0,dt,13);
    }
    if(b.eyes)for(const e of b.eyes)e.scale.y=damp(e.scale.y,stunned?.32:1-.92*Math.pow(Math.max(0,Math.cos(this.time*1.25)),48),dt,24);
    if(b.brows)for(let i=0;i<b.brows.length;i++)b.brows[i].rotation.z=damp(b.brows[i].rotation.z,(i?1:-1)*(.14+windWeight*.44-(stunned?.32:0)),dt,14);
    if (a.phase !== 'stunned' && d < 0.95 && this.player.position.y < b.base + 0.7&&this.enemyLine(g,b.base)) {
      this.hurt();
    }
  }

  private powerTick(dt: number): void {
    this.speedTime = Math.max(0, this.speedTime - dt);
    this.shieldTime = Math.max(0, this.shieldTime - dt);
    this.powerTime = Math.max(0, this.powerTime - dt);
    for (const p of this.currentStage().powerups || []) {
      if (p.taken) continue;
      p.g.rotation.y += dt * 2.6;
      p.g.position.y = p.h + 0.75 + Math.sin(this.time * 3) * 0.08;
      if (
        Math.hypot(
          p.g.position.x - this.player.position.x,
          p.g.position.z - this.player.position.z,
        ) < 0.85 &&
        Math.abs(this.player.position.y - p.h) < 1.2
      ) {
        p.taken = true;
        p.g.visible = false;
        if (p.kind === 'heal') this.health = Math.min(this.maxHealth(), this.health + 1);
        if (p.kind === 'speed') this.speedTime = 10;
        if (p.kind === 'shield') this.shieldTime = 9;
        if (p.kind === 'power') this.powerTime = 10;
        this.burst(p.g.position);
        this.sound('reward');
        this.toast(POWER_LABELS[p.kind]);
        this.emitHud(true);
      }
    }
  }

  private finishGuard(e:WorldEnemy){
    const index=this.currentStage().enemies?.indexOf(e)??-1,elite=e.role==='elite';
    const paid=index>=0&&this.awardKill(index,elite);
    e.alive=false;this.nav.delete(e.g);this.impulses.delete(e.g);e.deathAnimation=.48;
    if(e.warning)e.warning.visible=false;
    const opal=elite&&this.stage===OPEN_WORLD_STAGE&&e.region&&findOpal(this.profile,e.region);
    if(opal)saveProfile(this.profile);
    const name=elite?(e.eliteName??'Mini-boss'):index<0?'Raider':'Guard';
    this.toast(name+' defeated!'+(paid?(elite?' +20 XP':' +8 XP'):'')+(opal?' · Sentinel opal!':''));
  }
  private petAttack(){
    if(this.stage!==OPEN_WORLD_STAGE||this.activeVault||this.mounted||this.diving||this.sneaking||this.time<this.petReady)return;
    const move=petMove(this.wardrobe.pet,this.profile.village.bond);
    if(!move)return;
    const p=this.player.position,info=this.currentStage();
    let range=move.reach,foe:WorldEnemy|undefined;
    for(const group of [info.enemies,this.camp()?.enemies]){
      for(const e of group??[]){
        if(!e.alive||e.region!==info.theme||Math.abs(p.y-e.h)>1)continue;
        const d=Math.hypot(e.g.position.x-p.x,e.g.position.z-p.z);
        if(d<=range&&this.enemyLine(e.g,e.h)){foe=e;range=d;}
      }
    }
    if(!foe)return;
    this.petReady=this.time+move.cool;
    this.petModel.position.lerp(foe.g.position,.7);
    const hit=Math.min(move.power,foe.hp);foe.hp-=hit;
    this.burst(foe.g.position.clone().add(new T.Vector3(0,.78,0)),'magic');
    this.signal(move.name+'  −'+hit,'hit');this.sound('hit',1,foe.g.position);
    if(!foe.hp)this.finishGuard(foe);
    else if(this.wardrobe.pet==='owl'||this.wardrobe.pet==='bot'){
      foe.attackPhase='recovery';foe.t=this.wardrobe.pet==='owl'?1.35:.8;
      if(foe.warning)foe.warning.visible=false;
    }
  }
  private petTick(dt:number){
    if(this.wardrobe.pet==='none')return;
    this.petModel.position.lerp(this.player.position.clone().add(new T.Vector3(.75,.12+Math.sin(this.time*4)*.08,.42)),1-Math.exp(-dt*9));
    this.petModel.rotation.y=this.player.rotation.y;
    const pet=this.petCast.get(this.wardrobe.pet);
    if(pet)for(const joint of pet.children){
      if(joint.name.endsWith('Tail'))joint.rotation.y=.44*Math.sin(this.time*5);
      if(joint.name.includes('_Wing'))joint.rotation.z=(joint.name.endsWith('L')?-1:1)*(.24+.39*Math.sin(this.time*8));
    }
    this.petAttack();
    this.petTimer+=dt;
    if(this.petTimer<12)return;
    this.petTimer=0;
    if(this.wardrobe.pet==='fox')this.health=Math.min(this.maxHealth(),this.health+1);
    if(this.wardrobe.pet==='dragon')this.powerTime=Math.max(this.powerTime,4);
    if(this.wardrobe.pet==='bot')this.shieldTime=Math.max(this.shieldTime,4);
  }
  private combatTick(dt: number): void {
    this.navBudget=2;this.detected=false;
    if (this.immunity > 0) this.immunity = Math.max(0, this.immunity - dt);
    this.body.visible=true;
    this.specialCooldown=Math.max(0,this.specialCooldown-dt);
    this.blockCooldown=Math.max(0,this.blockCooldown-dt);
    let attacking = false;
    this.counterStrike=false;this.attackBonus=0;this.comboDamage=0;this.swingConfirmed=false;
    if(!comboActive(this.combo,this.time))this.combo=emptyCombo();
    const requested=this.specialQueued&&this.specialCooldown<=0?2:this.heavyQueued?1:this.attackQueued?0:undefined;
    if(requested!==undefined&&this.strike>0&&this.strike<.25)this.bufferedAttack={kind:requested,until:this.time+.30};
    const buffered=this.bufferedAttack&&this.bufferedAttack.until>=this.time?this.bufferedAttack.kind:undefined;
    if(this.bufferedAttack&&this.bufferedAttack.until<this.time)this.bufferedAttack=null;
    const kind=requested??buffered;
    if(kind!==undefined&&!this.mounted&&this.strike<=0&&!this.locomotion&&(kind!==2||this.specialCooldown<=0)){
      this.bufferedAttack=null;
      this.attackBonus=kind;
      this.comboDamage=comboBonus(this.combo,this.time,this.attackBonus);this.sneakStrike=this.sneaking;this.sneaking=false;this.noiseUntil=this.time+.9;
      this.strike = this.weapon().cool+(this.attackBonus>0 ? .25:0);
      this.attackLength=this.strike;this.attackType=this.attackBonus;this.attackSerial++;this.pendingImpact={kind,combo:this.comboDamage,sneak:this.sneakStrike};
      if(this.attackBonus===2&&this.specialCooldown<=0){
        this.specialCooldown=6;
        this.powerTime=Math.max(this.powerTime,2.5);
        if(this.wardrobe.hero==='robot')this.shieldTime=4;
        if(this.wardrobe.hero==='dragon')this.speedTime=5;
      }
      this.sound(kind===2?'skill':kind===1?'heavy':'light');
      this.attackBonus=0;this.comboDamage=0;
    }
    this.attackQueued = this.heavyQueued=this.specialQueued=false;
    this.strike = Math.max(0, this.strike - dt);
    const progress=1-this.strike/Math.max(.01,this.attackLength);
    if(this.pendingImpact&&progress>=.44){
      const impact=this.pendingImpact;this.pendingImpact=undefined;this.attackBonus=impact.kind;this.comboDamage=impact.combo;this.sneakStrike=impact.sneak;attacking=true;
    }
    if(this.strike>0){
      poseSwing(this.swipe,progress,this.attackRange(this.attackType),this.attackType,this.attackSerial%2===0,this.reducedMotion);
    }else this.swipe.visible=false;
    if(attacking){
      this.counterStrike=this.counterUntil>this.time;
      this.counterUntil=0;
      const event=this.activeExpedition()?.strike(this.player.position,this.attackRange(),this.attackDamage(),
        point=>inSwing(this.player.position,this.player.rotation.y,point,this.attackBonus));
      if(event)this.expeditionEvent(event);
    }
    if (this.stage === 2) this.reefCombat(dt, attacking);
    else if (this.stage === 4) {
      this.frostCombat();
      this.bossBattle(dt, attacking);
    } else {
      this.newWorldTick(dt, attacking);
    }
    this.tickOrbs(dt);
    this.counterStrike=false;
  }

  private frame = (now: number): void => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.frame);
    if(this.budget.mobile&&!this.paused&&!this.pacer.accept(now))return;
    const actual=Math.max(0,(now-this.prev)/1000);
    let dt = Math.min(actual, 0.045);
    this.prev = now;
    if(this.graphicsLost||this.loadingStage)return;
    if(document.hidden)return;
    const wall=Math.min(actual,.1);
    if(this.finale){
      this.finale.age+=wall;
      if(this.finale.age>=this.finale.length)this.endFinale();
    }
    if(this.paused&&!this.storyScene&&!this.finale){
      this.audio.silenceScene();
      // The world clock is frozen under menus. Redraw once after a stage,
      // camera, wardrobe or viewport change, and leave the HUD to React.
      if(this.idleDrawn&&!this.orbitSnap)return;
      this.idleDrawn=true;
    }else{
      this.idleDrawn=false;
      if(this.playing()&&this.budget.sample(actual))this.resize();
    }
    if(this.finisher>0&&(!this.paused||this.finale)){
      this.finisher=Math.max(0,this.finisher-wall);
      dt*=finishScale(this.finisher);
    }
    if(!this.paused&&this.impactTime>0){
      const hold=Math.min(this.impactTime,dt);
      this.impactTime-=hold;
      dt-=hold*.86;
    }

    this.orbitYaw +=
      (this.orbitYawTarget - this.orbitYaw) * (1 - Math.exp(-dt * 15));
    this.orbitPitch +=
      (this.orbitPitchTarget - this.orbitPitch) * (1 - Math.exp(-dt * 13));
    this.orbitDistance +=
      (this.orbitZoom - this.orbitDistance) * (1 - Math.exp(-dt * 9));

    if (!this.paused) {
      this.time += dt;
      this.updateAtmosphere(dt);
      this.worldArt.environment.update(this.currentStage().world,this.time,this.reducedMotion?.18:Math.min(1.75,.5+climateAt(this.currentStage().theme||'forest',this.time,this.wardrobe.lighting,false).wind*.65));
      this.challengeTick(Math.min(actual,.045));
      if(this.paused)return;
      if (this.stage === 2) this.moveFerries(this.time);
      if (this.stage === 4) this.moveIce(this.time);
      if (this.stage >= 5) this.moveNewPlatforms(this.time);

      const px = this.player.position.x;
      const py = this.player.position.y;
      const pz = this.player.position.z;
      let dx =
        Number(!!(this.keys.d || this.keys.arrowright)) -
        Number(!!(this.keys.a || this.keys.arrowleft));
      let dz =
        Number(!!(this.keys.s || this.keys.arrowdown)) -
        Number(!!(this.keys.w || this.keys.arrowup));
      if (Math.hypot(this.mobileX, this.mobileZ) > 0.08) {
        dx = this.mobileX;
        dz = this.mobileZ;
      }
      const moving = !!(dx || dz);
      const localTraversal=this.stage===OPEN_WORLD_STAGE&&!this.activeVault?traversalAt(px,pz):undefined;
      const swimming=localTraversal==='swim'&&py<=SWIM_SITE.water+.2;
      const climbing=localTraversal==='climb'&&this.grounded&&moving;
      this.locomotion=swimming?'swim':climbing?'climb':undefined;
      this.hitMotion=Math.max(0,this.hitMotion-dt);
      if(this.keys.shift||this.jumpQueued||this.dodgeQueued){this.sneaking=false;if(this.keys.shift&&moving)this.noiseUntil=this.time+.45;}
      let speed =
        (this.keys.shift ? 7 : 4.8) * (this.speedTime > 0 ? 1.26 : 1)*(this.wardrobe.hero==='ninja'?1.16:1)*(this.keys.control ? .58:1)*(this.sneaking?.48:1);
      if(this.ability('swift'))speed*=1.08;
      if(this.skill('endurance'))speed*=1.10;
      if(this.mounted)speed=MOUNTS.find(m=>m.id===this.mounted)!.speed+(this.mounted==='dragon'?dragonStage(this.profile.village.bond)*.6:0);
      if(swimming)speed=Math.min(speed,this.diving?2.25:2.65);else if(climbing)speed=Math.min(speed,1.9);
      if (moving) {
        const len = Math.max(1, Math.hypot(dx, dz));
        dx /= len;
        dz /= len;
      }
      const oldDX = dx;
      const oldDZ = dz;
      dx = oldDX * Math.cos(this.orbitYaw) + oldDZ * Math.sin(this.orbitYaw);
      dz = -oldDX * Math.sin(this.orbitYaw) + oldDZ * Math.cos(this.orbitYaw);

      this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      this.dodgeTime = Math.max(0, this.dodgeTime - dt);
      if (this.dodgeQueued && !this.mounted && !this.locomotion && this.dodgeCooldown === 0 && this.canFight()) {
        this.dodgeCooldown = (this.wardrobe.hero==='ninja' ? .85:1.25)*(this.ability('dash')?.8:1);
        this.dodgeCooldown*=this.combatRules().dodge;
        this.learnAction('dodge');
        this.dodgeTime = 0.23;
        this.dodgeX = moving ? dx : Math.sin(this.player.rotation.y);
        this.dodgeZ = moving ? dz : Math.cos(this.player.rotation.y);
        this.sound('dodge');
      }
      this.dodgeQueued = false;
      if (this.dodgeTime > 0) {
        dx = this.dodgeX;
        dz = this.dodgeZ;
        speed = 12;
        this.velX = dx * speed;
        this.velZ = dz * speed;
      }

      const response = (this.stage === 4||this.currentStage().theme==='ice') && this.grounded ? 5 : 16;
      const ease = 1 - Math.exp(-response * dt);
      this.velX += (dx * speed - this.velX) * ease;
      this.velZ += (dz * speed - this.velZ) * ease;
      if (Math.hypot(this.velX, this.velZ) > 0.035) {
        let nx = px + this.velX * dt;
        let nz = pz + this.velZ * dt;
        if(!this.mounted&&moving&&this.grounded&&this.dodgeTime<=0&&this.activeExpedition()?.push(this.player.position,nx-px,nz-pz,dt,(x,z)=>this.heightAt(x,z),(x,z,y)=>this.staticBlocked(x,z,y))){
          // Weight makes a successful push slower than running.
          nx=px+(nx-px)*.57;nz=pz+(nz-pz)*.57;
        }
        const floor = this.heightAt(nx, nz);
        const stepLimit=(climbing&&traversalAt(nx,nz)==='climb')?.30:.18;
        if(this.mounted){
          if(!sweptBlocked(px,pz,nx,nz,0,(x,z)=>!this.rideSafe(x,z))){this.player.position.x=nx;this.player.position.z=nz;}
          else{if(!sweptBlocked(px,pz,nx,pz,0,(x,z)=>!this.rideSafe(x,z)))this.player.position.x=nx;
            if(!sweptBlocked(this.player.position.x,pz,this.player.position.x,nz,0,(x,z)=>!this.rideSafe(x,z)))this.player.position.z=nz;}
        } else if ((this.diving?floor<-1.8:floor <= py + stepLimit)&&!sweptBlocked(px,pz,nx,nz,py,(x,z,y)=>this.wallBlocked(x,z,y,this.player.position))) {
          this.player.position.x = nx;
          this.player.position.z = nz;
        } else {
          if ((this.diving?this.heightAt(nx,pz)<-1.8:this.heightAt(nx,pz)<=py+.18)&&!sweptBlocked(px,pz,nx,pz,py,(x,z,y)=>this.wallBlocked(x,z,y,this.player.position))) this.player.position.x = nx;
          const slideX=this.player.position.x;
          if ((this.diving?this.heightAt(slideX,nz)<-1.8:this.heightAt(slideX,nz)<=py+.18)&&!sweptBlocked(slideX,pz,slideX,nz,py,(x,z,y)=>this.wallBlocked(x,z,y,this.player.position))) this.player.position.z = nz;
        }
        const facing = Math.atan2(this.velX, this.velZ);
        const diff = Math.atan2(
          Math.sin(facing - this.player.rotation.y),
          Math.cos(facing - this.player.rotation.y),
        );
        this.player.rotation.y += diff * (1 - Math.exp(-16 * dt));
      }

      if(moving&&!this.mounted&&this.walked<1.5&&this.trainingEnabled()){
        this.walked+=Math.hypot(this.player.position.x-px,this.player.position.z-pz);
        if(this.walked>=1.5)this.learnAction('move');
      }
      if (this.jumpQueued && !this.mounted && !swimming && (this.grounded || this.jumps<2)) {
        this.jumps=this.grounded?1:2;
        this.vy = (this.grounded?8.3:7.1)*(this.ability('spring')?1.06:1);
        this.grounded = false;
        if(this.jumps===2)this.learnAction('jump');
        this.sound(this.jumps===2?'double':'jump');
      }
      this.jumpQueued = false;
      const {x:footX,z:footZ}=this.player.position;
      const solids=this.scenery();
      const objectFloor=this.stage===OPEN_WORLD_STAGE&&!this.activeVault?this.overworld?.objectSupport(footX,footZ,py):this.activeExpedition()?.objectSupport(footX,footZ,py);
      const wetFloor=this.stage===OPEN_WORLD_STAGE&&!this.activeVault&&traversalAt(footX,footZ)==='swim'&&py<=SWIM_SITE.water+.2;
      const sceneryFloor=solids?.support(footX,footZ,py)??-Infinity;
      const floor=Math.max(wetFloor?(this.diving?Math.max(this.heightAt(footX,footZ)+.20,-2.23):SWIM_SITE.water-.19):this.heightAt(footX,footZ),sceneryFloor,objectFloor??-Infinity);
      if(this.mounted){
        const bond=this.profile.village.bond;
        if(this.mounted==='dragon'&&bond&&inVillage(footX,footZ)){
          const floor=footX< -98.5?Math.max(4.8,villageFloor(footX,footZ)+1):1;
          const delta=(Number(!!this.keys[' '])-Number(!!this.keys.z))*dt*3.6;
          const next=Math.max(floor,Math.min(dragonHeight[dragonStage(bond)],this.rideHeight+delta));
          if(next>=this.rideHeight||!this.village?.blocked(this.profile.village,footX,footZ,next-1,.52))this.rideHeight=next;
          this.player.position.y=this.rideHeight;
        }else{
          this.rideHeight=rideAltitude(this.mounted,this.rideHeight,dt,!!this.keys[' '],!!this.keys.z);
          this.player.position.y=this.heightAt(footX,footZ)+this.rideHeight;
        }
        this.vy=0;this.grounded=true;this.jumps=0;
      }else{
      if(wetFloor){this.grounded=true;this.vy=0;this.jumps=0;this.locomotion='swim';}
      if (this.grounded && floor < this.player.position.y - 0.2) {
        this.grounded = false;
      }
      if (!this.grounded) {
        this.vy -= (this.currentStage().theme==='space'?12.2:15.5) * dt;
        const nextY=this.player.position.y+this.vy*dt;
        this.player.position.y=this.vy>0&&solids?solids.ceiling(footX,footZ,py,nextY):nextY;
        if(this.vy>0&&this.player.position.y<nextY-.001)this.vy=0;
        if (this.vy <= 0 && this.player.position.y <= floor && py >= floor - 0.2) {
          this.player.position.y = floor;
          if(this.vy< -3.8&&floor> -1.1){
            this.sound('land',this.vy< -7?.9:1.14);
            this.burst(this.player.position,'dust');
          }
          this.landSpring = 1;
          this.vy = 0;
          this.grounded = true;
          this.jumps=0;
        }
      } else {
        this.player.position.y = floor;
      }

      }
      if(this.diving){this.air=Math.max(0,this.air-dt);if(!this.air)this.surfaceDive('Out of air — surfaced safely.');}
      if (this.player.position.y < -1.1&&!this.diving) this.respawn();
      if(this.stage===OPEN_WORLD_STAGE){
        this.syncOverworld();
        this.rememberWorldPosition();
        const p=this.player.position;this.keyLight.position.set(p.x-12,19,p.z+10);this.keyLight.target.position.set(p.x,0,p.z);this.keyLight.target.updateMatrixWorld();
        this.atmosphere.position.set(p.x,0,p.z);
      }
      if(!this.mounted)this.discoveryTick(dt);
      this.adventureTick();
      this.tileTick(dt);
      const site=this.activeExpedition(),wasInside=site?.cutaway;
      site?.update(this.time,this.player.position,this.orbitYaw);
      if(site?.cutaway&&!wasInside)this.orbitSnap=true;
      this.activeExpedition()?.physicsTick(dt,this.player.position,(x,z)=>this.heightAt(x,z),(x,z,y)=>this.staticBlocked(x,z,y));
      this.debris.update(dt,(x,z,y)=>Math.max(this.heightAt(x,z),this.scenery()?.support(x,z,y)??-Infinity),(x,y,z)=>this.cameraBlocked(x,y,z,.07));

      this.contactSound(Math.hypot(this.player.position.x-px,this.player.position.z-pz));
      const speedVisual=Math.hypot(this.velX,this.velZ);
      this.walkBlend=damp(this.walkBlend,Math.min(1,speedVisual/4.8),dt,10);
      this.walkPhase+=dt*(5+this.walkBlend*8);
      this.landSpring*=Math.exp(-9*dt);
      const motion={dt,time:this.time,speed:this.mounted?0:speedVisual,vy:this.vy,grounded:this.grounded,land:this.landSpring,dodge:this.dodgeTime,block:!!this.keys.control,strike:this.strike,attackLength:this.attackLength,attackType:this.attackType,attackSerial:this.attackSerial,hit:this.hitMotion,locomotion:this.locomotion,sneaking:this.sneaking,mounted:!!this.mounted};
      this.player.scale.y=damp(this.player.scale.y,this.sneaking?.84:1,dt,12);
      this.heroMotion.update(motion);
      if(this.studioHero&&this.weaponGrip)this.studioHero.update(motion,this.weaponGrip);
      this.sprout.rotation.z=.5+Math.sin(this.walkPhase*.8)*this.walkBlend*.16;
      if(this.bossDefeated&&this.deathTime>0&&this.hasBoss()){
        const boss=this.activeBoss();
        this.deathTime=Math.max(0,this.deathTime-dt);
        poseCreature(boss.b,dt,'defeat');const v=smooth(this.deathTime/.85);boss.b.scale.y=Math.max(.02,v);boss.b.scale.x=(boss.restScale?.x??1)*(1+.25*(1-v));boss.b.scale.z=(boss.restScale?.z??1)*(1+.25*(1-v));
        if(this.deathTime===0)boss.g.visible=false;
      }
      const surface=Math.max(this.heightAt(this.player.position.x,this.player.position.z),
        sceneryFloor,objectFloor??-Infinity);
      this.contact.visible = !this.diving&&surface > -4;
      this.contact.position.set(
        this.player.position.x,
        surface + 0.015,
        this.player.position.z,
      );
      const shadowScale =
        1 + Math.min(1, Math.max(0, this.player.position.y - surface)) * 0.35;
      this.contact.scale.setScalar(shadowScale);
      this.contact.material.opacity = Math.max(
        0.06,
        .92 - Math.max(0,this.player.position.y - surface) * 0.28,
      );

      if (this.stage >= 3 && this.grounded) {
        const list = this.floorList();
        for (let i = 1; i < list.length; i++) {
          const p = list[i];
          if (
            i > this.checkpoint && p.effect!=='crumble' && !p.disabled &&
            Math.hypot(
              this.player.position.x - p.x,
              this.player.position.z - p.z,
            ) < 0.8 &&
            Math.abs(this.player.position.y - p.h) < 0.1
          ) {
            this.checkpoint = i;
            this.toast('Checkpoint reached!');
          }
        }
      }

      const frameStage=this.stage;
      const activeCoins = this.currentStage().coins;
      for (let i = 0; i < activeCoins.length; i++) {
        const c = activeCoins[i];
        if (c.collected) continue;
        if(this.stage===OPEN_WORLD_STAGE&&Math.hypot(c.g.position.x-this.player.position.x,c.g.position.z-this.player.position.z)>48)continue;
        c.g.rotation.y = this.time * 2 + i * 0.42;
        c.g.position.y = c.y + Math.sin(this.time * 3 + i * 0.6) * 0.13;
        if (
          Math.hypot(
            this.player.position.x - c.g.position.x,
            this.player.position.y + 0.93 - c.g.position.y,
            this.player.position.z - c.g.position.z,
          ) < (this.wardrobe.pet==='owl'?2.0:.83)
        ) {
          c.collected = true;
          c.g.visible = false;
          if(this.stage===OPEN_WORLD_STAGE&&c.id&&!this.profile.openWorld.coins.includes(c.id))this.profile.openWorld.coins.push(c.id);
          payReward(this.profile,'coin',this.stage,c.id?.replace(':','-')??i);
          if (this.stage === 1) this.score++;
          else if (this.stage === 2) this.reefScore++;
          else this.extraScore++;
          this.burst(c.g.position);
          this.learnAction('coin');
          this.sound('coin',1+(this.currentScore()%5)*.035,c.g.position);
          this.emitHud(true);
          if (this.stage === 1 && this.score === this.coins.length) {
            this.gateFace.visible = false;
            this.portal.visible = true;
            this.toast('Garden gate unlocked!');
          } else if (this.stage === 1 && this.score % 5 === 0) {
            this.toast(`${this.score} coins found!`);
          }
        }
      }

      if (
        this.stage === 1 &&
        this.score === this.coins.length &&
        Math.hypot(this.player.position.x, this.player.position.z + 9.1) < 1.1
      ) {
        this.win();
      }
      this.petTick(dt);
      this.powerTick(dt);
      if(this.mounted){this.attackQueued=this.heavyQueued=this.specialQueued=false;this.pendingImpact=undefined;}
      if (this.canFight()) this.combatTick(dt);
      else {
        this.attackQueued = false;
        this.body.visible = true;
      }
      if(this.stage!==frameStage||this.paused)return;
      if (this.stage >= 3 && this.stage!==OPEN_WORLD_STAGE && this.challengeMode!=='survival') {
        const exit = this.stageExit();
        exit.ring.rotation.z = this.time * 0.5;
        const ready=this.missionReady();
        if(ready&&!exit.ring.visible&&this.currentStage().design?.objective!=='race')this.toast('Exit gate unlocked!');
        exit.ring.visible=ready;
        if (
          ready &&
          Math.hypot(
            this.player.position.x - exit.x,
            this.player.position.z - exit.z,
          ) < 1.25 &&
          Math.abs(this.player.position.y - exit.h) < 0.4
        ) {
          this.win();
        }
      }

      this.chips.update(dt);
      for (let i = 0; i < this.bees.length; i++) {
        const a = this.time * 0.75 + i * 2.1;
        this.bees[i].position.set(
          -5 + Math.cos(a) * 2,
          1.65 + Math.sin(a * 2) * 0.32,
          3 + Math.sin(a) * 2,
        );
        this.bees[i].rotation.y = -a;
      }
      this.portal.rotation.z = this.time * 0.6;
      this.snail.rotation.y = Math.sin(this.time * 0.35) * 0.2;

      if (now - this.lastHudEmit > 100) {
        this.emitHud(false);
        this.lastHudEmit = now;
      }
    }

    // Over-the-shoulder dolly camera
    const pitch = this.wideView ? Math.max(0.82, this.orbitPitch) : this.orbitPitch;
    const dist = this.wideView
      ? Math.max(17, this.orbitDistance * 2.2)
      : this.orbitDistance;
    const userCamera=this.controls?.dragging()||!!(this.keys.w||this.keys.a||this.keys.s||this.keys.d||this.keys.arrowup||this.keys.arrowleft||this.keys.arrowdown||this.keys.arrowright||this.keys[' '])||Math.hypot(this.mobileX,this.mobileZ)>.08;
    if(this.controls?.dragging()||this.wideView||(userCamera&&this.shot?.kind!=='crossing'))this.shot=null;
    if(this.shot){this.shot.remaining=Math.max(0,this.shot.remaining-dt);if(this.shot.remaining<=0)this.shot=null;}
    const cos = Math.cos(pitch);
    const sin = Math.sin(pitch);
    this.focus.set(
      this.player.position.x,
      this.player.position.y + 1.28,
      this.player.position.z,
    );
    this.desired.set(
      this.focus.x + Math.sin(this.orbitYaw) * cos * dist,
      this.focus.y + sin * dist,
      this.focus.z + Math.cos(this.orbitYaw) * cos * dist,
    );
    if (this.camera.aspect < 1) {
      this.desired.y += 0.8;
      this.desired.x += Math.sin(this.orbitYaw) * 1.5;
      this.desired.z += Math.cos(this.orbitYaw) * 1.5;
    }
    const groundAtCam = this.heightAt(this.desired.x, this.desired.z);
    if (groundAtCam > -4) {
      this.desired.y = Math.max(this.desired.y, groundAtCam + 0.75);
    }
    this.target.set(
      this.focus.x - Math.sin(this.orbitYaw) * (this.wideView ? 1.2 : 1.8),
      this.focus.y + (this.wideView ? -0.5 : 0.42),
      this.focus.z - Math.cos(this.orbitYaw) * (this.wideView ? 1.2 : 1.8),
    );
    if(this.shot){
      const q=this.shot.remaining/this.shot.duration;
      if(this.shot.kind==='intro'||this.shot.kind==='crossing'){
        const track=opening(this.currentStage().theme??'forest',1-q,this.orbitYaw,this.shot.kind==='crossing');
        this.desired.lerp(this.focus.clone().add(new T.Vector3(track.x,track.y,track.z)),track.weight);
        this.target.lerp(this.focus,track.weight*.72);
      }else if(this.hasBoss()){
        const b=this.activeBoss();const transforming=this.shot.kind==='transform',p=1-q;
        const blend=Math.sin(Math.PI*p)*(transforming?.86:.64);
        const angle=b.g.rotation.y+(transforming?-.68+1.36*p:.6);
        const shotPos=b.g.position.clone().add(new T.Vector3(Math.sin(angle)*7.6,transforming?3.5+Math.sin(Math.PI*p)*.9:3.9,Math.cos(angle)*7.6));
        this.desired.lerp(shotPos,blend);this.target.lerp(b.g.position.clone().add(new T.Vector3(0,transforming?1.9:1.4,0)),blend);
      }
    }
    if(this.finisher>0&&!this.paused&&!this.wideView&&!userCamera){
      const push=Math.sin(Math.PI*this.finisher/slowWindow);
      this.desired.lerp(this.focus,push*.19);this.target.lerp(this.hitPoint,push*.48);
    }
    if(this.finale){
      const win=this.finale.kind==='victory',u=this.finale.age/this.finale.length;
      const k=smooth(Math.min(1,u*2)),angle=this.finale.angle+(win?.37-u*.74:-.25+u*.4);
      const radius=win?5.9-u*.95:4.8+u*1.6;
      this.desired.copy(this.focus).add(new T.Vector3(Math.sin(angle)*radius,win?1.1-u*.8:1+u*3.8,Math.cos(angle)*radius));
      this.target.copy(this.focus);this.target.y+=win?.14:-.38;
      this.body.position.y=win?Math.abs(Math.sin(Math.PI*u*2))*.44:-.19*k;
      this.body.rotation.x=win?-.12*k:.56*k;
      this.chips.update(dt);
    }
    if(this.storyScene&&!this.reducedMotion){
      this.storyClock+=wall;
      const motion={dt,time:this.time+this.storyClock,speed:0,vy:0,grounded:true,land:0,dodge:0,block:false,strike:0,attackLength:.4,attackType:0};
      this.heroMotion.update(motion);if(this.studioHero&&this.weaponGrip)this.studioHero.update(motion,this.weaponGrip);
      const beat=this.storyScene.beats[this.storyScene.index];
      const lips=this.audio?.lips?.(beat,this.storyClock)??rest;
      const speaking=beat.focus==='hero';
      this.studioHero?.face(speaking?lips:rest,speaking?expression(beat):.08);
      if(this.storyGuide)this.activeExpedition()?.present(this.player.position,this.storyClock,beat.focus==='guide',beat.focus==='guide'?lips:rest);
      if(beat.focus==='boss'&&this.hasBoss())poseCreature(this.activeBoss().b,dt,'windup',0,Math.min(.8,this.storyClock*.52),'slam');
      const focus=this.storyScene.beats[this.storyScene.index].focus;
      const p=focus==='guide'&&this.storyGuide?this.storyGuide:focus==='boss'&&this.hasBoss()?this.activeBoss().g.position:this.player.position;
      const wide=focus==='vista',portrait=speaking||focus==='guide';
      const facing=focus==='guide'?Math.atan2(this.player.position.x-p.x,this.player.position.z-p.z):this.player.rotation.y;
      const angle=portrait?facing+(focus==='guide'?.59:-.59)+.065*Math.min(1,this.storyClock/3):this.orbitYaw+.65+Math.min(2,this.storyClock)*.12;
      const route=opening(this.currentStage().theme??'forest',Math.min(.86,this.storyClock*.19),this.orbitYaw);
      const radius=wide?11:focus==='boss'?7:speaking?2.85:2.55;
      this.focus.copy(p).add(new T.Vector3(0,focus==='boss'?1.65:speaking?1.15:focus==='guide'?.86:1.05,0));
      this.desired.copy(this.focus).add(new T.Vector3(Math.sin(angle)*radius,wide?5.6:focus==='boss'?2.2:.49,Math.cos(angle)*radius));
      if(wide)this.desired.set(this.focus.x+route.x,this.focus.y+route.y,this.focus.z+route.z);
      this.target.copy(this.focus).add(new T.Vector3(0,wide?.3:0,0));
    }
    if(this.diving){
      const p=this.player.position;this.focus.set(p.x,p.y+.70,p.z);
      this.desired.set(p.x+Math.sin(this.orbitYaw)*1.9,-.65,p.z+Math.cos(this.orbitYaw)*1.9);
      const r=Math.hypot(this.desired.x-SWIM_SITE.x,this.desired.z-SWIM_SITE.z);if(r>2.15){this.desired.x=SWIM_SITE.x+(this.desired.x-SWIM_SITE.x)*2.15/r;this.desired.z=SWIM_SITE.z+(this.desired.z-SWIM_SITE.z)*2.15/r;}
      this.target.copy(this.focus);this.target.y+=.20;
    }
    const chamber=this.activeExpedition();
    const indoors=chamber?.cutaway&&!this.storyScene&&!this.activeVault;
    if(indoors){
      const distance=this.wideView?10.8:7.45;
      const elevation=this.wideView?1.15:Math.min(1.2,Math.max(.96,.86+pitch*.38));
      const horizontal=distance*Math.cos(elevation);
      this.focus.copy(this.player.position);this.focus.y+=1.03;
      this.target.copy(this.focus);
      this.desired.set(this.focus.x+Math.sin(this.orbitYaw)*horizontal,
        this.focus.y+distance*Math.sin(elevation),this.focus.z+Math.cos(this.orbitYaw)*horizontal);
    }
    const baseFov=this.camera.aspect<1?57:indoors?49:41;
    const fov=baseFov+(this.wideView?3:Math.min(3.8,Math.max(0,Math.hypot(this.velX,this.velZ)-4.6)*1.1));
    this.camera.fov=damp(this.camera.fov,fov,dt,5);this.camera.updateProjectionMatrix();
    this.cameraShake = Math.max(0, this.cameraShake - dt);
    if (!this.reducedMotion&&this.cameraShake > 0) {
      this.desired.x += Math.sin(now * 0.08) * this.cameraShake * 0.48;
      this.desired.y += Math.cos(now * 0.11) * this.cameraShake * 0.38;
    }
    const gameplay=!this.storyScene&&!this.finale&&!this.shot&&!this.diving;
    const fighting=gameplay&&!indoors&&!this.wideView&&!this.mounted&&!this.controls?.dragging()
      &&this.time>=this.manualViewUntil&&this.frameFight();
    const anchor=fighting?this.target:this.focus;
    const minimum=this.diving?1.65:fighting?Math.max(MIN_BOOM,this.desired.distanceTo(anchor)*.94):MIN_BOOM;
    this.followCamera.resolve(anchor,this.desired,this.boomBlocked,wall,this.orbitSnap,this.cameraSafe,minimum);
    // Recenter when an obstacle shifts the camera off the requested shoulder.
    if(gameplay&&!fighting){
      const offset=this.cameraSafe.distanceTo(this.desired);
      this.target.lerp(this.focus,Math.min(1,offset/2));
    }
    this.desired.copy(this.cameraSafe);
    const cutCamera=this.orbitSnap||this.camera.position.distanceTo(this.desired)>22;
    if (cutCamera) {
      this.camera.position.copy(this.desired);
      this.look.copy(this.target);
      this.orbitSnap = false;
    } else {
      this.camera.position.lerp(this.desired, 1 - Math.exp(-dt * 7));
      this.look.lerp(this.target, 1 - Math.exp(-dt * 10));
    }
    this.followCamera.settle(anchor,this.camera.position,this.desired,this.boomBlocked,fighting?MIN_BOOM:minimum);
    if(fighting&&this.camera.position.distanceTo(this.focus)<MIN_BOOM){
      this.camera.position.copy(this.desired);
      this.look.copy(this.target);
    }
    // Match the cut to the smoothed camera, including fast 180° touch turns.
    if(indoors){
      const angle=Math.atan2(this.camera.position.x-this.focus.x,this.camera.position.z-this.focus.z);
      const local=caveLocal(chamber.plan,this.player.position.x,this.player.position.z);
      chamber.shell.cut(true,angle-chamber.plan.angle,local.u,local.v);
    }
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    if(gameplay)heroView.value.copy(this.focus).applyMatrix4(this.camera.matrixWorldInverse);
    else heroView.value.set(0,0,0);
    if(fighting)foeView.value.copy(this.opponent).applyMatrix4(this.camera.matrixWorldInverse);
    else foeView.value.set(0,0,0);
    const theme=this.currentStage().theme||'forest',weather=climateAt(theme,this.time,this.wardrobe.lighting,this.reducedMotion);
    flowClock.value=this.time;
    this.climate?.update(theme,this.time,this.wardrobe.lighting,this.player.position,this.camera,this.reducedMotion,dt,!!chamber?.cutaway&&!this.activeVault,
      this.storyScene?.beats[this.storyScene.index].focus??(this.finale?'hero':undefined));
    this.sea.visible=!this.diving;
    if(this.diving&&this.scene.fog instanceof T.FogExp2){this.scene.fog.color.setHex(0x317b8e);this.scene.fog.density=.14;}

    clayWetness.value=damp(clayWetness.value,(weather.weather==='rain'||weather.weather==='storm')?weather.intensity:0,dt,1.6);
    for(let i=0;i<this.skyClouds.length;i++){
      const cloud=this.skyClouds[i],base=this.cloudPositions[i],wind=this.reducedMotion?.12:weather.wind;
      cloud.position.copy(base);
      cloud.position.x+=(this.stage===OPEN_WORLD_STAGE?this.player.position.x:0)+Math.sin(this.time*.044+i)*wind*3.2;
      cloud.position.z+=(this.stage===OPEN_WORLD_STAGE?this.player.position.z:0)+Math.cos(this.time*.029+i)*1.4;
    }
    const combat=this.bossAwake&&!this.bossDefeated?this.bossForm:0;
    if(!this.muted)this.audio.update(theme,combat,!!indoors||!!this.activeVault,weather.day<.32,this.storyScene,this.wardrobe,this.player.position,Math.atan2(this.camera.position.x-this.look.x,this.camera.position.z-this.look.z));
    if(this.cinema)this.cinema.draw(this.scene,dt,this.time,this.camera.position.distanceTo(this.look),this.reducedMotion||cutCamera,!!this.shot||!!this.storyScene||!!this.finale);else this.renderer.render(this.scene,this.camera);
  };

  private initBindings(): void {
    this.controls=bindControls(window,document,this.renderer.domElement,{
      playing:()=>this.playing(),story:()=>!!this.storyScene,
      advance:skip=>this.advanceStory(skip),cancel:()=>this.cancelOverlay(),
      pack:()=>this.toggleAdventure(),view:()=>this.toggleView(),
      key:(k,pressed,trigger)=>this.setTouchKey(k,pressed,trigger),
      clear:()=>this.clearInput(),suspend:()=>this.suspendPlay(),
      drag:(dx,dy)=>{
        this.manualViewUntil=this.time+1.2;this.shot=null;this.orbitYawTarget-=dx*.006;
        this.orbitPitchTarget=T.MathUtils.clamp(this.orbitPitchTarget+dy*.005,.16,1.22);
      },
      zoom:delta=>{this.manualViewUntil=this.time+1.2;this.shot=null;this.orbitZoom=T.MathUtils.clamp(this.orbitZoom+delta*.006,4.8,13);}
    });
    const unlock=()=>this.audio.unlock();
    window.addEventListener('pointerdown',unlock,true);
    window.addEventListener('keydown',unlock,true);
    this.cleanupFns.push(()=>{
      window.removeEventListener('pointerdown',unlock,true);
      window.removeEventListener('keydown',unlock,true);
    });
    const onResize=()=>{this.budget.restart();this.resize();};
    window.addEventListener('resize',onResize);
    // Preserve Android bridge callbacks on window
    window.clayPause=()=>this.suspendPlay();
    window.clayBack=()=>{
      if(this.finale){this.endFinale();return true;}
      if(this.adventurePanel||this.journalVisible||this.shopVisible||this.wardrobeVisible||this.storyScene)this.cancelOverlay();
      else if(this.menuMode==='menu')return false;
      else if(!this.paused)this.pause();
      else if(!this.loadingStage)this.mainMenu();
      return true;
    };
    window.clayMonetizationState = (state: StoreState) => {
      this.storeState = state;
      this.storeSynced = true;
      this.applyWardrobe();
      this.callbacks.onStoreChange({ ...state });
    };
    window.clayRewardEarned = () => {
      if (this.won || this.menuMode === 'menu' || this.menuMode === 'intro') {
        return;
      }
      this.health = Math.min(this.maxHealth(), this.health + 1);
      this.shieldTime = Math.max(this.shieldTime, 10);
      this.storeState = {
        ...this.storeState,
        status: 'Reward earned! Heart restored + 10-second shield.',
      };
      this.callbacks.onStoreChange({ ...this.storeState });
      this.emitHud(true);
      this.toast('Reward earned: heart + 10s shield!');
    };

    this.cleanupFns.push(() => {
      this.controls?.dispose();
      window.removeEventListener('resize',onResize);
      delete window.clayPause;
      delete window.clayBack;
      delete window.clayMonetizationState;
      delete window.clayRewardEarned;
    });
  }

  private resize(): void {
    this.idleDrawn=false;
    const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);
    const q=this.budget.tier;
    const ratio=this.budget.resolution(w,h,window.devicePixelRatio);
    if(this.renderer.getPixelRatio?.()!==ratio)this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w,h);
    this.camera.aspect=w/h;this.camera.fov=w/h<1?57:41;
    this.camera.updateProjectionMatrix();
    this.climate?.configure(q,this.budget.mobile);
    clayDetail.value=q==='high'?1:q==='medium'?.55:0;
    flowQuality.value=q==='high'?1:q==='medium'?.60:0;
    if(q==='low'){
      this.cinema?.dispose();this.cinema=null;
    }else if(!this.cinema&&!this.cinemaFailed&&this.renderer.extensions.has('EXT_color_buffer_float')){
      try{this.cinema=new CinemaRenderer(this.renderer,this.scene,this.camera);}
      catch(error){this.cinemaFailed=true;console.warn('Cinematic effects unavailable',error);}
    }
    this.cinema?.configure(q,w,h,this.budget.mobile);
  }

  private computeGoalText(): string {
    if(this.activeVault)return 'Solve the runic seal, defeat the secret guardian, and return through the entrance.';
    if(this.stage===OPEN_WORLD_STAGE)return 'Follow the paths, meet the guide, discover the cave and challenge the local guardian. All regions are open.';
    const active = this.currentStage().coins;
    const n = this.currentScore();
    const design=this.currentStage().design;
    if(design)return this.missionReady()&&design.objective!=='race'?'Objective complete! Reach the glowing exit.':design.hint;
    if (this.stage === 1) {
      return n === active.length
        ? 'The gate is open! Head to the garden.'
        : 'Collect every golden coin to open the garden gate.';
    }
    if (this.stage === 2) {
      return this.checkpoint
        ? 'Mushroom King: dodge attacks, then strike while stunned.'
        : 'Cross the moving rafts, defeat the Mushroom King.';
    }
    if (this.hasBoss() && !this.bossDefeated) {
      return this.stage === 4
        ? 'Collect coins and defeat the Frost Guardian on the far shore.'
        : this.currentStage().goal || '';
    }
    return n === active.length
      ? 'All coins found! Reach the glowing gate.'
      : this.currentStage().goal ||
          'Jump from mesa to mesa and collect every coin.';
  }

  private walked=0;
  private nextPulse=0;
  private lastSeal?:string;
  private tracked='auto';
  private pin?:Biome;

  private combatRules(){
    return DIFFICULTIES[difficultyFor(this.challengeMode,this.wardrobe.difficulty)];
  }
  private trainingEnabled(){
    return !this.profile.guide.skipped&&['story','free','overworld'].includes(this.challengeMode);
  }
  private learnAction(id:Lesson){
    const guide=this.profile?.guide;
    if(!guide||guide.done.includes(id)||!this.trainingEnabled())return;
    guide.done.push(id);
    saveProfile(this.profile);
  }
  public tutorial(replay:boolean){
    const guide=this.profile.guide;
    guide.skipped=!replay;
    if(replay){guide.done=[];this.walked=0;}
    saveProfile(this.profile);this.emitHud(true);
  }
  public collectTrophy(id:string){
    if(!this.overlayVisible||!this.paused||this.loadingStage||this.storyScene||!claimTrophy(this.profile,id))return;
    saveProfile(this.profile);this.sound('reward');this.emitHud(true);
  }
  public trackQuest(id:string,region?:Biome){
    if(!this.playing())return;
    if(region){
      if(this.stage!==OPEN_WORLD_STAGE||this.activeVault||!REGION_PLANS.some(r=>r.theme===region))return;
      this.pin=this.pin===region&&this.tracked==='pin'?undefined:region;
      id=this.pin?'pin':'auto';
    }
    this.tracked=id;
    this.emitHud(true);
  }
  private guideHud(info:StageEntry,boss:BossFight|null,discovery:HudSnapshot['discovery'],adventure:HudSnapshot['adventure']){
    if(!this.playing())return {};
    const player=this.player.position;
    const gate=this.stage<=TOTAL_LEVELS&&this.stage!==2&&this.missionReady()
      ?this.stage===1?{x:0,z:-9.1}:this.stageExit():undefined;
    const cave=this.activeExpedition()?.destination(player);
    const region=this.pin&&REGION_PLANS.find(r=>r.theme===this.pin);
    if(region&&Math.hypot(region.spawn.x-player.x,region.spawn.z-player.z)<1.6){
      this.pin=undefined;
      if(this.tracked==='pin')this.tracked='auto';
    }
    const trail=track({
      level:this.stage,mode:this.challengeMode,info,player,yaw:this.orbitYaw,choice:this.tracked,
      boss:boss&&!this.bossDefeated?boss.g.position:undefined,awake:this.bossAwake,gate,
      emeralds:this.treasureItems.filter(g=>g.visible).map(g=>g.position),cave,discovery,adventure,
      stations:this.adventureSite()&&inVillage(player.x,player.z)?stations:undefined,
      village:this.adventureSite()?this.village?.destination(this.profile.village,player):undefined,
      sky:this.adventureSite()?this.village?.sky(this.profile.village,player):undefined,rescue:this.camp()?.target,
      pin:this.pin&&region?{label:region.name,point:region.spawn}:undefined,
      vaultCleared:!!info.theme&&!!this.profile.discovery?.vaults.includes(info.theme),
    });
    if(!this.activeVault)this.tracked=trail?.choice??'auto';
    const lesson=!(this.stage===OPEN_WORLD_STAGE&&(inVillage(player.x,player.z)||['village','sky','rescue'].includes(this.tracked)))&&trail?.choice!=='cave'&&!this.activeVault&&!this.mounted&&!this.diving&&(!this.bossAwake||this.bossDefeated)&&this.trainingEnabled()
      ?nextLesson(this.profile.guide,this.canFight(),!!cave,!!trail?.options.some(t=>t.id==='coin')):undefined;
    return {trail,lesson};
  }
  private discoveryHud(){
    const save=this.discoverySave();
    if(this.activeVault)return this.activeVault.room.hud(save,this.player.position,this.time,this.bossDefeated);
    const site=this.discoveries.get(this.openRegion??this.currentStage().theme??'forest');if(!site)return undefined;
    const hud=site.hud(save,this.player.position,this.time),p=this.player.position;
    return {...hud,diving:this.diving,air:this.air,airMax:this.airMax,canDive:this.diving||(traversalAt(p.x,p.z)==='swim'&&p.y<=SWIM_SITE.water+.2&&overworldHeight(p.x,p.z)<-1.8)};
  }
  private emitHud(force: boolean): void {
    if (this.disposed) return;
    if (!force && !this.toastVisible && this.paused) return;
    refreshDay(this.profile);
    const info = this.currentStage();
    const activeBoss = this.hasBoss() ? this.activeBoss() : null;
    const climate=climateAt(info.theme||'forest',this.time,this.wardrobe.lighting,this.reducedMotion);
    const elite=(info.enemies||[]).filter(e=>e.role==='elite'&&e.alive&&(this.stage!==OPEN_WORLD_STAGE||e.region===info.theme)&&Math.hypot(e.g.position.x-this.player.position.x,e.g.position.z-this.player.position.z)<7)
      .sort((a,b)=>a.g.position.distanceToSquared(this.player.position)-b.g.position.distanceToSquared(this.player.position))[0];
    const stageNames=this.levelNames??=Array.from({length:TOTAL_LEVELS},(_,i)=>this.stageInfo[i+1]?.name||`World ${i+1}`);
    if(this.clearedLevels.length!==this.completed.size)this.clearedLevels=[...this.completed];
    const powerStatus = [
      this.speedTime > 0 ? `SPEED ${Math.ceil(this.speedTime)}s` : '',
      this.shieldTime > 0 ? `SHIELD ${Math.ceil(this.shieldTime)}s` : '',
      this.powerTime > 0 ? `POWER ${Math.ceil(this.powerTime)}s` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const discovery=this.stage===OPEN_WORLD_STAGE?this.discoveryHud():undefined;
    const adventure=this.adventureHud();
    this.callbacks.onHudChange({
      ...this.guideHud(info,activeBoss,discovery,adventure),
      lastSeal:this.lastSeal,
      saveWarning:storageWarning(),
      stage: this.stage,
      stageName: info.name,
      biomeName:BIOME_ART[info.theme||'forest'].name,
      climateLabel:formatWorldTime(climate.hour)+' · '+climate.label,
      levelStyle:this.activeVault?'Hidden vault':this.stage===OPEN_WORLD_STAGE?'Continuous open world':info.design?.label||'Classic adventure',
      missionProgress:this.missionProgress(),
      storyScene:this.storyScene,
      expedition:this.activeExpedition()?.status(this.player.position,
        Math.atan2(this.camera.position.x-this.look.x,this.camera.position.z-this.look.z)),
      discovery,adventure,village:this.villageHud(),adventurePanel:this.adventurePanel,journalVisible:this.journalVisible,
      openWorld:this.stage===OPEN_WORLD_STAGE&&!this.activeVault?{x:(this.player.position.x-WORLD_MIN_X)/WORLD_WIDTH,z:(this.player.position.z-WORLD_MIN_Z)/WORLD_DEPTH,region:info.theme||'forest',visited:[...this.profile.openWorld.visited],quests:[...this.profile.openWorld.quests],bosses:[...this.profile.openWorld.bosses]}:undefined,
      score: this.currentScore(),
      totalCoins: info.coins.length,
      health: this.health,
      maxHealth:this.maxHealth(),
      profile:{...this.profile,heroes:[...this.profile.heroes],pets:[...this.profile.pets],secretMissions:[...this.profile.secretMissions]},
      challengeMode:this.challengeMode,
      challengeText:this.challengeStatus(),
      canFight: this.canFight(),
      hasBoss: this.hasBoss(),
      bossAwake: this.bossAwake,
      bossDefeated: this.bossDefeated,
      bossName: activeBoss?.name || '',
      bossPhase: 'Form '+this.bossForm+'/3 · '+this.bossPhaseText,
      sneaking:this.sneaking,detected:this.detected,comboCount:comboActive(this.combo,this.time)?this.combo.count:0,comboReady:comboActive(this.combo,this.time)&&this.combo.lights>=2,
      miniBoss:elite?{name:elite.eliteName??'Mini-boss',hp:elite.hp,maxHP:elite.maxHP??8,phase:elite.hp<=(elite.maxHP??8)*.5?'Enraged':elite.attackPhase==='windup'?((elite.eliteRound??0)%2?'Orb volley':'Ground slam'):'Sentinel'}:undefined,
      bossHP: this.bossHP,
      bossMaxHP: activeBoss?.max || 1,
      goal: this.computeGoalText(),
      progressCount: this.completed.size,
      totalStages: TOTAL_LEVELS,
      completedStages: this.clearedLevels,
      stageNames,
      powerStatus,
      dodgeReadyText:
        this.dodgeCooldown > 0
          ? `Dodge ${this.dodgeCooldown.toFixed(1)}s`
          : 'Dodge',
      wideView: this.wideView,
      muted: this.muted,
      renderTier:this.budget.tier,scaled:this.budget.reduced,
      feedback:this.feedbackUntil>this.time?this.feedback:undefined,
      cooldowns:{skill:this.specialCooldown,guard:this.blockCooldown,dodge:this.dodgeCooldown,counter:Math.max(0,this.counterUntil-this.time)},
      menuMode: this.menuMode,
      paused: this.paused,
      finale:this.finale?.kind,won: this.won,
      modalIcon: this.modalIcon,
      modalTitle: this.modalTitle,
      modalText: this.modalText,
      resumeLabel: this.resumeLabel,
      newGameLabel: this.newGameLabel,
      overlayVisible: this.overlayVisible,
      wardrobeVisible: this.wardrobeVisible,
      shopVisible: this.shopVisible,
      toastMessage: this.toastMessage,
      toastVisible: this.toastVisible,
      wardrobe: { ...this.wardrobe },
      weaponLabel: this.weapon().name,
      errorMessage: this.errorMessage,
    });
  }

  // Public UI actions called by React components
  private releaseGeneratedStage(index:number){
    const entry=this.stageInfo[index],spec=this.worldSpecs[index-5];
    if(!entry?.world||!spec)return;
    const root=entry.world;root.removeFromParent();
    const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
    for(const obj of Object.values(this)){
      if(obj instanceof T.BufferGeometry)geos.add(obj);
      if(obj instanceof T.Material)mats.add(obj);
    }
    Object.values(this.pickupMaterials).forEach(m=>mats.add(m));
    this.worldArt.geometries.forEach(g=>geos.add(g));
    this.worldArt.materials.forEach(m=>mats.add(m));mats.add(this.worldArt.shadowMaterial);
    this.worldArt.environment.materials.forEach(m=>mats.add(m));this.worldArt.environment.release(root);
    this.studio?.geometries.forEach(g=>geos.add(g));this.studio?.materials.forEach(m=>mats.add(m));
    this.scene.traverse(o=>{if(o instanceof T.Mesh){geos.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))mats.add(m);}});
    const deadGeos=new Set<T.BufferGeometry>(),deadMats=new Set<T.Material>(),deadSkeletons=new Set<T.Skeleton>();
    root.traverse(o=>{if(o instanceof T.Mesh){if(!geos.has(o.geometry))deadGeos.add(o.geometry);
      for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(!mats.has(m))deadMats.add(m);
      if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.SkinnedMesh)deadSkeletons.add(o.skeleton);}});
    deadSkeletons.forEach(s=>s.dispose());if(entry.fight?.initialRig)disposeCreature(entry.fight.initialRig.body);
    deadGeos.forEach(g=>g.dispose());deadMats.forEach(m=>m.dispose());
    this.stageInfo[index]={...spec,world:null,coins:[],spawn:[0,0,12]};
  }
  // Keep the current scene intact until the destination models are available.
  private visitStage(next:number,after:()=>void){
    if(this.loadingStage||this.disposed)return;
    const theme=next===OPEN_WORLD_STAGE?'all':this.stageInfo[next]?.theme;
    const pending=theme?this.studio?.prepare?.(theme):undefined;
    const enter=()=>{
      if(this.disposed)return;
      this.loadingStage=false;
      this.prev=performance.now();
      this.setStage(next);
      after();
      if(this.pauseAfterLoad||document.hidden||this.graphicsLost){
        this.pauseAfterLoad=false;
        if(!this.paused)this.pause();
      }
    };
    if(!pending){enter();return;}
    this.loadingStage=true;
    this.audio?.quiet();this.clearInput();
    this.callbacks.onLoading?.(true);
    void pending.then(enter).catch(error=>{
      if(this.disposed)return;
      console.error('Stage loading failed',error);
      this.loadingStage=false;
      this.callbacks.onError('The destination could not load. Try compatibility mode.');
    }).finally(()=>{if(!this.disposed)this.callbacks.onLoading?.(false);});
  }

  public setStage(next: number): void {
    this.rememberWorldPosition(true);
    this.stopMount();this.adventurePanel=false;this.journalVisible=false;this.leaveVault(false);this.diving=false;this.air=0;
    if(next===OPEN_WORLD_STAGE&&!this.overworld)this.buildOverworld();
    const target = this.stageInfo[next];
    if (!target) return;
    if(this.stage!==next && this.stage>=5&&this.stage!==OPEN_WORLD_STAGE)this.releaseGeneratedStage(this.stage);
    if (!target.world) this.buildWorld(next - 5);
    this.stage = next;
    for (let i = 1; i < this.stageInfo.length; i++) {
      const entry = this.stageInfo[i];
      if (entry?.world) entry.world.visible = i === next;
    }
    if(next!==OPEN_WORLD_STAGE){this.keyLight.position.set(-12,19,10);this.keyLight.target.position.set(0,0,0);this.keyLight.target.updateMatrixWorld();this.atmosphere.position.set(0,0,0);}
    const updated = this.currentStage();
    this.applyBiomeLook(updated.theme||'forest');
    this.reset();
  }

  public selectStageFromDropdown(next: number): void {
    if(this.loadingStage||this.graphicsLost)return;
    if(next===OPEN_WORLD_STAGE){this.startChallenge('overworld');return;}
    if(next<1||next>TOTAL_LEVELS)return;
    this.storyMode = false;this.challengeMode='free';
    this.visitStage(next,()=>{this.menuMode='play';this.emitHud(true);});
  }

  public reset(): void {
    this.tracked='auto';this.pin=undefined;this.lastSeal=undefined;
    this.stopMount();this.adventurePanel=false;this.journalVisible=false;this.leaveVault(false);this.diving=false;this.air=0;
    this.finale=undefined;this.finisher=0;this.body.rotation.x=0;this.body.position.y=0;
    this.storyScene=undefined;this.storyGuide=undefined;
    this.debris.clear();this.impulses.clear();this.nav.clear();
    this.sneaking=false;this.noiseUntil=0;this.detected=false;this.combo=emptyCombo();this.comboDamage=0;this.swingConfirmed=false;this.bufferedAttack=null;this.player.scale.y=1;this.bossForm=1;this.transformRemaining=0;this.transformLength=0;
    this.clearInput();
    this.jumpQueued = this.attackQueued = this.dodgeQueued = this.heavyQueued=this.specialQueued=false;
    this.checkpoint=0;this.jumps=0;this.challengeElapsed=0;this.specialCooldown=0;this.blockCooldown=0;this.petTimer=0;
    this.paused = this.won = false;
    this.vy = 0;
    this.grounded = true;
    this.strike = 0;this.pendingImpact=undefined;this.locomotion=undefined;this.hitMotion=0;this.attackSerial=0;this.enemyMovement=new WeakMap();this.attackLength=.4;this.attackType=0;this.deathTime=0;
    this.bossReveal?.hide();this.heroMotion.reset();this.studioHero?.reset();const duration=entrances[this.currentStage().theme??'forest'][5];
    this.shot=(!this.reducedMotion&&!this.compatibilityMode&&['story','free','overworld'].includes(this.challengeMode))?{kind:'intro',duration,remaining:duration}:null;
    this.immunity = 0;
    this.health = this.maxHealth();
    this.dodgeTime = this.dodgeCooldown = 0;
    this.speedTime = this.shieldTime = this.powerTime = 0;
    this.mobileX = this.mobileZ = 0;
    this.clearOrbs();
    this.velX = this.velZ = this.walkBlend = this.landSpring = 0;
    this.player.visible = true;
    this.body.visible = true;
    this.swipe.visible = false;
    this.chips.clear();this.budget.restart();this.stepDistance=this.impactTime=this.counterUntil=this.cameraShake=0;
    this.counterStrike=false;this.feedback=undefined;this.feedbackUntil=0;this.audio.quiet();
    this.player.position.set(...this.currentStage().spawn);
    if(this.stage===OPEN_WORLD_STAGE)this.resetOverworld();
    const expedition=this.currentStage().expedition;
    if(expedition&&this.stage!==OPEN_WORLD_STAGE){
      expedition.root.visible=['story','free','endless'].includes(this.challengeMode);
      expedition.reset(questClaimed(this.profile.secretMissions,this.stage),
        this.profile.caveCaches.includes(cacheId(this.currentStage().theme??'forest',this.stage)));
    }
    this.petModel.position.copy(this.player.position).add(new T.Vector3(.8,.1,.4));
    for (const c of this.currentStage().coins) {
      c.collected = this.stage===OPEN_WORLD_STAGE&&!!c.id&&this.profile.openWorld.coins.includes(c.id);
      c.g.visible = !c.collected;
    }
    for(const t of this.currentStage().tiles||[]){t.floor.disabled=false;t.elapsed=t.rest=t.cool=0;t.g.visible=true;t.g.position.set(t.floor.x,t.floor.h,t.floor.z);t.g.rotation.z=0;}
    for(const m of this.currentStage().markers||[]){m.done=false;m.g.visible=true;m.mesh.material=this.currentStage().design?.objective==='switches'?this.orange:this.violet;}
    for (const p of this.currentStage().powerups || []) {
      p.taken = false;
      p.g.visible = true;
    }
    if (this.stage === 1) {
      this.score = 0;
      this.gateFace.visible = true;
      this.portal.visible = false;
    } else if (this.stage === 2) {
      this.reefScore = 0;
      this.checkpoint = 0;
      this.resetFight();
      for (const e of this.critters) {
        e.alive = true;
        e.hp = 2;
        e.state = 'patrol';
        e.timer = 0;e.deathAnimation=0;e.b.scale.setScalar(1);resetCreature(e.b);e.b.rotation.x=0;
        e.g.visible = true;
        e.g.position.set(e.x, 0, e.z);
      }
    } else {
      this.extraScore = this.stage===OPEN_WORLD_STAGE?this.currentStage().coins.filter(c=>c.collected).length:0;
      this.checkpoint = 0;
      if(this.stage!==OPEN_WORLD_STAGE)this.stageExit().ring.visible = false;
      if (this.hasBoss()) this.resetFight();
      else {
        this.bossDefeated = false;
        this.bossAwake = false;
      }
      if (this.stage >= 5) {
        for (const e of this.currentStage().enemies || []) {
          e.alive = true;
          e.hp = e.maxHP??2;
          e.cool = 0;e.t=0;e.eliteRound=0;e.deathAnimation=0;e.b.scale.setScalar(1);resetCreature(e.rig?.body??e.b);e.b.rotation.x=0;e.attackPhase=undefined;if(e.warning)e.warning.visible=false;
          e.g.visible = true;
          if(this.stage===OPEN_WORLD_STAGE)e.h=overworldHeight(e.x,e.z);
          e.g.position.set(e.x, e.h, e.z);
        }
      }
    }
    if(this.challengeMode==='bossRush'&&this.hasBoss()){
      const b=this.activeBoss();
      this.player.position.set(b.x,b.base,b.z+Math.min(2.5,(b.arena?.r||4)-.5));
      this.bossAwake=true;
    }
    this.setupChallengeItems();
    this.player.rotation.y = Math.PI;
    this.manualViewUntil=0;this.trackedOpponent=undefined;
    this.orbitYaw = this.orbitYawTarget = 0;
    this.orbitPitch = this.orbitPitchTarget = 0.48;
    this.orbitZoom = this.orbitDistance = 8.3;
    this.orbitSnap = true;
    this.overlayVisible = false;
    this.toast(`Welcome to ${this.currentStage().name}!`);
    this.emitHud(true);
  }

  public restartCurrentLevel(): void {
    if(this.loadingStage||this.graphicsLost)return;
    if(this.stage===OPEN_WORLD_STAGE){
      this.leaveVault(false);
      delete this.profile.openWorld.checkpoint;
    }
    if(this.challengeMode==='bossRush'||this.challengeMode==='survival'||this.challengeMode==='endless'){this.startChallenge(this.challengeMode);return;}
    this.reset();
    this.menuMode = 'play';
    this.emitHud(true);
  }
  public startChallenge(mode:ChallengeMode):void{
    if(this.loadingStage||this.graphicsLost)return;
    this.challengeMode=mode;this.storyMode=mode==='story';this.runCount=0;this.rushIndex=0;this.survivalWave=1;
    let level=Math.max(5,this.firstUncleared());
    if(mode==='bossRush')level=this.rushStages[0];
    if(mode==='survival')level=TOTAL_LEVELS+1;
    if(mode==='overworld')level=OPEN_WORLD_STAGE;
    if(mode==='story'||mode==='free')level=this.firstUncleared();
    this.visitStage(level,()=>{
      this.menuMode='play';this.overlayVisible=false;this.paused=false;
      if(mode==='story')this.showStory(chapterScene(this.stage,this.currentStage().name),undefined,true);
      this.emitHud(true);
    });
  }
  private challengeStatus():string{
    if(this.activeVault)return 'HIDDEN VAULT · '+this.discoverySave().vaults.length+'/12 cleared';
    if(this.challengeMode==='overworld')return 'OPEN WORLD · '+this.profile.openWorld.quests.length+'/12 caves';
    if(this.challengeMode==='trial')return 'TIME LEFT '+Math.max(0,Math.ceil(100-this.challengeElapsed))+'s';
    if(this.challengeMode==='treasure')return 'EMERALDS '+this.treasures+'/3';
    if(this.challengeMode==='bossRush')return 'GUARDIAN '+(this.rushIndex+1)+'/10';
    if(this.challengeMode==='endless')return 'STREAK '+this.runCount+' levels';
    if(this.challengeMode==='survival')return 'WAVE '+this.survivalWave+' · '+(this.currentStage().enemies||[]).filter(e=>e.alive).length+' guards';
    return '';
  }
  private failChallenge(reason:string){
    if(this.paused||this.won)return;
    this.paused=true;this.won=false;this.menuMode='fail';this.overlayVisible=true;
    this.outcome('defeat');
    this.modalIcon='🌱';this.modalTitle='Challenge ended';this.modalText=reason;
    this.resumeLabel='Retry challenge';this.newGameLabel='Main menu';saveProfile(this.profile);this.emitHud(true);
  }
  private emeraldSpot(floors:PlatformFloor[],index:number,slot:number){
    // Keep the original layout where possible, then search the same island first.
    for(let offset=0;offset<floors.length;offset++){
      const f=floors[(index+offset)%floors.length];
      if(f.disabled||f.effect==='spring')continue;
      const h=f.h;
      const clear=(x:number,z:number)=>this.floorContains(f,x,z)&&
        Math.abs(this.heightAt(x,z)-h)<.05&&!this.wallBlocked(x,z,h);
      const fits=(x:number,z:number)=>clear(x,z)&&clear(x-.3,z)&&clear(x+.3,z)&&
        clear(x,z-.3)&&clear(x,z+.3)&&this.treasureItems.every(g=>Math.hypot(g.position.x-x,g.position.z-z)>1.5);
      const x=f.x+(slot%2?-1:1)*f.r*.6,z=f.z+(slot-1)*.8;
      if(fits(x,z))return {x,z,h};
      for(const radius of [.5,.25,.75,0])for(let step=0;step<16;step++){
        const angle=(step+slot*5)*Math.PI/8;
        const x=f.x+Math.cos(angle)*radius*f.r,z=f.z+Math.sin(angle)*radius*f.rz;
        if(fits(x,z))return {x,z,h};
      }
    }
  }
  private setupChallengeItems(){
    for(const g of this.treasureItems)g.removeFromParent();this.treasureItems=[];this.treasures=0;
    if(this.challengeMode==='treasure'){
      const info=this.currentStage();const floors=(info.floors||[]).filter(f=>f.effect!=='crumble');if(!info.world||!floors.length)return;
      const indices=[Math.min(1,floors.length-1),Math.floor(floors.length/2),Math.max(0,floors.length-2)];
      for(let i=0;i<3;i++){
        const spot=this.emeraldSpot(floors,indices[i],i);
        if(!spot)throw new Error('No clear emerald location in stage '+this.stage);
        const g=this.group(spot.x,spot.h+.55,spot.z,info.world);
        this.mesh(this.cone,this.leaf2,0,.08,0,.23,.5,.23,g);
        this.mesh(this.cone,this.leaf2,0,-.22,0,.23,.5,.23,g).rotation.z=Math.PI;
        this.mesh(this.torus,this.gleam,0,0,0,.34,.34,.15,g).rotation.x=Math.PI/2;
        this.treasureItems.push(g);
      }
    }
    if(this.challengeMode==='survival')this.spawnSurvivalWave();
  }
  private spawnSurvivalWave(){
    const info=this.currentStage();if(!info.world)return;
    for(const e of info.enemies||[])e.g.removeFromParent();
    info.enemies=[];
    const count=Math.min(3+this.survivalWave,12);
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count,x=Math.sin(a)*6,z=Math.cos(a)*6;
      const g=this.group(x,0,z,info.world),b=this.group(0,0,0,g);
      const rig=this.studio?.creature(info.theme??'castle','Enemy',b);
      if(!rig){
      this.blob(this.stone,0,.45,0,.47,.46,.45,b);
      this.blob(this.yellow,0,.26,.39,.29,.16,.07,b);
      for(const side of [-1,1]){
        this.blob(this.cream,side*.16,.5,.36,.11,.14,.075,b);
        this.blob(this.dark,side*.16,.49,.43,.05,.07,.03,b);
        this.blob(this.orange,side*.36,.36,0,.16,.26,.15,b);
      }
      }
      info.enemies.push({g,b,x,z,h:0,hp:2+Math.floor(this.survivalWave/3),role:(['scout','shield','caster'] as const)[i%3],rig,warning:this.groundRing(g,1.35),t:0,cool:0,alive:true});
    }
  }
  private challengeTick(dt:number){
    const design=this.currentStage().design;
    const exploring=design?.objective==='race'&&this.activeExpedition()?.plan.floors.some(f=>this.floorContains(f,this.player.position.x,this.player.position.z));
    if(!exploring)this.challengeElapsed+=dt;
    if(design?.objective==='race'&&this.challengeElapsed>=(design.timeLimit??90)){this.failChallenge('The clock ran out. Retry the dash!');return;}
    if(this.challengeMode==='trial'&&this.challengeElapsed>=100){this.failChallenge('Time ran out. Try a faster route!');return;}
    if(this.challengeMode==='treasure'){
      for(const g of this.treasureItems){
        if(!g.visible)continue;g.rotation.y+=dt*1.8;
        if(g.position.distanceTo(this.player.position.clone().add(new T.Vector3(0,.55,0)))<1.1){
          g.visible=false;this.treasures++;payReward(this.profile,'emerald',this.stage,this.treasureItems.indexOf(g));this.toast('Emerald recovered: '+this.treasures+'/3');
        }
      }
    }
    if(this.challengeMode==='survival'&&this.currentStage().enemies?.length&&this.currentStage().enemies!.every(e=>!e.alive)){
      this.profile.bestSurvival=Math.max(this.profile.bestSurvival,this.survivalWave);saveProfile(this.profile);
      this.survivalWave++;this.health=Math.min(this.maxHealth(),this.health+1);this.spawnSurvivalWave();
      this.toast('Wave '+this.survivalWave+' incoming!');
    }
  }

  public pause(): void {
    if(this.finale){this.endFinale();return;}
    if(this.adventurePanel){this.toggleAdventure();return;}
    if(this.storyScene)return;
    if (this.won || this.menuMode === 'menu' || this.menuMode === 'intro'||this.menuMode==='fail') return;
    if(this.shopVisible||this.wardrobeVisible||this.loadingStage)return;
    if(this.journalVisible){this.toggleJournal();return;}
    this.paused = !this.paused;
    if(this.paused)this.rememberWorldPosition(true);
    this.menuMode = this.paused ? 'pause' : 'play';
    this.overlayVisible = this.paused;
    this.modalIcon = '🌱';
    this.modalTitle = 'Taking a break?';
    this.modalText = 'Your little clay world is waiting.';
    this.resumeLabel = 'Keep exploring';
    this.newGameLabel = 'Main menu';
    this.clearInput();
    this.emitHud(true);
  }

  public showIntro(): void {
    this.paused = true;
    this.won = false;
    this.menuMode = 'intro';
    const chapter = Math.ceil(this.stage / LEVELS_PER_CHAPTER);
    this.modalIcon = '📖';
    this.modalTitle = `Chapter ${chapter} · ${STORY_TITLES[chapter - 1]}`;
    this.modalText = `${this.currentStage().name} — ${this.storyFor(this.stage)}${this.currentStage().design?' · '+this.currentStage().design!.label+': '+this.currentStage().design!.hint:''}`;
    this.resumeLabel = `Begin level ${this.stage}`;
    this.newGameLabel = 'Main menu';
    this.overlayVisible = true;
    this.emitHud(true);
  }

  public mainMenu(): void {
    this.rememberWorldPosition(true);
    this.adventurePanel=this.journalVisible=false;
    this.finale=undefined;this.finisher=0;this.body.rotation.x=0;this.body.position.y=0;
    this.storyScene=undefined;this.storyGuide=undefined;
    this.paused = true;
    this.won = false;
    this.menuMode = 'menu';
    this.modalIcon = '🌱';
    this.modalTitle = 'Claytopia Adventure';
    this.modalText = `Explore twelve connected kingdoms or restore the Shattered Heart across 100 campaign levels. ${this.completed.size} levels completed.`;
    this.resumeLabel = this.completed.size ? 'Continue campaign' : 'Start campaign';
    this.newGameLabel = 'Free play';
    this.overlayVisible = true;
    this.clearInput();
    this.emitHud(true);
  }

  private win(): void {
    if(this.won||this.paused||this.loadingStage)return;
    if(this.challengeMode==='survival'||this.challengeMode==='overworld')return;
    if(this.challengeMode==='treasure'&&this.treasures<3){if(!this.toastVisible)this.toast('Find all three emeralds before exiting!');return;}
    if(this.challengeMode==='endless'){
      this.runCount++;this.profile.bestEndless=Math.max(this.profile.bestEndless,this.runCount);
      saveProfile(this.profile);this.visitStage(this.stage===TOTAL_LEVELS?5:this.stage+1,()=>{this.menuMode='play';this.emitHud(true);});return;
    }
    if(this.challengeMode==='bossRush'){
      this.runCount=this.rushIndex+1;this.profile.bestBossRush=Math.max(this.profile.bestBossRush,this.runCount);saveProfile(this.profile);
      if(this.rushIndex<this.rushStages.length-1){this.rushIndex++;this.visitStage(this.rushStages[this.rushIndex],()=>{this.menuMode='play';this.emitHud(true);});return;}
    }
    if(this.challengeMode==='trial'||this.challengeMode==='treasure'||this.challengeMode==='bossRush'){
      if(this.challengeMode==='trial'){
        const prev=this.profile.bestTimes[this.stage];
        if(!prev||this.challengeElapsed<prev)this.profile.bestTimes[this.stage]=this.challengeElapsed;
      }
      if(!payReward(this.profile,this.challengeMode,this.stage,0))saveProfile(this.profile);
      this.won=true;this.paused=true;this.menuMode='win';this.overlayVisible=true;
      this.outcome('victory');
      this.modalIcon='🏆';this.modalTitle='Challenge complete!';
      this.modalText=this.challengeMode==='bossRush'?'All ten guardians defeated!':this.challengeMode==='trial'?'Finished in '+this.challengeElapsed.toFixed(1)+' seconds.':'All three emeralds recovered!';
      this.resumeLabel='Replay challenge';this.newGameLabel='Main menu';this.emitHud(true);return;
    }
    this.won = true;
    this.paused = true;
    this.menuMode = 'win';
    this.newGameLabel = 'Main menu';
    if(!this.completed.has(this.stage)){
      this.completed.add(this.stage);
      this.profile.completedStages=[...this.completed];
      this.profile.coins+=15;this.profile.xp+=30;
      saveProfile(this.profile);
      writeSave('claytopia.completed',this.profile.completedStages);
    }
    this.modalIcon = '🏆';
    this.modalTitle = `${this.currentStage().name} complete!`;
    this.modalText =
      this.stage === TOTAL_LEVELS
        ? this.completed.size === TOTAL_LEVELS
          ? 'All 100 clay levels completed!'
          : 'The Shadow Emperor is defeated! Replay any unfinished worlds.'
        : `Adventure continues in ${this.stageInfo[this.stage + 1]?.name}.`;
    this.resumeLabel = this.stage < TOTAL_LEVELS ? 'Next level' : 'Play again';
    this.overlayVisible = true;
    this.sound('reward');
    if(this.storyMode&&this.stage===TOTAL_LEVELS)this.showStory(endingScene(),undefined,true);
    this.outcome('victory');
    this.emitHud(true);
  }

  public handleResumeAction(): void {
    if(this.loadingStage||this.graphicsLost)return;
    if (this.menuMode === 'menu') {
      this.storyMode = true;this.challengeMode='story';
      this.visitStage(this.firstUncleared(),()=>this.showIntro());
    } else if (this.menuMode === 'intro') {
      this.paused = false;
      this.menuMode = 'play';
      this.overlayVisible = false;
      if(this.storyMode)this.showStory(chapterScene(this.stage,this.currentStage().name),undefined,true);
      this.emitHud(true);
    } else if(this.menuMode==='fail'){
      if(this.challengeMode==='story'||this.challengeMode==='free'){this.reset();this.menuMode='play';this.emitHud(true);}else this.startChallenge(this.challengeMode);
    } else if (this.won) {
      if(!['story','free'].includes(this.challengeMode)){this.startChallenge(this.challengeMode);return;}
      notifyLevelFinished();
      if (this.stage < TOTAL_LEVELS) {
        this.visitStage(this.stage+1,()=>{
          if(this.storyMode)this.showIntro();
          else{this.menuMode='play';this.emitHud(true);}
        });
      } else {
        this.restartCurrentLevel();
      }
    } else {
      this.pause();
    }
  }

  public handleSecondaryModalAction(): void {
    if(this.loadingStage||this.graphicsLost)return;
    if (this.menuMode === 'menu') {
      this.storyMode = false;this.challengeMode='free';
      if(this.stage>TOTAL_LEVELS){this.visitStage(this.firstUncleared(),()=>{this.menuMode='play';this.emitHud(true);});return;}
      this.reset();
      this.menuMode = 'play';
      this.emitHud(true);
    } else {
      this.mainMenu();
    }
  }

  public showWardrobe(): void {
    this.clearInput();
    this.resumeAfterWardrobe = !this.paused;
    this.paused = true;
    this.wardrobeVisible = true;
    this.applyWardrobe();
  }

  public hideWardrobe(): void {
    this.wardrobeVisible = false;
    if (this.resumeAfterWardrobe) this.paused = false;
    this.emitHud(true);
  }

  public updateWardrobe<K extends keyof WardrobeState>(
    key: K,
    value: WardrobeState[K],
  ): void {
    if (
      (key === 'coat' || key === 'hat' || key === 'weapon') &&
      (typeof value!=='string'||!this.allowedOption(key,value))
    ) {
      this.applyWardrobe();
      return;
    }
    if(key==='hero'){
      const item=HEROES.find(h=>h.id===value);
      if(!item)return;
      if(!this.profile.heroes.includes(item.id)){
        if(this.profile.coins<item.cost){this.toast('Not enough explorer coins');return;}
        this.profile.coins-=item.cost;this.profile.heroes.push(item.id);
      }
      saveProfile(this.profile);
    }
    if(key==='pet'){
      const item=PETS.find(p=>p.id===value);if(!item)return;
      if(!this.profile.pets.includes(item.id)){
        if(this.profile.coins<item.cost){this.toast('Not enough explorer coins');return;}
        this.profile.coins-=item.cost;this.profile.pets.push(item.id);
      }
      saveProfile(this.profile);
    }
    if(key==='difficulty'||key==='haptics'){
      if(key==='difficulty'&&(typeof value!=='string'||!Object.hasOwn(DIFFICULTIES,value)))return;
      if(key==='haptics'&&typeof value!=='boolean')return;
      this.wardrobe[key]=value;
      if(key==='haptics'&&value)pulse('guard');
      writeSave('claytopia.wardrobe',this.wardrobe);this.emitHud(true);
      return;
    }
    if(key==='muted'&&typeof value==='boolean'){
      if(value!==this.muted)this.toggleSound();
      return;
    }
    if((key==='music'||key==='ambience'||key==='speech')&&typeof value==='number'&&Number.isFinite(value)){
      this.wardrobe[key as 'music'|'ambience'|'speech']=T.MathUtils.clamp(Math.round(value),0,100);
      writeSave('claytopia.wardrobe',this.wardrobe);this.emitHud(true);return;
    }
    if(key==='volume'&&typeof value==='number'){
      if(!Number.isFinite(value))return;
      this.wardrobe.volume=T.MathUtils.clamp(Math.round(value),0,100);
      this.muted=this.wardrobe.muted=this.wardrobe.volume===0;
      this.audio.setMix(this.muted,this.wardrobe.volume/100);
      if(!this.muted)this.audio.unlock();
      writeSave('claytopia.wardrobe',this.wardrobe);
      this.emitHud(true);return;
    }
    this.wardrobe[key] = value;
    this.applyWardrobe();
  }

  public claimDaily():void{
    refreshDay(this.profile);if(this.profile.dailyRewardDate===today())return;
    this.profile.dailyRewardDate=today();this.profile.coins+=20;saveProfile(this.profile);this.toast('Daily reward: 20 explorer coins!');
  }
  public claimMission():void{
    refreshDay(this.profile);
    if(this.profile.missionClaimDate===today()||this.profile.dailyCoins<15||this.profile.dailyKills<5)return;
    this.profile.missionClaimDate=today();this.profile.coins+=40;this.profile.xp+=30;saveProfile(this.profile);this.toast('Daily mission reward: 40 explorer coins!');
  }

  public openShop(): void {
    this.shopResume = !this.paused;
    this.paused = true;
    this.clearInput();
    this.shopVisible = true;
    requestStoreRefresh();
    if (!window.ClayStore) {
      this.storeState = {
        ...this.storeState,
        status: 'The store is available in the Android app only.',
      };
    }
    this.callbacks.onStoreChange({ ...this.storeState });
    this.emitHud(true);
  }

  public closeShop(): void {
    this.shopVisible = false;
    if (this.shopResume) {
      this.paused = false;
      this.menuMode = 'play';
      this.overlayVisible = false;
    }
    this.shopResume = false;
    this.emitHud(true);
  }

  public toggleView(): void {
    this.wideView = !this.wideView;
    this.emitHud(true);
  }

  public toggleSound(): void {
    this.muted=this.wardrobe.muted=!this.muted;
    if(!this.muted&&!this.wardrobe.volume)this.wardrobe.volume=75;
    this.audio.setMix(this.muted,this.wardrobe.volume/100);
    if(!this.muted){this.audio.unlock();this.sound('coin');}
    writeSave('claytopia.wardrobe',this.wardrobe);
    this.emitHud(true);
  }

  public setTouchKey(key: string, pressed: boolean, trigger = false): void {
    if(pressed&&!this.playing())return;
    if(key==='control'&&pressed&&!this.keys.control)this.guardAt=this.time;
    this.keys[key] = pressed;
    if (pressed && trigger) {
      if (key === ' ') this.jumpQueued = true;
      if (key === 'f') this.attackQueued = true;
      if (key === 'q') this.dodgeQueued = true;
      if(key==='g')this.heavyQueued=true;
      if(key==='e')this.specialQueued=true;
      if(key==='r')this.interact();if(key==='x')this.toggleDive();
      if(key==='c')this.toggleSneak();
      if(key==='m')this.toggleMount();if(key==='i')this.toggleAdventure();
    }
  }

  public setJoystickVector(x: number, z: number): void {
    if(!this.playing()){this.mobileX=this.mobileZ=0;return;}
    this.mobileX = x;
    this.mobileZ = z;
  }

  public dispose(): void {
    this.rememberWorldPosition(true);
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.toastTimer);
    for (const fn of this.cleanupFns) fn();
    this.cleanupFns.length = 0;
    this.debris.dispose();this.impulses.clear();this.nav.clear();
    this.bossReveal?.dispose();const skeletons=new Set<T.Skeleton>();this.scene.traverse(o=>{if(o instanceof T.SkinnedMesh)skeletons.add(o.skeleton);});skeletons.forEach(s=>s.dispose());for(const hero of this.heroRigs.values()){
      hero.root.traverse(o=>{if(o instanceof T.SkinnedMesh&&!skeletons.has(o.skeleton)){skeletons.add(o.skeleton);o.skeleton.dispose();}});
      hero.dispose();
    }
    this.heroRigs.clear();this.studio?.dispose();this.cinema?.dispose();this.heroSculpts.forEach(g=>g.dispose());
    this.worldArt.environment.dispose();this.worldArt.geometries.forEach(g=>g.dispose());this.worldArt.materials.forEach(m=>m.dispose());this.worldArt.shadowMaterial.map?.dispose();this.worldArt.shadowMaterial.dispose();
    this.climate?.dispose();this.sea.geometry.dispose();this.sea.material.dispose();
    this.atmosphere.geometry.dispose();this.atmosphere.material.map?.dispose();this.atmosphere.material.dispose();

    this.pigment.dispose();this.bump.dispose();
    this.audio.dispose();this.chips.dispose();
    this.swipe.geometry.dispose();this.swipe.material.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
