import type * as T from 'three';
import type {CreatureRig} from './studioArt';
import type {Biome} from './worldArt';
import type {CombatRole,BossPhase} from './tactics';
import type {ExpeditionWorld} from './expeditionWorld';
import type {SceneryColliders} from './collision';
import type {LevelFeature,WorldSpec} from './types';

export interface PlatformFloor {
  x: number;
  z: number;
  r: number;
  rz: number;
  h: number;
  shape?: "ellipse"|"box";
  effect?: "crumble"|"spring";
  disabled?: boolean;
}

export interface SimplePlatform {
  x: number;
  z: number;
  r: number;
  h: number;
}

export interface CoinItem {
  id?:string;
  g: T.Group;
  y: number;
  collected: boolean;
}

export interface PowerupItem {
  g: T.Group;
  h: number;
  kind: 'heal' | 'speed' | 'shield' | 'power';
  taken: boolean;
}

export interface MovingPlatform {
  g: T.Group;
  x: number;
  z: number;
  h: number;
  r: number;
  phase: number;
  baseX?: number;
  baseZ?: number;
  motion?: [number,number,number];
}

export interface CritterEnemy {
  g: T.Group;
  b: T.Group;
  x: number;
  z: number;
  phase: number;
  alive: boolean;
  hp?: number;
  state?: 'patrol' | 'chase' | 'windup' | 'lunge' | 'recover';
  timer?: number;
  angle?: number;
  deathAnimation?:number;
}

export interface WorldEnemy {
  region?:Biome;
  g: T.Group;
  b: T.Group;
  x: number;
  z: number;
  h: number;
  hp: number;
  maxHP?: number;
  role?: CombatRole;
  eliteName?:string;
  eliteRound?:number;
  rig?:CreatureRig;
  warning?:T.Mesh;
  attackPhase?:'windup'|'recovery';
  heading?:number;
  t: number;
  cool: number;
  alive: boolean;
  deathAnimation?:number;
}

export interface FrostHazard {
  g: T.Group;
  z: number;
  h: number;
  phase: number;
}

export interface WorldHazard {
  g: T.Group;
  x: number;
  z: number;
  h: number;
  amp: number;
  phase: number;
  kind: 'sweep' | 'roll' | 'spitter' | 'crusher';
  warning?: T.Mesh;
  cool: number;
}

export interface ExitArch {
  g: T.Group;
  ring: T.Mesh;
  x: number;
  z: number;
  h: number;
}

export interface BossFight {
  g: T.Group;
  b: T.Group;
  arms: T.Object3D[];
  stars: T.Group[];
  ring: T.Mesh;
  max: number;
  name: string;
  base: number;
  kind: 'spore' | 'ice';
  x: number;
  z: number;
  arena?: PlatformFloor;
  eyes?:T.Object3D[];
  brows?:T.Object3D[];
  restScale?:T.Vector3;
  initialRig?:CreatureRig;
  visualForm?:BossPhase;
  visualTheme?:Biome;
}

export interface StageEntry {
  name: string;
  world: T.Group | null;
  coins: CoinItem[];
  expedition?: ExpeditionWorld;
  solids?: SceneryColliders;
  spawn: [number, number, number];
  sky: number;
  water: number;
  goal?: string;
  lore?: string;
  floors?: PlatformFloor[];
  moving?: MovingPlatform[];
  hazards?: WorldHazard[];
  enemies?: WorldEnemy[];
  exit?: ExitArch;
  fight?: BossFight | null;
  powerups?: PowerupItem[];
  theme?: WorldSpec['theme'];
  boss?: [string, number];
  hazard?: 'sweep' | 'roll' | 'spitter';
  path?: Array<[number, number, number, number]>;
  ferries?: Array<[number, number, number, number]>;
  top?: number;
  base?: number;
  accent?: number;
  design?: LevelFeature;
  tiles?: {floor:PlatformFloor;g:T.Group;elapsed:number;rest:number;cool:number}[];
  markers?: {g:T.Group;mesh:T.Mesh;done:boolean;x:number;z:number;h:number}[];
}

export interface Particle {
  m: T.Mesh;
  v: T.Vector3;
  life: number;
}

export interface Projectile {
  m: T.Mesh;
  vx: number;
  vz: number;
  life: number;
  kind: 'spore' | 'ice';
}
