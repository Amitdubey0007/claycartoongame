import assert from 'node:assert/strict';
import {defaultProfile, loadProfile, saveProfile} from '../src/game/progress.ts';
import {
  SEALS,
  DIFFICULTIES,
  sanitizeGuide,
  claimTrophy,
  difficultyFor,
  nextLesson,
  pulse,
  trophyBook,
  unlockSeal,
} from '../src/game/fieldGuide.ts';
import {bearing, track} from '../src/game/trail.ts';
import {guardResult} from '../src/game/combatFeel.ts';
import type {Kingdom} from '../src/game/discovery.ts';
import type {StageEntry} from '../src/game/stageTypes.ts';

const memory = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => memory.set(k, v),
  },
  configurable: true,
});
memory.set('claytopia.explorer.v2', JSON.stringify({completedStages: [2]}));
assert.deepEqual(loadProfile().completedStages, [2], 'accept saves containing only cleared levels');
memory.clear();
const p = defaultProfile(),
  g = p.guide;
assert.equal(trophyBook(p).total, 24);
assert.equal(trophyBook(p).ready, 0);
assert.ok(!claimTrophy(p, 'sprout') && !claimTrophy(p, 'constructor') && !claimTrophy(p, 'seal-lava'));
assert.deepEqual(
  sanitizeGuide({
    done: ['jump', 'jump', 0, 'foo'],
    claimed: ['bogus', 'smith', 'smith'],
    seals: ['ice', 'ice', null, 'bogus'],
    skipped: 1,
  }),
  {done: ['jump'], claimed: ['smith'], seals: ['ice'], skipped: false},
);
assert.equal(nextLesson(g, false, true, true)?.id, 'move');
g.done = ['move', 'jump', 'coin'];
assert.equal(nextLesson(g, false, true, true)?.id, 'talk');
assert.equal(nextLesson(g, false, false, true), undefined);
assert.equal(nextLesson(g, true, false, true)?.id, 'dodge');
g.skipped = true;
assert.equal(nextLesson(g, true, true, true), undefined);
p.completedStages = [1];
assert.ok(claimTrophy(p, 'sprout'));
assert.equal(p.coins, 10);
assert.ok(!claimTrophy(p, 'sprout'));
for (const theme of Object.keys(SEALS) as Kingdom[]) {
  assert.ok(unlockSeal(g, theme));
  assert.ok(!unlockSeal(g, theme));
  const resource = SEALS[theme][1],
    before = p.adventure!.materials[resource];
  assert.ok(claimTrophy(p, 'seal-' + theme));
  assert.ok(!claimTrophy(p, 'seal-' + theme));
  assert.equal(p.adventure!.materials[resource], before + 3);
}
assert.equal(p.xp, 180);
assert.equal(trophyBook(p).ready, 1);
assert.ok(claimTrophy(p, 'keeper'));
saveProfile(p);
const reload = loadProfile();
assert.deepEqual(reload.guide, g);
assert.ok(!claimTrophy(reload, 'keeper'));
assert.ok(!claimTrophy(reload, 'seal-forest'));
assert.equal(reload.coins, 70);
const full = defaultProfile();
full.adventure!.materials.wood = 9999;
unlockSeal(full.guide, 'forest');
assert.ok(!claimTrophy(full, 'seal-forest'));
assert.equal(full.xp, 0);
full.adventure!.materials.wood -= 3;
assert.ok(claimTrophy(full, 'seal-forest'));

for (const mode of ['bossRush', 'trial', 'endless', 'survival', 'treasure'] as const)
  assert.equal(difficultyFor(mode, 'expert'), 'standard');
for (const mode of ['story', 'free', 'overworld'] as const)
  assert.equal(difficultyFor(mode, 'relaxed'), 'relaxed');
for (const {parry} of Object.values(DIFFICULTIES)) {
  assert.equal(guardResult(parry, 0, true, 0, parry), 'parry');
  assert.equal(guardResult(parry + 0.001, 0, true, 0, parry), 'block');
  assert.equal(guardResult(0, 0, true, 0.1, parry), 'hurt');
}
const pulses: unknown[] = [];
pulse('counter', {
  vibrate: (pattern) => {
    pulses.push(pattern);
    return true;
  },
});
assert.deepEqual(pulses, [[20, 38, 24]]);
assert.doesNotThrow(() =>
  pulse('hurt', {
    vibrate: () => {
      throw new Error('blocked');
    },
  }),
);

const origin = {x: 0, z: 0},
  north = {x: 0, z: -5},
  east = {x: 5, z: 0};
assert.equal(bearing(origin, north, 0).angle, 0);
assert.equal(bearing(origin, east, 0).angle, 90);
assert.ok(Math.abs(bearing(origin, north, Math.PI / 2).angle - 90) < 1e-6);
assert.ok(Math.abs(bearing(origin, east, -Math.PI / 2).angle) < 1e-6);
const at = (x: number, z: number) => ({g: {position: {x, z}}, collected: false, alive: true});
const info = {coins: [at(0, -15), at(2, 1), at(3, 0)], enemies: [at(-5, 0)]} as unknown as StageEntry;
const context = {
  level: 1,
  mode: 'free' as const,
  info,
  player: origin,
  yaw: 0,
  choice: 'auto',
  awake: false,
  emeralds: [],
};
assert.equal(track(context)?.x, 2);
assert.equal(track(context)?.dots.length, 3, 'only nearby objects show on the radar');
info.coins[1].collected = true;
assert.equal(track(context)?.x, 3);
assert.equal(track({...context, gate: north})?.label, 'Exit gate');
assert.equal(track({...context, gate: north, choice: 'coin'})?.x, 3);
assert.equal(track({...context, mode: 'treasure', emeralds: [east]})?.label, 'Emerald');
assert.equal(track({...context, mode: 'survival'})?.label, 'Guard');
const open = {
  ...context,
  mode: 'overworld' as const,
  level: 102,
  pin: {label: 'Cloudreach', point: north},
  choice: 'pin',
  adventure: {marker: east, trader: north},
};
assert.equal(track(open)?.label, 'Cloudreach');
assert.equal(track({...open, choice: 'auto'})?.label, 'Event item');
assert.equal(track({...open, choice: 'auto', awake: true, boss: north})?.label, 'Guardian');
const vault = {
  ...context,
  mode: 'overworld' as const,
  discovery: {vault: true, targetName: 'Amber', marker: east},
};
assert.equal(track(vault)?.label, 'Amber');
assert.equal(track({...vault, boss: north})?.label, 'Vault guardian');
assert.equal(track({...vault, discovery: {vault: true}})?.label, 'Leave vault');
console.log(
  'Guide actions, save migration, one-time trophies, combat presets, haptics and camera-relative quest targets passed.',
);
