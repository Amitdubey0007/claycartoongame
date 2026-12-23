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

export type WeaponId = 'sword' | 'hammer' | 'wand' | 'crystal' | 'sunstaff';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type StoreProductId = 'premium_weapons' | 'premium_outfits' | 'remove_ads';

export type MenuMode = 'menu' | 'intro' | 'play' | 'pause' | 'win';

export interface WardrobeState {
  coat: CoatId;
  hat: HatId;
  accessory: AccessoryId;
  weapon: WeaponId;
  graphics: GraphicsQuality;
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
  stage: number;
  stageName: string;
  score: number;
  totalCoins: number;
  health: number;
  canFight: boolean;
  hasBoss: boolean;
  bossAwake: boolean;
  bossDefeated: boolean;
  bossName: string;
  bossPhase: string;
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

export interface WorldSpec {
  name: string;
  sky: number;
  water: number;
  top: number;
  base: number;
  accent: number;
  theme: 'forest' | 'lava' | 'candy' | 'crystal' | 'sky' | 'castle';
  goal: string;
  lore?: string;
  hazard?: 'sweep' | 'roll' | 'spitter';
  boss?: [string, number];
  path: Array<[number, number, number, number]>;
  ferries?: Array<[number, number, number, number]>;
}
