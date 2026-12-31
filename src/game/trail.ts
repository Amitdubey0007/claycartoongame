import type {AdventureHud} from './adventureWorld.ts';
import type {DiscoveryHud} from './discoveryWorld.ts';
import type {StageEntry} from './stageTypes.ts';
import type {ChallengeMode} from './types.ts';

type Point = {x: number; z: number};
export type Destination = {searching?:boolean; label: string; point: Point};
type TrailContext = {
  level: number;
  mode: ChallengeMode;
  info: StageEntry;
  player: Point;
  yaw: number;
  choice: string;
  gate?: Point;
  boss?: Point;
  awake: boolean;
  emeralds: Point[];
  cave?: Destination;
  discovery?: Pick<DiscoveryHud, 'targetName' | 'vault' | 'marker'>;
  adventure?: Pick<AdventureHud, 'trader' | 'marker'>;
  pin?: Destination;
  stations?: (Destination & {id: string})[];
  village?: Destination;
  sky?: Destination;
  rescue?: Destination;
  vaultCleared?: boolean;
};
export type TrailHud = {
  searching?: boolean;
  x: number;
  z: number;
  label: string;
  distance: number;
  angle: number;
  choice: string;
  options: {id: string; label: string}[];
  dots: {x: number; y: number; kind: 'guard' | 'coin'}[];
};

// Inverse of the camera-relative movement transform. Zero yaw looks toward -Z.
export function bearing(origin: Point, target: Point, yaw: number) {
  const dx = target.x - origin.x,
    dz = target.z - origin.z;
  const x = dx * Math.cos(yaw) - dz * Math.sin(yaw),
    z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return {x, z, angle: (Math.atan2(x, -z) * 180) / Math.PI, distance: Math.hypot(dx, dz)};
}

export function track(c: TrailContext): TrailHud | undefined {
  const {player, info, mode, discovery, adventure} = c;
  const options: {id: string; label: string; point: Point}[] = [];
  const add = (id: string, label: string, point?: Point) => {
    if (point && Number.isFinite(point.x) && Number.isFinite(point.z)) options.push({id, label, point});
  };
  const range = (p: Point) => (p.x - player.x) ** 2 + (p.z - player.z) ** 2;
  const nearest = (points: Point[]) =>
    points.reduce<Point | undefined>((best, p) => (!best || range(p) < range(best) ? p : best), undefined);
  const coins = info.coins.filter((i) => !i.collected).map((i) => i.g.position);
  const guards = (info.enemies ?? []).filter((e) => e.alive).map((e) => e.g.position);
  const markers = (info.markers ?? []).filter((m) => !m.done);
  const objective = info.design?.objective;
  const open = mode === 'overworld';
  if (discovery?.vault) {
    if (c.boss) add('boss', 'Vault guardian', c.boss);
    else add('seal', discovery.targetName ?? 'Rune', discovery.marker);
    add('exit', 'Leave vault', {x: 0, z: 8.6});
  } else if (mode === 'survival') {
    add('guard', 'Guard', nearest(guards));
  } else {
    if (c.awake) add('boss', 'Guardian', c.boss);
    if (open) {
      add('event', 'Event item', adventure?.marker);
      if (!c.vaultCleared) add('map', discovery?.targetName ?? 'Treasure', discovery?.marker);
    } else {
      add('emerald', 'Emerald', nearest(c.emeralds));
      add('gate', 'Exit gate', c.gate);
      if (objective === 'switches' || objective === 'relics')
        add('marker', objective === 'switches' ? 'Runestone' : 'Relic', nearest(markers));
      if (objective === 'guards') add('guard', 'Guard', nearest(guards));
      if (!c.gate && !c.awake && (!objective || objective === 'coins') && c.level !== 2)
        add('coin', 'Gold coin', nearest(coins));
      if (!c.awake) add('boss', 'Guardian', c.boss);
    }
    if (c.cave) add('cave', c.cave.label, c.cave.point);
    if (open) {
      if (!c.awake) add('boss', 'Guardian', c.boss);
      if (c.vaultCleared) add('map', 'Replay vault', discovery?.marker);
      add('shop', 'Trader', adventure?.trader);
      if (c.pin) add('pin', c.pin.label, c.pin.point);
      for (const site of c.stations ?? []) add(site.id, site.label, site.point);
      for (const id of ['village', 'sky', 'rescue'] as const) {
        const site = c[id];
        if (site) add(id, site.label, site.point);
      }
    }
    if (!options.some((o) => o.id === 'coin')) add('coin', 'Gold coin', nearest(coins));
  }
  const selected = options.find((o) => o.id === c.choice),
    dest = selected ?? options[0];
  if (!dest) return;
  // The centre marks the player. Dots show a ten-metre local area.
  const dots: TrailHud['dots'] = [];
  const plot = (points: Point[], kind: 'coin' | 'guard') => {
    for (const p of points) {
      if (range(p) > 100 || range(p) < 0.36) continue;
      const b = bearing(player, p, c.yaw);
      dots.push({x: b.x * 2, y: b.z * 2, kind});
    }
  };
  plot(coins, 'coin');
  plot(guards, 'guard');
  const {angle, distance} = bearing(player, dest.point, c.yaw);
  return {
    searching: dest.id==='cave' && c.cave?.searching,
    x: dest.point.x,
    z: dest.point.z,
    label: dest.label,
    distance,
    angle,
    dots,
    choice: selected?.id ?? 'auto',
    options: options.map(({id, label}) => ({id, label})),
  };
}
