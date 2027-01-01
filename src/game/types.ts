import type {VillageSave,Legendary} from './village.ts';
import type {VillageHud} from './villageWorld.ts';
import type {GuideSave, Difficulty, nextLesson} from './fieldGuide.ts';
import type {TrailHud} from './trail.ts';
import type {AdventureSave} from './adventure.ts';
import type {AdventureHud} from './adventureWorld.ts';
import type {DiscoverySave} from './discovery.ts';
import type {DiscoveryHud} from './discoveryWorld.ts';
import type {StoryScene} from './story.ts';
export type CoatId =
  | 'teal'
  | 'berry'
  | 'blue'
  | 'leaf'
  | 'sunset'
  | 'royal'
  | 'ruby';

export type HatId =
  | 'gold'
  | 'rose'
  | 'mint'
  | 'plum'
  | 'cream'
  | 'midnight'
  | 'emerald';

export type AccessoryId = 'scarf' | 'goggles' | 'none';

export type WeaponId = 'sword' | 'hammer' | 'wand' | 'crystal' | 'sunstaff' | 'thornaxe' | 'moonlance' | Legendary;

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type LightingMode = 'cycle' | 'day' | 'dusk' | 'night';

export type StoreProductId = 'premium_weapons' | 'premium_outfits' | 'remove_ads';

export type MenuMode = 'menu' | 'intro' | 'play' | 'pause' | 'win' | 'fail';
export type HeroId = 'pip' | 'mage' | 'ninja' | 'robot' | 'dragon' | 'titan';
export type PetId = 'none' | 'fox' | 'dragon' | 'owl' | 'bot';
export type ChallengeMode = 'story' | 'free' | 'trial' | 'treasure' | 'endless' | 'bossRush' | 'survival' | 'overworld';
export interface ExplorerProfile {
  village:VillageSave;
  guide:GuideSave;
  coins: number;
  xp: number;
  heroes: HeroId[];
  pets: PetId[];
  dailyDate: string;
  dailyCoins: number;
  dailyKills: number;
  dailyRewardDate: string;
  missionClaimDate: string;
  rewardClaims?:string[];
  completedStages?:number[];
  bestTimes: Record<number, number>;
  bestEndless: number;
  bestBossRush: number;
  bestSurvival: number;
  secretMissions: number[];
  caveCaches: string[];
  storySeen?:string[];
  discovery?:DiscoverySave;
  adventure?:AdventureSave;
  openWorld: {checkpoint?:{x:number;z:number};region:WorldSpec['theme'];visited:WorldSpec['theme'][];quests:WorldSpec['theme'][];bosses:WorldSpec['theme'][];coins:string[]};
}

export interface WardrobeState {
  hero: HeroId;
  pet: PetId;
  coat: CoatId;
  hat: HatId;
  accessory: AccessoryId;
  weapon: WeaponId;
  graphics: GraphicsQuality;
  adaptive:boolean;
  difficulty:Difficulty;
  haptics:boolean;
  volume:number;
  music:number;ambience:number;speech:number;
  muted:boolean;
  lighting: LightingMode;
}

export interface StoreItemState {
  owned: boolean;
  available: boolean;
  price: string;
}

export interface StoreState {
  items: Partial<Record<StoreProductId, StoreItemState>>;
  testAds: boolean;
  rewardReady: boolean;
  buying: boolean;
  status: string;
  privacyRequired: boolean;
}

export interface HudSnapshot {
  village?:VillageHud;
  saveWarning?:string;
  trail?:TrailHud;
  lastSeal?:string;
  lesson?:ReturnType<typeof nextLesson>;
  stage: number;
  stageName: string;
  biomeName: string;
  climateLabel?:string;
  score: number;
  totalCoins: number;
  health: number;
  maxHealth: number;
  profile: ExplorerProfile;
  challengeMode: ChallengeMode;
  challengeText: string;
  levelStyle: string;
  missionProgress: string;
  storyScene?:StoryScene;
  discovery?:DiscoveryHud;
  adventure?:AdventureHud;
  adventurePanel?:boolean;
  journalVisible?:boolean;
  expedition?: {title:string;text:string;action:string;inside?:boolean;hint?:string;room?:{label:string;distance:number;angle:number;opened:boolean}};
  openWorld?: {x:number;z:number;region:WorldSpec['theme'];visited:WorldSpec['theme'][];quests:WorldSpec['theme'][];bosses:WorldSpec['theme'][]};
  canFight: boolean;
  hasBoss: boolean;
  bossAwake: boolean;
  bossDefeated: boolean;
  bossName: string;
  bossPhase: string;
  sneaking:boolean; detected:boolean; comboCount:number; comboReady:boolean;
  feedback?:{label:string;kind:'hit'|'guard'|'hurt'|'counter';serial:number};
  cooldowns?:{guard:number;skill:number;dodge:number;counter:number};
  renderTier?:GraphicsQuality;
  scaled?:boolean;
  miniBoss?:{name:string;hp:number;maxHP:number;phase:string};
  bossHP: number;
  bossMaxHP: number;
  goal: string;
  progressCount: number;
  totalStages: number;
  completedStages: number[];
  stageNames: string[];
  powerStatus: string;
  dodgeReadyText: string;
  wideView: boolean;
  muted: boolean;
  menuMode: MenuMode;
  paused: boolean;
  finale?:import('./direction').Finale;
  won: boolean;
  modalIcon: string;
  modalTitle: string;
  modalText: string;
  resumeLabel: string;
  newGameLabel: string;
  overlayVisible: boolean;
  wardrobeVisible: boolean;
  shopVisible: boolean;
  toastMessage: string;
  toastVisible: boolean;
  wardrobe: WardrobeState;
  weaponLabel: string;
  errorMessage: string;
}

export type LevelLayout = 'fork'|'climb'|'crumble'|'spring'|'maze'|'ferry'|'arena'|'dash'|'relic'|'boss';
export type LevelObjective = 'coins'|'switches'|'guards'|'relics'|'race'|'boss';
export interface FloorArt {
  depth?: number;
  shape?: 'ellipse'|'box';
  effect?: 'crumble'|'spring';
}
export interface LevelFeature {
  layout:LevelLayout;
  label:string;
  objective:LevelObjective;
  hint:string;
  floors:FloorArt[];
  markers?:Array<[number,number,number]>;
  walls?:Array<[number,number,number,number,number,number]>;
  guardSpots?:Array<[number,number,number]>;
  hazards?:Array<[number,number,number,'roll'|'sweep'|'spitter'|'crusher']>;
  ferryAxes?:Array<[number,number,number]>;
  timeLimit?:number;
}

export interface WorldSpec {
  name: string;
  sky: number;
  water: number;
  top: number;
  base: number;
  accent: number;
  theme: 'forest' | 'lava' | 'candy' | 'crystal' | 'sky' | 'castle' | 'ice' | 'desert' | 'ocean' | 'haunted' | 'prehistoric' | 'space';
  goal: string;
  design?:LevelFeature;
  lore?: string;
  hazard?: 'sweep' | 'roll' | 'spitter';
  boss?: [string, number];
  path: Array<[number, number, number, number]>;
  ferries?: Array<[number, number, number, number]>;
}
