import {emptyAdventure, resourceFor, type Resource} from './adventure.ts';
import type {Kingdom} from './discovery.ts';
import type {ExplorerProfile, PetId} from './types.ts';

export const plots = ['cottage', 'mill', 'smithy', 'roost'] as const;
export type Plot = (typeof plots)[number];
export const PLANS: Record<Plot, {name: string; cost: Partial<Record<Resource, number>>; benefit: string}> = {
  cottage: {
    name: 'Acorn cottage',
    cost: {wood: 3, clay: 2},
    benefit: 'Rest at the door to restore all hearts.',
  },
  mill: {name: 'Berry mill', cost: {wood: 3, clay: 3}, benefit: 'Double the berries in each harvest.'},
  smithy: {
    name: 'Star forge',
    cost: {wood: 2, ore: 3, clay: 1},
    benefit: 'Shape rare finds into legendary weapons.',
  },
  roost: {name: 'Dragon roost', cost: {wood: 3, crystal: 1}, benefit: 'Raise your dragon to its final form.'},
};
export const weapons = ['dawnblade', 'tidebell'] as const;
export type Legendary = (typeof weapons)[number];
export const LEGENDS: Record<Legendary, {name: string; detail: string; cost: string}> = {
  dawnblade: {name: 'Dawnblade', detail: 'Fast strikes · 3 damage · 2.8 reach', cost: '3 sky fragments'},
  tidebell: {
    name: 'Tidebell Maul',
    detail: 'Heavy swings · 4 damage · 2.6 reach',
    cost: '2 sentinel opals + 2 rescues',
  },
};
export function legendary(id: string): id is Legendary {
  return Object.hasOwn(LEGENDS, id);
}
export type VillageSave = {
  parcel: boolean;
  buildings: Plot[];
  seeds: number[];
  berries: number;
  fish: number;
  bond: number;
  rescued: Kingdom[];
  opals: Kingdom[];
  stars: number[];
  legends: Legendary[];
};
export function emptyVillage(): VillageSave {
  return {
    parcel: false,
    buildings: [],
    seeds: [0, 0, 0],
    berries: 0,
    fish: 0,
    bond: 0,
    rescued: [],
    opals: [],
    stars: [],
    legends: [],
  };
}
export function sanitizeVillage(raw: unknown, now = Date.now()) {
  const v = raw && typeof raw === 'object' ? (raw as Partial<VillageSave>) : {};
  const s = emptyVillage();
  const count = (n: unknown, limit = 999) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(limit, Math.floor(n))) : 0;
  const filter = <T>(list: unknown, keys: readonly T[]) =>
    Array.isArray(list) ? [...new Set<T>(list.filter((x) => keys.includes(x)))] : [];
  s.parcel = v.parcel === true;
  s.buildings = filter(v.buildings, plots);
  if (!s.buildings.includes('cottage')) s.buildings = [];
  if (Array.isArray(v.seeds)) s.seeds = s.seeds.map((_, i) => count(v.seeds![i], now));
  s.berries = count(v.berries);
  s.fish = count(v.fish);
  s.bond = count(v.bond, s.buildings.includes('roost') ? 6 : 5);
  const kingdoms = Object.keys(resourceFor) as Kingdom[];
  s.rescued = filter(v.rescued, kingdoms);
  s.opals = filter(v.opals, kingdoms);
  s.stars = filter(v.stars, [0, 1, 2]);
  s.legends = filter(v.legends, weapons).filter((k) => canShape(s, k));
  return s;
}
export const dragonStage = (bond: number) => (bond >= 6 ? 3 : bond >= 3 ? 2 : bond > 0 ? 1 : 0);
export const dragonNames = ['Wild Sunwing', 'Sunwing hatchling', 'Skywing', 'Aurora drake'];
export const dragonHeight = [4.4, 6.8, 9.2, 11.6];
export const cropSeconds = 35;
export const ripeIn = (seed: number, now: number) =>
  Math.max(0, Math.ceil((seed + cropSeconds * 1000 - now) / 1000));
export const supplies = (plot: Plot) =>
  Object.entries(PLANS[plot].cost)
    .map(([k, n]) => n + ' ' + k)
    .join(' + ');
export function reputation(p: ExplorerProfile, k: Kingdom) {
  const score =
    Number(p.openWorld.quests.includes(k)) +
    Number(p.village.rescued.includes(k)) +
    Number(p.openWorld.bosses.includes(k));
  return {score, title: ['Visitor', 'Friend', 'Ally', 'Champion'][score], price: 6 - Math.min(2, score)};
}
export function canShape(s: VillageSave, k: Legendary) {
  return (
    s.buildings.includes('smithy') &&
    (k === 'dawnblade' ? s.stars.length === 3 : s.opals.length >= 2 && s.rescued.length >= 2)
  );
}
export function feedCost(s: VillageSave) {
  return s.bond === 0
    ? '1 berry + 1 fish'
    : s.bond === 5 && !s.buildings.includes('roost')
      ? 'Build the roost first'
      : s.bond === 6
        ? 'Fully grown'
        : s.bond % 2
          ? '2 berries'
          : '1 fish';
}
export type Outcome = {ok: boolean; message: string; heal?: boolean; equip?: Legendary};
export const fail = (message: string): Outcome => ({ok: false, message});
const win = (message: string): Outcome => ({ok: true, message});
export function build(p: ExplorerProfile, id: Plot): Outcome {
  const s = p.village,
    a = (p.adventure ??= emptyAdventure());
  if (s.buildings.includes(id)) return fail('Already built.');
  if (id !== 'cottage' && !s.buildings.includes('cottage')) return fail('Build the cottage first.');
  const recipe = Object.entries(PLANS[id].cost) as [Resource, number][];
  if (!recipe.every(([k, n]) => a.materials[k] >= n))
    return fail('Need ' + supplies(id) + '. Gather or buy at a trader.');
  for (const [k, n] of recipe) a.materials[k] -= n;
  s.buildings.push(id);
  p.xp += 15;
  return win(PLANS[id].name + ' built! +15 XP');
}
export function parcel(p: ExplorerProfile) {
  if (p.village.parcel) return fail('Already collected.');
  const a = (p.adventure ??= emptyAdventure());
  for (const k of ['wood', 'clay'] as const) a.materials[k] = Math.min(9999, a.materials[k] + 3);
  p.village.parcel = true;
  return win('Welcome to Hearthvale! +3 wood · +3 clay');
}
export function farm(p: ExplorerProfile, i: number, now: number) {
  const s = p.village;
  if (!Number.isInteger(i) || i < 0 || i >= 3) return fail('Unknown plot.');
  if (!s.seeds[i]) {
    s.seeds[i] = now;
    return win('Sunberries planted · ready in ' + cropSeconds + 's');
  }
  if (ripeIn(s.seeds[i], now)) return fail('Still growing!');
  if (s.berries >= 999) return fail('Your berry basket is full.');
  const amount = Math.min(999 - s.berries, s.buildings.includes('mill') ? 4 : 2);
  s.berries += amount;
  s.seeds[i] = 0;
  const a = (p.adventure ??= emptyAdventure());
  a.materials.herb = Math.min(9999, a.materials.herb + 1);
  return win('Picked ' + amount + ' sunberries and a herb.');
}
export function feed(p: ExplorerProfile): Outcome {
  const s = p.village;
  if (s.bond >= 6 || (s.bond === 5 && !s.buildings.includes('roost'))) return fail(feedCost(s));
  const berries = s.bond === 0 ? 1 : s.bond % 2 ? 2 : 0,
    fish = s.bond % 2 ? 0 : 1;
  if (s.berries < berries || s.fish < fish) return fail('Bring ' + feedCost(s) + ' from the garden and pond.');
  s.berries -= berries;
  s.fish -= fish;
  s.bond++;
  const stage = dragonStage(s.bond);
  if (s.bond === 1) {
    (p.adventure ??= emptyAdventure()).selected = 'dragon';
    if (!p.pets.includes('dragon')) p.pets.push('dragon');
    return win('Sunwing tamed! Dragon companion unlocked. Choose it in Wardrobe.');
  }
  return win(
    dragonStage(s.bond - 1) < stage
      ? 'Evolved into ' + dragonNames[stage] + '!'
      : 'Dragon bond ' + s.bond + '/6',
  );
}
export class Fishing {
  bite = 0;
  phase(t: number) {
    return !this.bite || t > this.bite + 2 ? 'cast' : t < this.bite ? 'wait' : 'reel';
  }
  act(s: VillageSave, t: number, roll = Math.random()): Outcome {
    const phase = this.phase(t);
    if (phase === 'cast') {
      this.bite = t + 1.45 + roll * 2.3;
      return fail('Line cast. Wait until the float turns gold.');
    }
    this.bite = 0;
    if (phase === 'wait') return fail('Too early! Cast again.');
    if (s.fish >= 999) return fail('Fish basket full.');
    s.fish++;
    return win('Caught a honeyfin!');
  }
}
export function rescue(p: ExplorerProfile, theme: Kingdom) {
  if (p.village.rescued.includes(theme)) return fail('Safe at home.');
  p.village.rescued.push(theme);
  p.coins += 18;
  p.xp += 30;
  return win('Rescue complete! +18 coins · +30 XP · ' + reputation(p, theme).title);
}
export function findOpal(p: ExplorerProfile, theme: Kingdom) {
  if (p.village.opals.includes(theme)) return false;
  p.village.opals.push(theme);
  return true;
}
export function takeStar(p: ExplorerProfile, i: number) {
  if (![0, 1, 2].includes(i) || p.village.stars.includes(i)) return fail('Fragment collected.');
  p.village.stars.push(i);
  p.xp += 20;
  return win('Sky fragment ' + p.village.stars.length + '/3 · +20 XP');
}
export function shape(p: ExplorerProfile, id: string): Outcome {
  const s = p.village;
  if (!legendary(id) || s.legends.includes(id) || !canShape(s, id)) return fail('Check the star forge recipe.');
  s.legends.push(id);
  return {...win(LEGENDS[id].name + ' forged and equipped!'), equip: id};
}
export const petMoves = {
  fox: {name: 'Pounce', reach: 2.7, power: 2, cool: 4.5},
  dragon: {name: 'Ember breath', reach: 4, power: 2, cool: 5.5},
  owl: {name: 'Feather stun', reach: 5, power: 1, cool: 4},
  bot: {name: 'Pulse interrupt', reach: 3.5, power: 1, cool: 3},
};
export function petMove(id: PetId, bond: number) {
  if (id === 'none') return;
  const move = petMoves[id];
  return {...move, power: move.power + Number(id === 'dragon' && bond >= 6)};
}
