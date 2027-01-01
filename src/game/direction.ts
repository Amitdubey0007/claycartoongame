import type {WorldSpec} from './types.ts';
type Realm = WorldSpec['theme'];
// Start angle, lateral arc, elevation, distance, second lift, shot length.
// Angles are relative to the player's existing camera to preserve orientation.
export const entrances: Record<Realm, [number, number, number, number, number, number]> = {
  forest: [0.65, -0.38, 4.8, 10, 1.8, 2.5],
  lava: [-0.78, 0.54, 1.2, 8.3, 3.2, 2.35],
  candy: [0.38, 0.49, 3.6, 9, 2.6, 2.2],
  crystal: [-0.96, 0.4, 6.8, 9, -2, 2.85],
  sky: [0.1, -0.6, 9, 12, -3.3, 3],
  castle: [0, 0.18, 1.35, 13, 4, 2.75],
  ice: [-0.56, 0.27, 7, 11.3, -1.4, 2.65],
  desert: [1.05, -0.4, 2.4, 12, 0.65, 2.9],
  ocean: [-0.9, 0.63, 1.3, 10, 1.5, 2.6],
  haunted: [0.84, -0.21, 2.25, 6.3, 0.52, 2.95],
  prehistoric: [-0.44, -0.35, 1.1, 11, 3.2, 2.4],
  space: [1.12, -1.03, 7.6, 8.2, 1.55, 3.25],
};
export function opening(theme: Realm, p: number, yaw: number, crossing = false) {
  const [start, arc, height, radius, lift] = entrances[theme];
  const sweep = Math.sin(p * Math.PI);
  const angle = yaw + start + arc * p;
  const r = radius * (1 - 0.2 * p);
  const weight = crossing ? sweep * 0.32 : 1 - p * p * (3 - 2 * p);
  return {x: Math.sin(angle) * r, y: height + lift * sweep, z: Math.cos(angle) * r, weight};
}
export const slowWindow = 0.55;
export function finishScale(remaining: number) {
  return remaining <= 0 ? 1 : 1 - 0.76 * Math.sin(Math.PI * Math.sqrt(remaining / slowWindow));
}
export type Finale = 'victory' | 'defeat' | 'retry';
