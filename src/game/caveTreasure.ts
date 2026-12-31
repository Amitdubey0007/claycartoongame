import {resourceFor, emptyAdventure} from './adventure.ts';
import type {ExplorerProfile, WorldSpec} from './types.ts';

type Theme = WorldSpec['theme'];
export const CAVE_CHARMS: Record<Theme, string> = {
  forest: 'Acorn of Echoes',
  ice: 'Frost Bell',
  sky: 'Cloud Feather',
  crystal: 'Prism Rose',
  space: 'Meteor Marble',
  castle: 'Gilded Rook',
  desert: 'Scarab of Dawn',
  lava: 'Ember Heart',
  prehistoric: 'Amber Fang',
  candy: 'Ribbon Drop',
  ocean: 'Moon Pearl',
  haunted: 'Wick of Midnight',
};

export function cacheId(theme: Theme, level?: number) {
  return level === undefined ? 'region:' + theme : 'level:' + level;
}
export function sanitizeCaches(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return [
    ...new Set<string>(
      input.filter(
        (k) =>
          typeof k === 'string' &&
          (/^level:(100|[1-9][0-9]?)$/.test(k) ||
            (k.startsWith('region:') && Object.hasOwn(CAVE_CHARMS, k.slice(7)))),
      ),
    ),
  ];
}

/** Permanent, independent of daily resets and of the guide's quest payout. */
export function claimCache(profile: ExplorerProfile, theme: Theme, level?: number) {
  const id = cacheId(theme, level);
  if (profile.caveCaches.includes(id)) return;
  profile.caveCaches.push(id);
  const resource = resourceFor[theme],
    save = (profile.adventure ??= emptyAdventure());
  const amount = Math.min(3, 9999 - save.materials[resource]),
    potion = save.potions < 99;
  save.materials[resource] += amount;
  if (potion) save.potions++;
  profile.coins += 8;
  const treasure = level === undefined ? CAVE_CHARMS[theme] : 'Cave chest';
  return [treasure, '+8 coins', amount ? '+' + amount + ' ' + resource : '', potion ? '+1 potion' : '']
    .filter(Boolean)
    .join(' · ');
}
