import * as T from 'three';
import {BIOME_ART, type Biome, type WorldArt} from './worldArt.ts';
import {batchScenery} from './sceneAssets.ts';
import {caveLocal, type ExpeditionPlan} from './exploration.ts';

const gold = 0xffc258;
const stone = (color: number, light: number) =>
  new T.Color(color).lerp(new T.Color(0x473956), 0.42).multiplyScalar(light).getHex();

/** The roof and doorway lintel lift away indoors. All four walls remain
 * visible, with headroom for the camera when the hero approaches a wall. */
export class CaveShell {
  readonly arch: T.Group;
  readonly roof: T.Group;
  private front: T.Group;
  private lintel: T.Group;
  private rear: T.Group;
  private left: T.Group;
  private right: T.Group;
  readonly chest: T.Group;
  private threshold: T.Group;
  private lid: T.Group;
  private loot: T.Group;
  private sparkle: T.Group;
  constructor(a: WorldArt, parent: T.Group, p: ExpeditionPlan, theme: Biome) {
    const root = a.group(parent, p.cave.x, p.cave.h, p.cave.z);
    root.rotation.y = p.angle;
    const {
      colors: [base, accent, detail, light, trim],
      ground,
    } = BIOME_ART[theme];
    const rock = stone(base, 0.82),
      shadow = stone(ground, 0.65),
      mid = stone(base, 1.23);
    const lantern = a.mat(0xffd173);
    lantern.emissive.setHex(0xffa224);
    lantern.emissiveIntensity = 1.35;
    const floor = a.group(root);
    this.left = a.group(root);
    this.right = a.group(root);
    this.rear = a.group(root);
    this.roof = a.group(root);
    this.front = a.group(root);
    this.lintel = a.group(root);
    this.arch = a.group(this.lintel, 0, 0, -1.04);
    this.arch.scale.set(1.17, 1.18, 1);
    a.cube(floor, shadow, 0, -0.09, 0.87, 4.46, 0.13, 3.84);
    a.cube(floor, shadow, 0, -0.075, -2.98, 1.6, 0.1, 0.76);
    for (let i = 0; i < 4; i++) {
      const z = i * 0.83 - 3.23;
      a.ball(floor, i % 2 ? mid : rock, Math.sin(i * 3.7) * 0.25, 0.045, z, 0.65, 0.042, 0.33).rotation.y =
        Math.sin(i) * 0.2;
    }
    for (const s of [-1, 1]) {
      const wall = s < 0 ? this.left : this.right;
      wall.position.set(4.32 * s, 0, 0.88);
      wall.rotation.y = (s * Math.PI) / 2;
      const shoulder = a.group(this.front, s * 3.4, 0, -2.62);
      a.cube(shoulder, rock, 0, 1.48, 0, 1.22, 1.55, 0.56);
      for (let j = 0; j < 3; j++) {
        a.ball(shoulder, j === 1 ? rock : mid, s * (0.32 - j * 0.22), 0.55 + j * 1.06, -0.14, 1.16, 0.83, 0.66);
        a.gem(
          shoulder,
          j === 1 ? accent : detail,
          (j - 1) * 0.25,
          0.35 + 0.15 * j,
          -0.72,
          0.16,
          0.36 + 0.13 * j,
          0.15,
        ).rotation.z = (1 - j) * 0.34;
      }
      // Interior jambs frame the passage even with the overhead arch lifted.
      const jamb = a.group(this.front, s * 1.91, 0, -2.62);
      for (let row = 0; row < 4; row++)
        a.cube(jamb, row % 2 ? mid : rock, 0, .37 + row * .72, 0, .46, .39, .59);
      a.gem(jamb, 0xffd173, 0, 1.85, .59, .16, .29, .10);
      // Stone footings join the wall to the floor.
      for (let j = 0; j < 8; j++) a.ball(floor, rock, s * 4.21, 0.09, -2.55 + j * 1.02, 0.56, 0.24, 0.74);
    }
    this.rear.position.z = 4.63;
    for (const [index, wall] of [this.left, this.right, this.rear].entries()) {
      const width = index === 2 ? 4.48 : 3.69;
      a.cube(wall, shadow, 0, 1.52, 0, width, 1.6, 0.49);
      for (let j = 0; j < 6; j++) {
        const x = ((j - 2.5) * width) / 3;
        for (let k = 0; k < 3; k++) {
          a.ball(
            wall,
            (j + k) % 3 ? rock : mid,
            x + 0.11 * Math.sin(k * 3 + j),
            0.48 + k * 1.16,
            0,
            width * 0.245,
            0.93,
            0.66,
          ).rotation.z = Math.sin(j + k) * 0.21;
        }
        a.ball(wall, mid, x, 0.24, -0.43, 0.54, 0.36, 0.4);
        if (j % 2 === 0) {
          const cluster = a.group(wall, x, 0.22, -0.58);
          if (theme === 'forest' || theme === 'haunted') {
            a.mushroom(cluster, trim, -0.16, 0, 0.57);
            a.mushroom(cluster, accent, 0.2, 0.07, 0.33);
          } else if (theme === 'candy' || theme === 'sky') {
            for (let k = 0; k < 3; k++)
              a.ball(
                cluster,
                k === 1 ? trim : light,
                0.28 * (k - 1),
                k === 1 ? 0.49 : 0.26,
                0,
                0.28,
                0.29,
                0.22,
              );
          } else if (theme === 'castle' || theme === 'desert') {
            a.cube(cluster, detail, 0, 1.22, 0, 0.35, 0.77, 0.09);
            a.gem(cluster, gold, 0, 1.22, -0.11, 0.23, 0.46, 0.1);
          } else if (theme === 'ocean' || theme === 'prehistoric') {
            for (const side of [-1, 1])
              a.tube(
                cluster,
                theme === 'ocean' ? accent : light,
                [
                  [0, 0, 0],
                  [0.28 * side, 0.55, 0],
                  [0.31 * side, 0.9, -0.1],
                ],
                [0.14, 0.1, 0.04],
              );
          } else {
            for (let k = -1; k <= 1; k++)
              a.gem(cluster, k ? accent : trim, k * 0.21, 0.38, 0, 0.19, k ? 0.42 : 0.77, 0.18).rotation.z =
                -k * 0.37;
          }
        }
      }
      for (const side of [-1, 1]) {
        const lamp = a.group(wall, side * width * 0.57, 1.7, -0.69);
        a.branch(lamp, rock, [0, 0.52, 0.38], [0, 0.4, 0], 0.065);
        a.ball(lamp, lantern, 0, 0.09, 0, 0.18, 0.29, 0.18);
        for (const y of [-0.16, 0.34]) a.drum(lamp, 0x613e44, 0, y, 0, 0.2, 0.067);
      }
    }
    for (let j = 0; j < 7; j++) {
      const t = (j * Math.PI) / 6;
      a.ball(
        this.arch,
        j % 2 ? mid : rock,
        Math.cos(t) * 1.86,
        1.18 + Math.sin(t) * 1.37,
        -1.6,
        0.69,
        0.8,
        0.6,
      );
    }
    a.cube(this.roof, rock, 0, 3.32, 0.94, 4.34, 0.54, 3.72);
    const crown =
      theme === 'forest' || theme === 'prehistoric' ? detail : theme === 'ice' || theme === 'sky' ? light : mid;
    for (let j = -3; j <= 3; j++) {
      const x = j * 1.32,
        fall = 0.14 * Math.abs(j) ** 1.48;
      a.ball(this.roof, j % 2 ? rock : mid, x, 3.94 - fall, -2.27, 1.14, 0.96, 0.98);
      a.ball(this.roof, crown, x, 4.32 - fall, -2.31, 1.17, 0.82, 0.99);
      if (theme === 'forest' || theme === 'prehistoric') {
        a.ball(this.roof, detail, x + 0.25, 4.1 - fall, -3.09, 0.44, 0.41, 0.37);
        if (j % 2 !== 0) {
          a.tube(
            this.lintel,
            detail,
            [
              [x, 3.98 - fall, -3.21],
              [x - 0.18, 3.41 - fall, -3.42],
              [x + 0.01, 2.75 - fall, -3.36],
            ],
            [0.085, 0.067, 0.04],
          );
          for (let k = 0; k < 3; k++)
            a.ball(
              this.lintel,
              detail,
              x + (k % 2 ? 0.04 : -0.23),
              3.45 - 0.26 * k - fall,
              -3.45,
              0.155,
              0.23,
              0.065,
            ).rotation.z = k % 2 ? -0.5 : 0.5;
        }
      }
    }
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 2.19,
          z = 1.2 + (j - 1) * 2.17;
        const crest = 0.92 - 0.085 * x * x - 0.08 * (z - 1) ** 2;
        a.ball(
          this.roof,
          (j + k) % 3 ? mid : rock,
          x,
          3.64 + crest,
          z,
          1.64,
          1.04 + 0.23 * Math.sin(x + z),
          1.64,
        );
        if (theme === 'forest' || theme === 'prehistoric' || theme === 'ice' || theme === 'sky') {
          a.ball(
            this.roof,
            theme === 'ice' || theme === 'sky' ? light : detail,
            x,
            4.13 + crest,
            z,
            1.52,
            0.78,
            1.33,
          );
        } else if (j === 1) {
          a.gem(this.roof, accent, x, 4.36, z, 0.38, 0.84, 0.4).rotation.z = -x * 0.12;
        }
      }
    // Leave a glowing threshold when the camera cuts away the front wall.
    const threshold = a.group(root, 0, 0.12, -2.88);
    this.threshold = threshold;
    for (const side of [-1, 1]) {
      a.drum(threshold, rock, side * 1.29, .16, 0, .21, .24);
      a.ball(threshold, lantern, side * 1.29, .46, 0, .15, .21, .15);
      for (const z of [0, .42])
        a.branch(threshold, lantern, [0, 0, z - .22], [side * .36, 0, z + .03], .055);
    }
    // Press a compass rose and asymmetric stone inlays into the clay floor.
    const emblem = a.group(floor, 0, 0.055, 0.62);
    a.hoop(emblem, mid, 0, 0, 0, 1.22, 1.22, 0.1).rotation.x = Math.PI / 2;
    for (let j = 0; j < 8; j++) {
      const spoke = a.group(emblem);
      spoke.rotation.y = (j * Math.PI) / 4;
      a.gem(spoke, j % 2 ? mid : trim, 0, 0.01, 0.71, 0.13, 0.023, j % 2 ? 0.2 : 0.38);
      a.ball(spoke, gold, 0, 0.019, 1.215, 0.054, 0.026, 0.054);
    }
    for (let j = 0; j < 19; j++) {
      const x = (1.59 + 0.72 * Math.cos(j * 4.29) + 0.8) * (j % 2 ? -1 : 1);
      a.ball(
        floor,
        j % 4 ? rock : mid,
        x,
        0.042,
        1.11 + Math.sin(j * 2.13) * 2.5,
        0.1 + 0.1 * Math.cos(j) ** 2,
        0.028,
        0.106,
      ).rotation.y = j;
    }
    const loc = caveLocal(p, p.chest.x, p.chest.z);
    const chest = this.chest = a.group(floor, loc.u, 0.08, loc.v);
    a.drum(chest, rock, 0, 0.01, 0, 1, 0.066, 0.87);
    a.hoop(chest, gold, 0, 0.084, 0, 0.85, 0.72, 0.32).rotation.x = Math.PI / 2;
    a.cube(chest, 0x9d4540, 0, 0.36, 0, 0.64, 0.28, 0.41);
    a.cube(chest, 0x4b2a3b, 0, 0.64, 0, 0.61, 0.046, 0.38);
    this.lid = a.group(chest, 0, 0.66, 0.38);
    a.cube(this.lid, 0xba5142, 0, 0.13, -0.38, 0.65, 0.15, 0.425);
    for (const s of [-1, 1]) {
      a.cube(chest, gold, s * 0.43, 0.36, 0, 0.069, 0.28, 0.426);
      a.cube(this.lid, gold, s * 0.43, 0.13, -0.38, 0.069, 0.16, 0.44);
    }
    a.cube(this.lid, gold, 0, 0.016, -0.823, 0.145, 0.15, 0.04);
    a.gem(this.lid, 0x513441, 0, 0.014, -0.876, 0.056, 0.074, 0.04);
    this.loot = a.group(chest, 0, 0.7, 0);
    for (let j = -2; j <= 2; j++) a.drum(this.loot, gold, j * 0.195, 0.025, -0.15, 0.123, 0.073);
    a.gem(this.loot, accent, 0, 0.16, 0.07, 0.24, 0.29, 0.18);
    this.sparkle = a.group(root, loc.u, 1.62, loc.v);
    a.gem(this.sparkle, gold, 0, 0, 0, 0.18, 0.31, 0.18);
    batchScenery(floor, new Set([chest]));
    for (const section of [this.left, this.right, this.rear, this.roof]) batchScenery(section, new Set());
    this.threshold.visible = false;
    this.treasure(false, false, 0);
  }
  finishEntrance() {
    batchScenery(this.front, new Set());
    batchScenery(this.lintel, new Set());
  }
  treasure(ready: boolean, opened: boolean, time: number) {
    this.lid.rotation.x = opened ? 1.93 : 0;
    this.loot.visible = opened;
    this.sparkle.visible = ready && !opened;
    this.sparkle.position.y = 1.62 + Math.sin(time * 4) * 0.1;
    this.sparkle.rotation.y = time * 2;
  }
  cut(inside: boolean, relativeYaw: number, u=0, v=0) {
    this.threshold.visible = inside;
    this.roof.visible = this.lintel.visible = !inside;
    // Only lower the portion facing the lens as the player gets close.
    // Smooth spatial blending avoids a disappearing wall on diagonal views.
    const x=Math.sin(relativeYaw),z=Math.cos(relativeYaw);
    const height=(facing:number,gap:number)=>{
      if(!inside)return 1;
      const near=1-T.MathUtils.smoothstep(gap,0,2.55);
      return 1-.66*near*T.MathUtils.smoothstep(facing,0,.62);
    };
    this.left.scale.y=height(-x,3.7+u);
    this.right.scale.y=height(x,3.7-u);
    this.rear.scale.y=height(z,4.0-v);
    this.front.scale.y=height(-z,2.05+v);
  }
}
