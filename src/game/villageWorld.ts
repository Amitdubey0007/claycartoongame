import {townActor,type TownActor} from './acting.ts';
import * as T from 'three';
import type {WorldArt} from './worldArt.ts';
import type {ExplorerProfile} from './types.ts';

import {MountModel} from './adventureWorld.ts';
import {
  build,
  dragonStage,
  farm,
  feed,
  feedCost,
  Fishing,
  parcel,
  PLANS,
  plots,
  ripeIn,
  supplies,
  takeStar,
  type Plot,
  type Outcome,
  type VillageSave,
} from './village.ts';
import {banner, crownDragon, islandLandmark, landscape, villager, workshop} from './villageArt.ts';
import {batchScenery} from './sceneAssets.ts';
import type {Destination} from './trail.ts';

const point = (x: number, z: number, h = 0) => ({x, z, h});
const lots: Record<Plot, ReturnType<typeof point>> = {
  cottage: point(-86, -6.5),
  mill: point(-79.6, -6.5),
  roost: point(-94, 7),
  smithy: point(-94, -6.5),
};
const gardens = [point(-79, 5), point(-81.25, 5), point(-83.5, 5)];
const dock = point(-88, 4.6),
  nest = point(-94, 2.45),
  chest = point(-78.65, 1.05);
export const SKY = [
  {...point(-106, -5, 5.3), name: 'Honeycloud', theme: 'candy'},
  {...point(-117, 3, 7.7), name: 'Glass Orchard', theme: 'crystal'},
  {...point(-128, -4, 10), name: 'Polar Crown', theme: 'ice'},
] as const;
// Interaction targets sit in front of the walls, never inside a building.
export const stations = [
  {id: 'smithy', label: 'Forge', point: point(lots.smithy.x, -4.1)},
  {id: 'cottage', label: 'Home', point: point(lots.cottage.x, -4.1)},
  {id: 'mill', label: 'Mill', point: point(lots.mill.x, -4.1)},
  {id: 'roost', label: 'Roost', point: point(lots.roost.x, 4.72)},
  {id: 'sunwing', label: 'Dragon', point: point(nest.x + 1.28, nest.z - 0.5)},
  {id: 'pond', label: 'Pond', point: dock},
  {id: 'garden', label: 'Garden', point: gardens[1]},
  {id: 'bridge', label: 'East bridge', point: point(-70, 0)},
];
const distance = (p: {x: number; z: number}, q: {x: number; z: number}) => Math.hypot(p.x - q.x, p.z - q.z);
const near = (p: T.Vector3, q: typeof chest, d = 1.6) => Math.abs(p.y - q.h) < 1.1 && distance(p, q) < d;
export const inVillage = (x: number, z: number) => x < -71.25 && x >= -133 && Math.abs(z) <= 12;
export function villageFloor(x: number, z: number) {
  if (x >= -75.7 && Math.abs(z) < 1.86) return 0;
  if (x >= -98.5 && x < -75.48 && Math.abs(z) < 11.49) return 0;
  return SKY.find((q) => Math.hypot(x - q.x, z - q.z) < 3.65)?.h ?? -5;
}
export function skyFlight(x: number, z: number, bond: number, altitude: number) {
  if (x < -132 || x >= -98.5 || Math.abs(z) > 11.45 || !bond || altitude < 4.8) return false;
  const floor = villageFloor(x, z);
  return floor < 0 || altitude >= floor + 0.85;
}
export type VillageHud = {
  area: string;
  action: string;
  hint: string;
  home: boolean;
  atForge: boolean;
  raid?: string;
  price: number;
  standing: string;
  pet?: string;
};
export function villageName(p: T.Vector3) {
  if (p.x >= -98.5) return 'Hearthvale';
  return SKY.find((q) => distance(p, q) < 3.7)?.name ?? 'Western skies';
}
export class VillageWorld {
  readonly root: T.Group;
  readonly fishing = new Fishing();
  private lots = new Map<Plot, {site: T.Group; building: T.Group; rotor: T.Group}>();
  private saplings: T.Group[] = [];
  private crops: T.Group[] = [];
  private bobber: T.Group;
  private catchLight: T.Group;
  private parcel: T.Group;
  private friend: MountModel;
  private crown: (n: number) => void;
  private townsfolk:(TownActor|undefined)[]=[];
  private villagers: T.Group[] = [];
  private gems: T.Group[] = [];
  constructor(a: WorldArt, parent: T.Group) {
    const root = (this.root = a.group(parent));
    root.name = 'Hearthvale';
    landscape(a, root);
    for (const id of plots) {
      const q = lots[id],
        pad = a.group(root, q.x, 0, q.z);
      if (id === 'roost') pad.rotation.y = Math.PI;
      const site = a.group(pad);
      for (const side of [-1, 1]) {
        for (const z of [-1.32, 1.32]) a.drum(site, 0x895537, side * 1.66, 0.33, z, 0.095, 0.37);
        a.branch(site, 0xdab36b, [side * 1.66, 0.45, -1.32], [side * 1.66, 0.45, 1.32], 0.063);
        a.branch(
          site,
          0x92543e,
          [-0.82, 0.11 + Number(side > 0) * 0.2, 0.11],
          [0.82, 0.11 + Number(side > 0) * 0.2, 0.11],
          0.132,
        );
      }
      banner(a, site, 0, 0, 0xdc7441);
      const {g: building, rotor} = workshop(a, pad, id);
      this.lots.set(id, {site, building, rotor});
    }
    const box = (this.parcel = a.group(root, chest.x, 0, chest.z));
    a.cube(box, 0xe9874c, 0, 0.4, 0, 0.58, 0.4, 0.46);
    for (const side of [-1, 1]) a.cube(box, 0xffe7ac, side * 0.33, 0.42, 0, 0.067, 0.43, 0.475);
    a.gem(box, 0xffc952, 0, 1.32, 0, 0.21, 0.32, 0.21);
    for (const p of gardens) {
      const box = a.group(root, p.x, 0, p.z);
      a.cube(box, 0xb26c47, 0, 0.046, 0, 1, 0.09, 1.52);
      a.cube(box, 0x743d32, 0, 0.12, 0, 0.93, 0.07, 1.45);
      const bush = a.group(box),
        fruit = a.group(box);
      for (const side of [-1, 1])
        for (const z of [-0.9, 0, 0.9]) {
          a.ball(bush, 0x61984f, side * 0.44, 0.4, z, 0.41, 0.45, 0.42);
          a.ball(bush, 0x98c85d, side * 0.5, 0.74, z, 0.2, 0.17, 0.26).rotation.x = 0.3;
          for (const m of [-1, 1]) a.ball(fruit, 0xea4c5c, side * 0.45, 0.69, z + 0.21 * m, 0.186);
        }
      batchScenery(bush, new Set());
      batchScenery(fruit, new Set());
      this.saplings.push(bush);
      this.crops.push(fruit);
    }
    this.bobber = a.group(root, -88, 0.24, 7.2);
    a.ball(this.bobber, 0xea5455, 0, 0, 0, 0.15, 0.24, 0.15);
    a.drum(this.bobber, 0xffebbb, 0, 0.11, 0, 0.14, 0.06);
    this.catchLight = a.group(this.bobber);
    a.ball(this.catchLight, 0xffca3b, 0, 0.12, 0, 0.28);
    a.hoop(this.catchLight, 0xffcb4c, 0, 0, 0, 0.64).rotation.x = Math.PI / 2;
    this.friend = new MountModel(a, root, 'dragon');
    this.crown = crownDragon(a, this.friend.root);
    this.friend.root.position.set(nest.x, 0, nest.z);
    this.friend.root.rotation.y = 1.6;
    for (let i = 0; i < 12; i++) {
      const g = a.group(root, -96 + (i % 6) * 3.27, 0, i < 6 ? -9.14 : 9.32);
      if (i >= 6) g.rotation.y = Math.PI;
      const resident=a.studio?.cast(i%2?'Keeper':'Ranger',g);
      if(resident){
        this.townsfolk[i]=townActor(resident,a.studio?.cast('Hat_'+['forest','lava','candy','crystal','sky','castle','ice','desert','ocean','haunted','prehistoric','space'][i],g));
      }else villager(a, g, [0xc46448, 0x368788, 0xd2a23b, 0x966493][i % 4]);
      this.villagers.push(g);
    }
    for (const [i, q] of SKY.entries()) {
      const island = a.group(root, q.x, q.h, q.z);
      a.environment.terrain(island, {x: 0, z: 0, r: 3.75, rz: 3.75, h: 0}, q.theme, 612 + i);
      islandLandmark(a, island, i);
      const color = [0xffba50, 0x75dce4, 0xa5a7ff][i];
      for (let j = 0; j < 12; j++) {
        const t = (j * Math.PI) / 6,
          x = 3.18 * Math.cos(t),
          z = 3.18 * Math.sin(t);
        if (i === 0) a.ball(island, j % 2 ? 0xff9fb7 : 0xffefaf, x, 0.19, z, 0.36, 0.32, 0.36);
        else a.gem(island, j % 2 ? color : 0xcaffff, x, 0.17, z, 0.24, 0.32 + 0.16 * (j % 3), 0.24);
      }
      a.drum(island, 0x634673, 0, 0.13, 0, 0.88, 0.16);
      a.hoop(island, color, 0, 0.3, 0, 0.72).rotation.x = Math.PI / 2;
      const gem = a.group(island, 0, 1, 0);
      a.gem(gem, color, 0, 0, 0, 0.39, 0.74, 0.39);
      a.hoop(gem, 0xffcd5c, 0, 0, 0, 0.78).rotation.x = 0.76;
      this.gems.push(gem);
      batchScenery(island, new Set([gem]));
    }
    root.visible = false;
  }
  blocked(s: VillageSave, x: number, z: number, y: number, r = 0.27) {
    if (x < -98.5) return SKY.some((q) => Math.hypot(x - q.x, z - q.z + 2.65) < 0.52 + r && y < q.h + 3.6);
    if (y < 1.3 && ((x + 88) / 3.05) ** 2 + ((z - 7.4) / 2.27) ** 2 < 1) return true;
    if (y < 1.45 && Math.hypot(x - nest.x, z - nest.z) < 0.72 + r) return true;
    if (!s.parcel && y < 0.84 && Math.hypot(x - chest.x, z - chest.z) < 0.58 + r) return true;
    return s.buildings.some(
      (id) => Math.abs(x - lots[id].x) < 1.91 + r && Math.abs(z - lots[id].z) < 1.57 + r && y < 4.12,
    );
  }
  tick(p: T.Vector3, s: VillageSave, t: number, now: number, mounted: boolean) {
    this.root.visible = p.x < -49 && Math.abs(p.z) < 34;
    if (!this.root.visible || mounted || !near(p, dock, 2)) this.fishing.bite = 0;
    if (!this.root.visible) return;
    this.parcel.visible = !s.parcel;
    this.parcel.position.y = 0.08 + 0.07 * Math.sin(t * 3);
    for (const [id, o] of this.lots) {
      o.site.visible = !s.buildings.includes(id);
      o.building.visible = !o.site.visible;
      if (id === 'mill') o.rotor.rotation.z = t * 0.92;
    }
    s.seeds.forEach((seed, i) => {
      this.saplings[i].visible = !!seed;
      this.saplings[i].scale.y = 1 - ripeIn(seed, now) / 50;
      this.crops[i].visible = !!seed && ripeIn(seed, now) === 0;
    });
    this.bobber.visible = this.fishing.phase(t) !== 'cast';
    this.catchLight.visible = this.fishing.phase(t) === 'reel';
    this.bobber.position.y = 0.32 + Math.sin(t * (this.catchLight.visible ? 15 : 4)) * 0.085;
    this.friend.root.visible = !mounted;
    this.friend.root.scale.setScalar(0.58 + dragonStage(s.bond) * 0.135);
    this.crown(dragonStage(s.bond));
    this.friend.tick(t, 0.2, false);
    this.villagers.forEach((v, i) => {
      v.visible = i < s.rescued.length;
      if(v.visible)this.townsfolk[i]?.pose(t+i*1.31,v.position.distanceToSquared(p)<12);
    });
    this.gems.forEach((g, i) => {
      g.visible = !s.stars.includes(i);
      g.rotation.y = t * 1.7;
      g.position.y = 1.15 + 0.12 * Math.sin(t * 3);
    });
  }
  destination(s: VillageSave, p: T.Vector3): Destination {
    if (p.x >= -71.25) return {label: 'West bridge', point: point(-72, 0)};
    if (!s.parcel) return {label: 'Village supplies', point: chest};
    if (!s.buildings.includes('cottage')) return {label: 'Build cottage', point: point(-86, -4.25)};
    return {label: 'Hearthvale', point: point(-86, -3.92)};
  }
  sky(s: VillageSave, p: T.Vector3): Destination | undefined {
    const i = SKY.findIndex((_, i) => !s.stars.includes(i));
    if (i < 0) return;
    if (p.x >= -71.25) return {label: 'Sky trail · west bridge', point: point(-72, 0)};
    return dragonStage(s.bond) > i
      ? {label: SKY[i].name, point: SKY[i]}
      : {label: 'Raise Sunwing', point: nest};
  }
  // The same resolver drives the button and the action. It never mutates the save while drawing the HUD.
  prompt(profile: ExplorerProfile, p: T.Vector3, t: number, now: number) {
    const s = profile.village;
    const action = (title: string, hint: string, run: () => Outcome) => ({title, hint, run, forge: false});
    if (!s.parcel && near(p, chest, 1.9))
      return action('Take welcome parcel', 'Cottage supplies', () => parcel(profile));
    if (near(p, dock, 1.83)) {
      const phase = this.fishing.phase(t);
      return action(
        phase === 'cast' ? 'Cast fishing line' : phase === 'wait' ? 'Wait for gold…' : 'Reel in!',
        phase === 'cast' ? 'Catch a honeyfin for Sunwing.' : 'Press when the bobber turns gold.',
        () => this.fishing.act(s, t),
      );
    }
    const plot = gardens.findIndex((q) => near(p, q, 1.46));
    if (plot >= 0) {
      const seed = s.seeds[plot],
        wait = ripeIn(seed, now);
      return action(
        !seed ? 'Plant sunberries' : wait ? 'Growing · ' + wait + 's' : 'Harvest berries',
        'Garden bed ' + (plot + 1) + '/3',
        () => farm(profile, plot, now),
      );
    }
    if (near(p, nest, 1.96))
      return action(s.bond ? 'Feed Sunwing' : 'Tame Sunwing', feedCost(s), () => feed(profile));
    for (const id of plots) {
      const q = lots[id],
        dz = (p.z - q.z) * (id === 'roost' ? -1 : 1);
      if (Math.abs(p.y) > 1 || Math.abs(p.x - q.x) > 1.96 || dz < 1.84 || dz > 3.62) continue;
      if (!s.buildings.includes(id))
        return action('Build ' + PLANS[id].name, supplies(id), () => build(profile, id));
      if (id === 'cottage')
        return action('Rest at home', 'Restore your hearts.', () => ({
          ok: true,
          heal: true,
          message: 'Rested at the cottage.',
        }));
      if (id === 'smithy')
        return {
          ...action('Use star forge', 'Shape your legendary finds.', () => ({ok: true, message: 'Star forge'})),
          forge: true,
        };
    }
    const i = SKY.findIndex((q) => near(p, q, 1.85));
    if (i >= 0 && !s.stars.includes(i))
      return action('Take sky fragment', SKY[i].name, () => takeStar(profile, i));
  }
}
