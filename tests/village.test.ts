import assert from 'node:assert/strict';
import {defaultProfile, loadProfile, saveProfile} from '../src/game/progress.ts';
import {trade} from '../src/game/adventure.ts';
import {
  dragonStage,
  dragonHeight,
  emptyVillage,
  build,
  parcel,
  farm,
  feed,
  Fishing,
  shape,
  rescue,
  reputation,
  findOpal,
  sanitizeVillage,
  takeStar,
  petMove,
} from '../src/game/village.ts';
import {SKY, skyFlight, villageFloor} from '../src/game/villageWorld.ts';

const storage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  },
});
storage.set(
  'claytopia.explorer.v2',
  JSON.stringify({
    coins: 92,
    adventure: {mounts: ['griffin'], selected: 'griffin', forged: ['thornaxe']},
    caveCaches: ['region:forest'],
  }),
);
const p = loadProfile(),
  s = p.village,
  a = p.adventure!;
assert.deepEqual(s, emptyVillage());
assert.equal(a.selected, 'griffin');
assert.ok(a.mounts.includes('dragon'));
assert.deepEqual(a.forged, ['thornaxe']);
assert.equal(p.coins, 92);
assert.deepEqual(p.caveCaches, ['region:forest']);
const invalid = sanitizeVillage(
  {
    buildings: ['mill', 'roost'],
    fish: -1,
    seeds: [NaN, -10, 1e30, 3],
    stars: [5, 1, 1, '2'],
    opals: ['forest', 'bogus', 'forest'],
    legends: ['dawnblade'],
    bond: 1e30,
  },
  111,
);
assert.deepEqual(invalid, {...emptyVillage(), bond: 5, stars: [1], opals: ['forest'], seeds: [0, 0, 111]});

assert.ok(!build(p, 'cottage').ok && parcel(p).ok && !parcel(p).ok);
assert.ok(!build(p, 'mill').ok);
assert.equal(a.materials.wood, 3);
assert.ok(build(p, 'cottage').ok && !build(p, 'cottage').ok);
assert.equal(a.materials.wood, 0);
assert.equal(a.materials.clay, 1);
assert.ok(!build(p, 'smithy').ok);
assert.equal(a.materials.clay, 1);
assert.ok(!feed(p).ok);
assert.ok(!farm(p, -1, 1).ok);
const now = Date.now() - 35000;
for (let i = 0; i < 3; i++) assert.ok(farm(p, i, now).ok);
assert.ok(!farm(p, 0, now + 34999).ok);
saveProfile(p);
assert.deepEqual(loadProfile().village.seeds, s.seeds);
assert.ok(farm(p, 0, now + 35000).ok);
assert.equal(s.berries, 2);
Object.assign(a.materials, {wood: 8, ore: 3, clay: 4, crystal: 1});
assert.ok(build(p, 'mill').ok);
for (let i = 1; i < 3; i++) assert.ok(farm(p, i, now + 35000).ok);
assert.equal(s.berries, 10);
assert.equal(a.materials.herb, 3);

const rod = new Fishing();
rod.act(s, 1, 0);
assert.equal(rod.phase(2), 'wait');
assert.ok(!rod.act(s, 2).ok);
rod.act(s, 3, 0);
assert.equal(rod.phase(6.6), 'cast');
assert.equal(s.fish, 0);
for (let i = 10; i < 22; i += 4) {
  rod.act(s, i, 0);
  assert.equal(rod.phase(i + 1.6), 'reel');
  assert.ok(rod.act(s, i + 1.6).ok);
}
assert.equal(s.fish, 3);
for (let i = 1; i < 6; i++) {
  assert.ok(feed(p).ok);
  assert.equal(s.bond, i);
  assert.equal(dragonStage(i), i < 3 ? 1 : 2);
}
assert.equal(a.selected, 'dragon');
assert.ok(p.pets.includes('dragon'));
assert.ok(!feed(p).ok);
assert.equal(s.berries, 5);
assert.ok(build(p, 'roost').ok && feed(p).ok && !feed(p).ok);
assert.equal(s.berries, 3);
assert.equal(s.fish, 0);
assert.equal(dragonStage(s.bond), 3);
assert.equal(petMove('dragon', s.bond)?.power, 3);
assert.equal(petMove('none', s.bond), undefined);
assert.equal(villageFloor(-74, 0), 0);
assert.equal(villageFloor(-74, 3), -5);
assert.equal(villageFloor(-101, -1), -5);
assert.equal(skyFlight(-101, -1, 0, 11), false);
for (const [i, q] of SKY.entries()) {
  assert.equal(villageFloor(q.x, q.z), q.h);
  for (const bond of [1, 3, 6]) {
    const phase = dragonStage(bond);
    assert.equal(skyFlight(q.x, q.z, bond, dragonHeight[phase]), phase > i);
  }
  assert.ok(takeStar(p, i).ok && !takeStar(p, i).ok);
}
assert.ok(!shape(p, 'dawnblade').ok);
assert.ok(build(p, 'smithy').ok);
assert.equal(shape(p, 'dawnblade').equip, 'dawnblade');
assert.ok(!shape(p, 'dawnblade').ok && !shape(p, 'tidebell').ok);
assert.equal(reputation(p, 'forest').price, 6);
for (const k of ['forest', 'ice'] as const) {
  assert.ok(rescue(p, k).ok && !rescue(p, k).ok);
  assert.ok(findOpal(p, k) && !findOpal(p, k));
}
assert.equal(p.coins, 128);
assert.equal(reputation(p, 'forest').price, 5);
assert.equal(reputation(p, 'space').price, 6);
p.openWorld.quests.push('forest');
p.openWorld.bosses.push('forest');
assert.deepEqual(reputation(p, 'forest'), {price: 4, title: 'Champion', score: 3});
assert.equal(trade(a, 4, 'buy', 'wood', reputation(p, 'forest').price), 0);
assert.equal(trade(a, 4, 'buy', 'wood', 0), undefined);
assert.equal(shape(p, 'tidebell').equip, 'tidebell');
saveProfile(p);
assert.deepEqual(loadProfile().village, s);
assert.deepEqual(defaultProfile().village, emptyVillage());
console.log(
  'Village migration, building costs, 3 crops, fishing windows, 3 dragon forms, island gates, rescue, regional prices, opals and both legendary weapons passed.',
);
