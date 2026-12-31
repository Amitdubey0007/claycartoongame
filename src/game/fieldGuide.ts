import type {ChallengeMode, ExplorerProfile, WorldSpec} from './types.ts';
import type {Resource} from './adventure.ts';

export const DIFFICULTIES = {
  relaxed: {name: 'Relaxed', grace: 2.5, dodge: 0.75, parry: 0.28},
  standard: {name: 'Standard', grace: 1.8, dodge: 1, parry: 0.18},
  expert: {name: 'Expert', grace: 1.1, dodge: 1.2, parry: 0.12},
};
export type Difficulty = keyof typeof DIFFICULTIES;
export function difficultyFor(mode: ChallengeMode, preferred: Difficulty): Difficulty {
  // Scores in the timed and ranked modes must stay comparable.
  return mode === 'story' || mode === 'free' || mode === 'overworld' ? preferred : 'standard';
}
export function pulse(
  kind: 'hit' | 'guard' | 'hurt' | 'counter',
  device: Pick<Navigator, 'vibrate'> | undefined = globalThis.navigator,
) {
  try {
    device?.vibrate?.(kind === 'counter' ? [20, 38, 24] : kind === 'hurt' ? 48 : kind === 'guard' ? 22 : 10);
  } catch {
    /* Optional device feedback can be denied in an iframe. */
  }
}

type Kingdom = WorldSpec['theme'];
export const SEALS: Record<Kingdom, [string, Resource]> = {
  forest: ['Acorn crown', 'wood'],
  lava: ['Ember heart', 'ore'],
  candy: ['Sugar star', 'herb'],
  crystal: ['Prism shard', 'crystal'],
  sky: ['Cloud plume', 'wood'],
  castle: ['Royal crest', 'ore'],
  ice: ['Glacier bell', 'crystal'],
  desert: ['Sun disk', 'clay'],
  ocean: ['Pearl shell', 'herb'],
  haunted: ['Lantern flame', 'crystal'],
  prehistoric: ['Amber fang', 'clay'],
  space: ['Orbit ring', 'ore'],
};
const kingdoms = Object.keys(SEALS) as Kingdom[];

const LESSONS = [
  ['move', 'Take a few steps', 'Use WASD or the joystick to move. Drag the view to turn.'],
  ['jump', 'Double jump', 'Press Space or Jump again while you’re in the air.'],
  ['coin', 'Find some gold', 'Follow the compass and touch a coin to collect it.'],
  ['talk', 'Meet the guide', 'Track the cave, approach the guide and press R or Talk.'],
  ['dodge', 'Dodge a strike', 'Press Q or Dodge to roll away from a warning ring.'],
  ['hit', 'Land a hit', 'Face an enemy and press F or Hit. Try two hits and a heavy attack.'],
] as const;
export type Lesson = (typeof LESSONS)[number][0];
export type GuideSave = {done: Lesson[]; skipped: boolean; seals: Kingdom[]; claimed: string[]};
export function emptyGuide(): GuideSave {
  return {done: [], skipped: false, seals: [], claimed: []};
}
export function nextLesson(guide: GuideSave, combat: boolean, cave: boolean, coins: boolean) {
  if (guide.skipped) return;
  const lesson = LESSONS.find(
    ([id]) =>
      !guide.done.includes(id) &&
      (id !== 'talk' || cave) &&
      (id !== 'coin' || coins) &&
      (!['dodge', 'hit'].includes(id) || combat),
  );
  if (!lesson) return;
  const [id, title, detail] = lesson;
  return {id, title, detail, done: guide.done.length, total: LESSONS.length};
}

const badges = [
  ['sprout', 'First steps', 'Clear a level', 1, 10, (p: ExplorerProfile) => p.completedStages?.length],
  ['chapter', 'Trailblazer', 'Clear 10 levels', 10, 20, (p) => p.completedStages?.length],
  ['legend', 'Clay legend', 'Complete all 100 levels', 100, 100, (p) => p.completedStages?.length],
  [
    'guide',
    'Good neighbour',
    'Finish a guide mission',
    1,
    10,
    (p) => p.secretMissions.length + p.openWorld.quests.length,
  ],
  ['atlas', 'Cartographer', 'Visit all kingdoms', 12, 35, (p) => p.openWorld.visited.length],
  ['vault', 'Vault breaker', 'Defeat 3 secret guardians', 3, 25, (p) => p.discovery?.vaults.length],
  ['smith', 'Master smith', 'Forge both weapons', 2, 25, (p) => p.adventure?.forged.length],
  ['rescuer', 'On the clock', 'Complete 3 world events', 3, 20, (p) => p.adventure?.events],
  ['survivor', 'Last one standing', 'Survive 5 waves', 5, 30, (p) => p.bestSurvival],
  ['rush', 'Unstoppable', 'Beat all 10 bosses in one rush', 10, 50, (p) => p.bestBossRush],
  ['streak', 'On a roll', 'Clear 5 levels in Endless', 5, 25, (p) => p.bestEndless],
  ['keeper', 'Crown keeper', 'Collect all 12 guardian seals', 12, 60, (p) => p.guide.seals.length],
] satisfies [string, string, string, number, number, (p: ExplorerProfile) => number | undefined][];

export function sanitizeGuide(raw: unknown): GuideSave {
  const g = (raw && typeof raw === 'object' ? raw : {}) as Partial<GuideSave>;
  const valid = [...badges.map(([id]) => id), ...kingdoms.map((k) => 'seal-' + k)];
  const known = <T extends string>(source: T[] | undefined, allowed: T[]) =>
    Array.isArray(source) ? [...new Set(source.filter((item) => allowed.includes(item)))] : [];
  return {
    skipped: g.skipped === true,
    done: known(
      g.done,
      LESSONS.map(([id]) => id),
    ),
    seals: known(g.seals, kingdoms),
    claimed: known(g.claimed, valid),
  };
}
export function unlockSeal(g: GuideSave, theme: Kingdom) {
  if (g.seals.includes(theme)) return false;
  g.seals.push(theme);
  return true;
}

export function trophyBook(p: ExplorerProfile) {
  const entries = badges.map(([id, name, detail, goal, coins, read]) => {
    const progress = Math.min(goal, read(p) ?? 0);
    return {
      id,
      name,
      detail,
      goal,
      coins,
      progress,
      earned: progress === goal,
      claimed: p.guide.claimed.includes(id),
    };
  });
  const seals = kingdoms.map((theme) => {
    const [name, material] = SEALS[theme],
      id = 'seal-' + theme;
    return {
      id,
      theme,
      name,
      material,
      earned: p.guide.seals.includes(theme),
      claimed: p.guide.claimed.includes(id),
    };
  });
  const all = [...entries, ...seals];
  return {
    entries,
    seals,
    ready: all.filter((t) => t.earned && !t.claimed).length,
    earned: all.filter((t) => t.earned).length,
    total: all.length,
  };
}

// Resolve the prize from saved milestones, never from a UI-supplied amount.
export function claimTrophy(p: ExplorerProfile, id: string) {
  const {entries, seals} = trophyBook(p);
  const prize = [...entries, ...seals].find((t) => t.id === id);
  if (!prize?.earned || prize.claimed) return false;
  if ('coins' in prize) p.coins += prize.coins;
  else {
    if (!p.adventure || p.adventure.materials[prize.material] > 9996) return false;
    p.adventure.materials[prize.material] += 3;
    p.xp += 15;
  }
  p.guide.claimed.push(id);
  return true;
}
