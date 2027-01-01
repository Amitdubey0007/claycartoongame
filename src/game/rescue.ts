import * as T from 'three';
import type {WorldArt} from './worldArt.ts';
import type {ExplorerProfile} from './types.ts';
import type {WorldEnemy} from './stageTypes.ts';
import type {RegionPlan} from './overworld.ts';
import {sitePicker} from './sitePlacement.ts';
import type {Point} from './exploration.ts';
import {villager} from './villageArt.ts';
import {rescue} from './village.ts';
import {batchScenery} from './sceneAssets.ts';

const names = [
  'Piper',
  'Nim',
  'Geode',
  'Nova',
  'Bram',
  'Maple',
  'Dune',
  'Coal',
  'Fern',
  'Bonbon',
  'Pearl',
  'Lumi',
];
export function raidLayout(
  plan: RegionPlan,
  blocked: (x: number, z: number, h: number) => boolean,
  reserved: Point[],
) {
  const pick = sitePicker(plan, blocked, reserved, 2.3, 2, 0.78);
  const i = plan.row * 4 + plan.col;
  const cage = pick(i % 2 ? 7 : -6, 6 + (i % 3) * 2);
  const x = cage.x - plan.x,
    z = cage.z - plan.z;
  return {cage, posts: [pick(x - 2, z - 2), pick(x + 2, z - 2), pick(x, z + 3)], name: names[i]};
}

/** The two new invaders share the normal chase, line-of-sight and strike loop.
 * Their wave roster stays separate from permanent guard reward indices. */
import {townActor,type TownActor} from './acting.ts';
export class RescueCamp {
  private captiveActor?:TownActor;
  readonly root: T.Group;
  readonly enemies: WorldEnemy[] = [];
  private prisoner: T.Group;
  private flare: T.Group;
  private portal: T.Group[] = [];
  private start = 0;
  private wave = 0;
  private waiting = 0;
  private safe = false;
  constructor(
    a: WorldArt,
    parent: T.Group,
    readonly region: RegionPlan,
    readonly layout: ReturnType<typeof raidLayout>,
  ) {
    const {cage, posts} = layout;
    this.root = a.group(parent);
    const g = a.group(this.root, cage.x, cage.h, cage.z);
    this.prisoner = a.group(g);
    const captive=a.studio?.cast('Keeper',this.prisoner);
    if(captive)this.captiveActor=townActor(captive,a.studio?.cast('Hat_'+region.theme,this.prisoner));
    else villager(a, this.prisoner, [0xffa04a, 0xa77dda, 0x67b7ac][region.col % 3]);
    for (let i = 0; i < 7; i++) {
      const t = (i * Math.PI * 2) / 7;
      a.drum(g, 0x69536b, 0.7 * Math.cos(t), 0.92, 0.7 * Math.sin(t), 0.046, 0.92);
    }
    for (const y of [0.09, 1.83]) a.drum(g, 0x7c4851, 0, y, 0, 0.81, 0.1);
    a.gem(g, 0xffbd50, 0, 0.9, 0.75, 0.17, 0.2, 0.07);
    this.flare = a.group(g, 0, 2.4, 0);
    a.cube(this.flare, 0xf54c42, 0, 0.16, 0, 0.089, 0.27, 0.089);
    a.ball(this.flare, 0xffaf36, 0, -0.24, 0, 0.108);
    batchScenery(g, new Set([this.prisoner, this.flare]));
    for (const p of posts) {
      const ring = a.group(this.root, p.x, p.h + 0.08, p.z);
      a.hoop(ring, 0xff7044, 0, 0, 0, 0.83).rotation.x = Math.PI / 2;
      ring.visible = false;
      this.portal.push(ring);
    }
    for (let i = 0; i < 2; i++) {
      const g = a.group(this.root),
        b = a.group(g);
      const color = i ? 0x9654a0 : 0xbc4141;
      a.shadow(g, 0, 0, 0.84, 0.65);
      if(!a.studio?.cast(i?'Hexer':'Raider',b)){
      a.ball(b, color, 0, 0.48, 0, 0.46, 0.46, 0.41);
      a.ball(b, 0x463044, 0, 1, 0, 0.49, 0.44, 0.44);
      a.ball(b, color, 0, 1.27, -0.025, 0.56, 0.235, 0.51);
      for (const side of [-1, 1]) {
        a.gem(b, 0xffe5a4, side * 0.39, 1.49, 0, 0.126, 0.32, 0.15).rotation.z = -side * 0.48;
        a.ball(b, 0xffca5c, side * 0.18, 1, 0.412, 0.107, 0.055, 0.04).rotation.z = side * 0.32;
        a.ball(b, 0xffac71, side * 0.45, 0.57, 0.13, 0.16, 0.23, 0.16);
        a.ball(b, 0x503b52, side * 0.23, 0.13, 0.04, 0.23, 0.156, 0.3);
      }
      a.gem(b, 0xffc858, 0, 0.54, 0.415, 0.131, 0.187, 0.056);
      }
      if (i) {
        a.drum(b, 0x895441, 0.59, 0.67, 0.34, 0.05, 0.69);
        a.gem(b, 0x78e8f5, 0.59, 1.39, 0.34, 0.18, 0.28, 0.18);
      } else a.cube(b, 0x87634f, 0.47, 0.7, 0.23, 0.066, 0.46, 0.062).rotation.z = -0.32;
      const warning = a.hoop(g, 0xfa5939, 0, 0.07, 0, 1.34);
      warning.rotation.x = Math.PI / 2;
      warning.visible = g.visible = false;
      this.enemies.push({
        g,
        b,
        warning,
        x: 0,
        z: 0,
        h: 0,
        hp: 2,
        alive: false,
        cool: 0,
        t: 0,
        region: region.theme,
        role: i ? 'caster' : 'scout',
      });
    }
  }
  reset(p: ExplorerProfile) {
    this.start = 0;
    this.waiting = this.wave = 0;
    this.safe = false;
    this.root.visible = !p.village.rescued.includes(this.region.theme);
    this.portal.forEach((g) => (g.visible = false));
    for (const e of this.enemies) {
      e.g.visible = e.alive = false;
      e.deathAnimation = 0;
    }
  }
  get active() {
    return this.root.visible && this.wave > 0 && !this.safe;
  }
  get target() {
    if (!this.root.visible) return;
    const foe = this.enemies.find((e) => e.alive);
    return {
      label: this.safe
        ? 'Free ' + this.layout.name
        : this.active
          ? 'Invasion ' + this.wave + '/2'
          : 'Rescue ' + this.layout.name,
      point: foe?.g.position ?? this.layout.cage,
    };
  }
  get status() {
    if (!this.root.visible) return;
    if (this.safe) return 'Free ' + this.layout.name + ' at the cage.';
    if (this.active)
      return (
        'Invasion ' +
        this.wave +
        '/2 · ' +
        (this.waiting
          ? 'Step away from the rings'
          : this.enemies.filter((e) => e.alive).length + ' raiders left')
      );
  }
  near(p: T.Vector3) {
    const q = this.layout.cage;
    return this.root.visible && Math.hypot(q.x - p.x, q.z - p.z) < 1.67 && Math.abs(p.y - q.h) < 1.25;
  }
  blocks(x: number, z: number, y: number, r = 0.27) {
    const q = this.layout.cage;
    return this.root.visible && Math.hypot(x - q.x, z - q.z) < 0.78 + r && y < q.h + 1.97;
  }
  unsafeCheckpoint(x: number, z: number) {
    const {cage, posts} = this.layout;
    const nearby = (p: {x: number; z: number}) => Math.hypot(p.x - x, p.z - z) < 3;
    return (
      this.root.visible &&
      (nearby(cage) || posts.some(nearby) || this.enemies.some((e) => e.alive && nearby(e.g.position)))
    );
  }
  canFree(pos: T.Vector3) {
    return this.safe && this.near(pos);
  }
  release(p: ExplorerProfile, pos: T.Vector3) {
    if (!this.near(pos) || !this.safe) return;
    this.root.visible = false;
    return rescue(p, this.region.theme);
  }
  tick(pos: T.Vector3, t: number, quiet: boolean, clean: (e: WorldEnemy) => void) {
    if (!this.root.visible) return;
    const {cage, posts} = this.layout;
    this.flare.position.y = 2.45 + Math.sin(t * 4) * 0.12;
    this.captiveActor?.pose(t,true);
    this.prisoner.rotation.y = Math.atan2(pos.x - cage.x, pos.z - cage.z);
    if (quiet || this.safe) return;
    if (!this.waiting) {
      if (!this.wave) {
        if (!this.start) this.start = t + 55 + this.region.col * 6;
        if (t < this.start && Math.hypot(pos.x - cage.x, pos.z - cage.z) > 5.5) return;
      } else {
        if (this.enemies.some((e) => e.alive || e.deathAnimation)) return;
        if (this.wave === 2) {
          this.safe = true;
          return this.status;
        }
      }
      this.wave++;
      this.waiting = t + 2.2;
      this.portal.forEach((o, i) => (o.visible = this.wave === 1 ? i !== 2 : i !== 0));
      return 'Invasion! Protect ' + this.layout.name + ' · Wave ' + this.wave + '/2';
    }
    this.portal.forEach((o) => o.scale.setScalar(1 + 0.15 * Math.sin(t * 8)));
    if (t < this.waiting) return;
    this.waiting = 0;
    // An alternative spawn is available if the player stands on a portal.
    const points = posts
      .filter((q) => Math.hypot(pos.x - q.x, pos.z - q.z) > 1.08)
      .sort(
        (u, v) => Number(this.portal[posts.indexOf(v)].visible) - Number(this.portal[posts.indexOf(u)].visible),
      );
    this.portal.forEach((o) => (o.visible = false));
    this.enemies.forEach((e, i) => {
      const q = points[i];
      clean(e);
      e.g.position.set(q.x, q.h, q.z);
      e.x = q.x;
      e.z = q.z;
      e.h = q.h;
      e.maxHP = e.hp = 1 + this.wave + (i === 0 ? 1 : 0);
      e.role = i ? 'caster' : this.wave === 2 ? 'shield' : 'scout';
      e.b.scale.setScalar(1);
      e.g.visible = e.alive = true;
      e.attackPhase = undefined;
      e.cool = e.t = 0;
      e.deathAnimation = 0;
      if (e.warning) e.warning.visible = false;
    });
  }
}
