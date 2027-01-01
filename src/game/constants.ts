import {designLevel} from './levelDesign.ts';
import type {
  CoatId,
  HatId,
  StoreProductId,
  WardrobeState,
  WeaponId,
  WorldSpec,
} from './types';

export const DEFAULT_WARDROBE: WardrobeState = {
  hero: 'pip',
  pet: 'none',
  coat: 'teal',
  hat: 'gold',
  weapon: 'sword',
  graphics: 'medium',
  difficulty:'standard',haptics:false,adaptive:true,volume:75,music:65,ambience:70,speech:90,muted:false,
  lighting: 'cycle',
  accessory: 'scarf',
};

export const COAT_COLORS: Record<CoatId, number> = {
  teal: 0x53a9a0,
  berry: 0xc76a8f,
  blue: 0x668fcd,
  leaf: 0x77ad62,
  sunset: 0xd89058,
  royal: 0x9c6dbb,
  ruby: 0xb44962,
};

export const HAT_COLORS: Record<HatId, number> = {
  gold: 0xe9aa4e,
  rose: 0xce7c89,
  mint: 0x86c1a5,
  plum: 0x8d82b9,
  cream: 0xe8d6b1,
  midnight: 0x385683,
  emerald: 0x338a62,
};

export const WEAPON_INFO: Record<
  WeaponId,
  { name: string; range: number; cool: number; damage: number }
> = {
  sword: { name: 'Sprout Blade', range: 2.15, cool: 0.38, damage: 1 },
  hammer: { name: 'Clay Hammer', range: 2.45, cool: 0.66, damage: 2 },
  wand: { name: 'Star Wand', range: 3.8, cool: 0.78, damage: 1 },
  crystal: { name: 'Crystal Saber', range: 2.7, cool: 0.4, damage: 2 },
  sunstaff: { name: 'Sun Staff', range: 4.15, cool: 0.7, damage: 2 },
  thornaxe:{name:'Bramble Axe',range:2.65,cool:.57,damage:2},
  dawnblade:{name:'Dawnblade',range:2.8,cool:.34,damage:3},
  tidebell:{name:'Tidebell Maul',range:2.6,cool:.72,damage:4},
  moonlance:{name:'Moonstone Lance',range:3.45,cool:.48,damage:2},
};

export const COAT_OPTIONS: Array<{
  value: CoatId;
  label: string;
  pack?: StoreProductId;
}> = [
  { value: 'teal', label: 'Teal explorer' },
  { value: 'berry', label: 'Berry rose' },
  { value: 'blue', label: 'Ocean blue' },
  { value: 'leaf', label: 'Forest green' },
  { value: 'sunset', label: 'Sunset orange' },
  { value: 'royal', label: 'Royal lilac · premium', pack: 'premium_outfits' },
  { value: 'ruby', label: 'Ruby adventurer · premium', pack: 'premium_outfits' },
];

export const HAT_OPTIONS: Array<{
  value: HatId;
  label: string;
  pack?: StoreProductId;
}> = [
  { value: 'gold', label: 'Golden clay' },
  { value: 'rose', label: 'Rose' },
  { value: 'mint', label: 'Mint' },
  { value: 'plum', label: 'Plum' },
  { value: 'cream', label: 'Cream' },
  { value: 'midnight', label: 'Midnight blue · premium', pack: 'premium_outfits' },
  { value: 'emerald', label: 'Emerald · premium', pack: 'premium_outfits' },
];

export const WEAPON_OPTIONS: Array<{
  value: WeaponId;
  label: string;
  pack?: StoreProductId;
}> = [
  { value: 'sword', label: 'Sprout Blade · quick' },
  { value: 'hammer', label: 'Clay Hammer · heavy' },
  { value: 'wand', label: 'Star Wand · reach' },
  { value: 'crystal', label: 'Crystal Saber · premium', pack: 'premium_weapons' },
  { value: 'sunstaff', label: 'Sun Staff · premium', pack: 'premium_weapons' },
  {value:'thornaxe',label:'Bramble Axe · forge'},
  {value:'dawnblade',label:'Dawnblade · legendary'},
  {value:'tidebell',label:'Tidebell Maul · legendary'},
  {value:'moonlance',label:'Moonstone Lance · forge'},
];

export const STORY_TITLES = [
  'The Lost Golden Sprouts',
  'The Mountain of Echoes',
  'The Frozen Heart',
  'Secrets of the Lost Desert',
  'The Coral Crown',
  'The Haunted Lanterns',
  'The Candy Rebellion',
  'The Amber Guardians',
  'Beyond the Clouds',
  'The Starfall Emperor',
];

export const STORY_FIRST = [
  'An ancient heart has shattered, scattering golden sprouts across Claytopia. As the little explorer Pip, begin the journey and gather the first seeds.',
  'The reef guardian has lost control of its magic. Recover the seeds and rescue the island.',
  'The rising canyon hides scraps of the broken map. Follow the terracotta stepping stones.',
  'An icy guardian stands watch over a frozen fragment. Bring warmth back to the peaks.',
  'The forest spirits need your help. Cross the woodland and find the hidden trail.',
  'Enter the forge, where a fire guardian guards a piece of the heart.',
  'The candy islands are crumbling. Recover the sweet golden seeds.',
  'The Warden protects a crystal that can repair the heart.',
  'The sky bridges have broken. Leap across floating cloud islands.',
  'The Clay Colossus guards the way into the lost kingdom. The story has only begun.',
];

export const POWER_LABELS: Record<string, string> = {
  heal: 'Heart restored',
  speed: 'Speed boost!',
  shield: 'Shield active!',
  power: 'Power strike!',
};

export const TOTAL_LEVELS = 100;
export const LEVELS_PER_CHAPTER = 10;

export function createWorldSpecs(): WorldSpec[] {
  const worldSpecs: WorldSpec[] = [
    {
      name: 'Whisperwood Grove',
      sky: 0xbadcca,
      water: 0x568d83,
      top: 0x77b775,
      base: 0x735b50,
      accent: 0xe4b84e,
      theme: 'forest',
      goal: 'Navigate the woodland stepping stones and defeat roaming critters.',
      path: [
        [0, 11, 4, 0],
        [-2.5, 6, 2.65, 0.35],
        [1.8, 1.8, 2.7, 0.85],
        [-2, -2.5, 2.6, 0.5],
        [2, -6.8, 2.8, 1],
        [0, -11.4, 4.2, 1.1],
      ],
    },
    {
      name: 'Ember Forge',
      sky: 0xe2a98f,
      water: 0xde7447,
      top: 0xe4a153,
      base: 0x815348,
      accent: 0xf5dd75,
      theme: 'lava',
      goal: 'Cross the moving stone rafts, then defeat the Ember Golem.',
      boss: ['Ember Golem', 5],
      path: [
        [0, 11.5, 3.8, 0],
        [-1.4, 4.2, 2.5, 0.25],
        [1.6, -3.5, 2.5, 0.45],
        [0, -11.2, 4.5, 0.7],
      ],
      ferries: [
        [0, 7.9, 0.18, 1.8],
        [0, 0.45, 0.4, 1.8],
        [0, -7.2, 0.55, 1.75],
      ],
    },
    {
      name: 'Sugarplum Valley',
      sky: 0xf4d8e6,
      water: 0x9ccfd9,
      top: 0xe6a4b9,
      base: 0xa97795,
      accent: 0x9dcbba,
      theme: 'candy',
      goal: 'Leap between candy islands and dodge spinning peppermint rollers.',
      path: [
        [0, 11.3, 3.9, 0],
        [3, 6, 2.4, 0.55],
        [-0.7, 2.2, 2.2, 1.05],
        [-3, -2, 2.3, 0.65],
        [1, -6.1, 2.6, 1.1],
        [0, -11.2, 4.1, 1.35],
      ],
    },
    {
      name: 'Crystal Hollow',
      sky: 0xc5c5e2,
      water: 0x747bad,
      top: 0x9298c7,
      base: 0x655b85,
      accent: 0x97dddc,
      theme: 'crystal',
      goal: 'Collect glowing sprout coins and defeat the Crystal Warden.',
      boss: ['Crystal Warden', 6],
      path: [
        [0, 11, 4, 0],
        [-2, 5.8, 2.75, 0.45],
        [2, 1.2, 2.75, 1],
        [-1.9, -3.4, 2.75, 1.35],
        [0, -10.2, 4.65, 1.65],
      ],
    },
    {
      name: 'Cloudtop Crossing',
      sky: 0xc9e6f5,
      water: 0xa0c4df,
      top: 0xe7e9da,
      base: 0x92b8ce,
      accent: 0xf2c465,
      theme: 'sky',
      goal: 'Time your jumps across floating cloud islands and drifting platforms.',
      path: [
        [0, 12, 3.7, 0],
        [-2.2, 5.3, 2.55, 0.65],
        [2.3, -1.4, 2.5, 1.2],
        [0, -10, 4.2, 1.65],
      ],
      ferries: [
        [-0.8, 8.4, 0.42, 1.45],
        [0, 2, 0.92, 1.55],
        [1, -5.4, 1.5, 1.65],
      ],
    },
    {
      name: 'The Clay Citadel',
      sky: 0xe9c9a7,
      water: 0x9b858f,
      top: 0xc2a18c,
      base: 0x745a65,
      accent: 0xf3c45e,
      theme: 'castle',
      goal: 'Survive the castle guards and defeat the Clay Colossus.',
      boss: ['Clay Colossus', 7],
      path: [
        [0, 12, 4.1, 0],
        [0, 6.6, 2.7, 0.4],
        [-2.5, 1.6, 2.7, 0.85],
        [2.2, -3.5, 2.7, 1.25],
        [0, -10.5, 4.8, 1.6],
      ],
    },
  ];

  const expansion: Array<
    [
      string,
      WorldSpec['theme'],
      number,
      number,
      number,
      number,
      number,
      string,
      'sweep' | 'roll' | 'spitter',
      [string, number]?,
    ]
  > = [
    ['Fernfall Ruins', 'forest', 0x88b99a, 0x6a8f72, 0x7db66b, 0x856c52, 0xf6d28b, 'The first missing map fragment lies in the ruins of an ancient garden.', 'sweep'],
    ['Thunder Mesa', 'desert', 0xe8c6ae, 0xb69181, 0xd99e64, 0x8c5e55, 0xffd27a, 'A thunderstorm has awakened the sandstone guardian.', 'roll', ['Storm Sentinel', 5]],
    ['Coral Kingdom', 'ocean', 0xadced9, 0x77a7c2, 0x75babe, 0x6f82a1, 0xf4aeae, 'A tide carries the next fragment into a coral labyrinth.', 'spitter'],
    ['Honeycomb Heights', 'candy', 0xf9dda4, 0xd3aa69, 0xe3bf67, 0xa77742, 0xfff2aa, 'The honeybees need help returning their scattered golden seeds.', 'sweep'],
    ['Midnight Marsh', 'haunted', 0x8a9bba, 0x647a91, 0x7b9992, 0x655f77, 0xb9e9b3, 'The marsh lights reveal the path to the guardian of twilight.', 'spitter', ['Mire Monarch', 6]],
    ['Clockwork Gardens', 'castle', 0xd1cbaf, 0xa5b4a0, 0xc6ad77, 0x8d7c6c, 0x76c9b2, 'The old garden machines are ticking again. Cross the moving bridges.', 'sweep'],
    ['Aurora Tundra', 'ice', 0xbdd9e5, 0x7ba7c5, 0xd6e8e9, 0x7fa2ba, 0x9ce3d7, 'An aurora reveals a trail of frozen sprouts across the drifting floes.', 'roll'],
    ['Obsidian Chasm', 'lava', 0xb79bab, 0xbe694a, 0xa98683, 0x574a64, 0xf6b34d, 'The chasm keeper protects the fire seed. Challenge it carefully.', 'spitter', ['Obsidian Titan', 7]],
    ['Moonstone Lagoon', 'crystal', 0xb5b9df, 0x7e8dc6, 0xa7a5d5, 0x736b9a, 0xd9e6ff, 'Moonstones light a safe crossing through the mist.', 'roll'],
    ['Rainbow Terrace', 'candy', 0xe6c9e8, 0x9bc9cd, 0xd1a6d7, 0x9297bc, 0xffc9ae, 'The bridge of colors is broken. Recover its golden heart.', 'sweep'],
    ['Tempest Archipelago', 'sky', 0xadc7dc, 0x7490b4, 0xd5dcd4, 0x7e91b1, 0xfee0a0, 'The wind guardian waits beyond a string of cloud platforms.', 'spitter', ['Tempest Guardian', 7]],
    ['Sunken Garden', 'ocean', 0xa8c9b5, 0x62988e, 0x8cb898, 0x6f8177, 0xeecb8a, 'The lost gardener left a final message beneath the ancient trees.', 'sweep'],
    ['Starlight Caverns', 'crystal', 0x9391c7, 0x736d9c, 0xa3a0cb, 0x554f85, 0xc4f0ff, 'Gather the star fragments to unlock the road to the palace.', 'spitter'],
    ['Royal Causeway', 'castle', 0xe7ccb0, 0xaa938f, 0xcdb18d, 0x816b75, 0xe9b85c, 'The royal guards defend the palace entrance. The last battle draws near.', 'sweep'],
    ['Heart of Claytopia', 'castle', 0xeacfb4, 0x987f99, 0xe0b68d, 0x735d79, 0xffdb7e, 'The Shattered Heart can only be restored by defeating the Crown Guardian. Save Claytopia!', 'spitter', ['Crown Guardian', 9]],
  ];

  for (let i = 0; i < expansion.length; i++) {
    const [name, theme, sky, water, top, base, accent, lore, hazard, boss] =
      expansion[i];
    const drifting = theme === 'sky' || i === 5 || i === 13;
    const count = drifting ? 5 : 6 + (i % 3 === 2 ? 1 : 0);
    const path: Array<[number, number, number, number]> = [];
    const ferries: Array<[number, number, number, number]> = [];
    let step = drifting ? 6.5 : 4.35;
    const start = 11.6;
    const end = start - (count - 1) * step;
    if (end < -15) step = (start + 14) / (count - 1);
    for (let j = 0; j < count; j++) {
      const x =
        j === 0 || j === count - 1
          ? 0
          : Math.sin(j * 1.8 + i * 0.71) * (drifting ? 2.2 : 2.8);
      const z = start - j * step;
      const r =
        j === 0 ? 3.75 : j === count - 1 ? (boss ? 4.8 : 3.9) : 2.25 + (j % 2) * 0.23;
      const h =
        j === 0 ? 0 : Math.min(2.4, j * (0.2 + (i % 4) * 0.045) + (j % 2) * 0.18);
      path.push([x, z, r, h]);
      if (drifting && j > 0) {
        const q = path[j - 1];
        ferries.push([(q[0] + x) / 2, (q[1] + z) / 2, (q[3] + h) / 2, 1.45]);
      }
    }
    worldSpecs.push({
      name,
      theme,
      sky,
      water,
      top,
      base,
      accent,
      goal: boss
        ? `Gather the coins, defeat ${boss[0]}, then reach the exit.`
        : 'Gather all coins and reach the exit gate.',
      lore,
      hazard,
      boss,
      path,
      ferries,
    });
  }

  // The original four handcrafted levels and the 21 original expansion entries retain their IDs.
  // New routes are deterministic; each chapter has its own palette, props, hazards and guardian.
  const chapters: Array<{
    theme: WorldSpec['theme']; place: string; palette: [number,number,number,number,number];
    guardian: string; lore: string; hazard: 'sweep' | 'roll' | 'spitter';
  }> = [
    {theme:'ice',place:'Frostbound Kingdom',palette:[0xb9cddc,0x7fadc3,0xc9dce3,0x738fa8,0xc1f2ef],guardian:'Aurora Titan',lore:'Relight the frozen crystal beacons.',hazard:'roll'},
    {theme:'desert',place:'Lost Sun Desert',palette:[0xe4caa5,0xbc9577,0xd6b17a,0x976a4b,0xe5bb59],guardian:'Sandstone Sphinx',lore:'Follow the ancient sun tablets through the ruins.',hazard:'sweep'},
    {theme:'ocean',place:'Coral Kingdom',palette:[0x93c4cb,0x508a9e,0x76b1aa,0x517c86,0xe8a583],guardian:'Pearl Kraken',lore:'Restore the pearls of the miniature ocean.',hazard:'spitter'},
    {theme:'haunted',place:'Haunted Hollow',palette:[0x85869e,0x4e546f,0x828d74,0x515268,0xe3ad70],guardian:'Moon Wraith',lore:'Guide the lantern spirits home.',hazard:'spitter'},
    {theme:'candy',place:'Sugar Kingdom',palette:[0xf1cfdd,0xc39fbe,0xd59aa9,0xad738f,0x99d3c1],guardian:'Sugar Colossus',lore:'Free the sugar villages from the melting spell.',hazard:'roll'},
    {theme:'prehistoric',place:'Amber Jungle',palette:[0xb8c5a2,0x7c9c86,0x849f59,0x776346,0xe6b35e],guardian:'Amber Rex',lore:'Recover the dinosaur sanctuary crystal.',hazard:'sweep'},
    {theme:'sky',place:'Cloud Citadel',palette:[0xc4d9e8,0x8daec9,0xd7ded6,0x90a4bd,0xf1c573],guardian:'Storm Griffin',lore:'Cross the windswept cloud citadels.',hazard:'sweep'},
    {theme:'space',place:'Starfall Planet',palette:[0x777da7,0x535d91,0x9c90ba,0x655a8c,0x91dcd0],guardian:'Shadow Emperor',lore:'Unite the lost crystals and restore the heart.',hazard:'spitter'},
  ];
  const routeNames=['Whispering Gate','Winding Causeway','Hidden Grove','Twin Peaks','Guardian Court','Drifting Stones','Echo Ridge','Secret Passage','Royal Approach','Crystal Sanctuary'];
  for(let level=26;level<=TOTAL_LEVELS;level++){
    const chapter=chapters[Math.floor((level-1)/10)-2];
    const slot=(level-1)%10;
    const boss=level%5===0;
    const drifting=chapter.theme==='sky'||slot===3||slot===6;
    const count=drifting?5:6+(slot%3===2?1:0);
    const path:WorldSpec['path']=[];
    const ferries:NonNullable<WorldSpec['ferries']>=[];
    const step=drifting?6.25:4.05;
    for(let i=0;i<count;i++){
      const x=i===0||i===count-1?0:Math.sin(i*(1.3+slot*.065)+level*.83)*(drifting?1.75:2.45);
      const z=12-i*step;
      const r=i===0?3.9:i===count-1?(boss?5.0:4.1):2.45+(i%3)*.16;
      // Elevation steps deliberately under jump height and ferry offsets overlap accessible ranges.
      const h=i===0?0:Math.min(2.3,i*(.12+(slot%4)*.035)+(i%2)*.16);
      path.push([x,z,r,h]);
      if(drifting&&i>0){
        const q=path[i-1];ferries.push([(q[0]+x)/2,(q[1]+z)/2,(q[3]+h)/2,1.65]);
      }
    }
    const [sky,water,top,base,accent]=chapter.palette;
    const name=chapter.place+' · '+routeNames[slot];
    const bossName=level===100?chapter.guardian:chapter.guardian+(level%10===5?' Scout':'');
    worldSpecs.push({name,theme:chapter.theme,sky,water,top,base,accent,
      boss:boss?[bossName,Math.min(12,5+Math.floor(level/15))]:undefined,
      goal:boss?'Gather every coin, defeat '+bossName+' and reach the exit.':'Collect every golden coin and reach the exit.',
      lore:chapter.lore+' '+routeNames[slot]+' awaits.',
      hazard:slot%3===0?'roll':slot%3===1?'sweep':chapter.hazard,path,ferries});
  }

  return worldSpecs.map((spec,index)=>designLevel(spec,index+5));
}
