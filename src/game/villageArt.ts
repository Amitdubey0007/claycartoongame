import * as T from 'three';
import type {WorldArt} from './worldArt.ts';
import type {Plot} from './village.ts';
import {batchScenery} from './sceneAssets.ts';

const timber = 0x784735,
  oak = 0xb87448,
  honey = 0xffc452,
  mint = 0x69c5ab,
  cream = 0xffedc0,
  ink = 0x352a40;
const tiles = {cottage: 0xe15d3b, mill: 0x398d83, smithy: 0x674e83, roost: 0x4188aa};

export function workshop(a: WorldArt, parent: T.Group, id: Plot) {
  const g = a.group(parent),
    roof = tiles[id],
    stone = id === 'smithy' ? 0xb59e99 : 0xffd590;
  a.shadow(g, 0, 0, 2.2, 1.7);
  a.cube(g, timber, 0, 0.18, 0, 1.91, 0.21, 1.55);
  a.cube(g, stone, 0, 1.28, 0, 1.78, 1.16, 1.39);
  for (const side of [-1, 1]) {
    a.cube(g, timber, side * 1.6, 1.28, 1.35, 0.1, 1.22, 0.12);
    a.cube(g, roof, side * 0.95, 2.95, 0, 1.32, 0.21, 1.7).rotation.z = -side * 0.56;
    a.cube(g, oak, side * 0.95, 2.88, 1.64, 1.33, 0.1, 0.12).rotation.z = -side * 0.56;
    for (let i = -2; i <= 2; i++) a.ball(g, roof, side * 1.99, 2.3, i * 0.71, 0.24, 0.22, 0.42);
    a.hoop(g, timber, side * 1.06, 1.43, 1.4, 0.35);
    a.ball(g, 0x83cdd6, side * 1.06, 1.43, 1.4, 0.33, 0.33, 0.06);
    a.cube(g, cream, side * 1.06, 1.43, 1.49, 0.32, 0.03, 0.03);
    a.cube(g, cream, side * 1.06, 1.43, 1.49, 0.03, 0.32, 0.03);
    a.cube(g, oak, side * 1.05, 0.96, 1.5, 0.41, 0.12, 0.16);
    for (let j = -1; j <= 1; j++)
      a.ball(g, j ? mint : honey, side * 1.05 + j * 0.22, 1.13, 1.55, 0.14, 0.14, 0.12);
  }
  a.cube(g, stone, 0, 2.44, 0, 0.86, 0.82, 1.35).rotation.z = 0.785;
  a.cube(g, timber, 0, 0.79, 1.42, 0.55, 0.81, 0.09);
  a.ball(g, timber, 0, 1.47, 1.42, 0.55, 0.51, 0.1);
  for (let i = -2; i <= 2; i++) a.cube(g, oak, i * 0.174, 0.84, 1.52, 0.075, 0.81 - 0.046 * i * i, 0.034);
  a.ball(g, honey, 0.28, 0.84, 1.6, 0.091);
  a.cube(g, stone, 0, 0.065, 1.67, 0.72, 0.09, 0.32);
  a.cube(g, timber, -1.05, 3.42, -0.72, 0.32, 0.58, 0.32);
  a.cube(g, oak, -1.05, 3.99, -0.72, 0.4, 0.14, 0.4);
  a.drum(g, ink, -1.05, 4.135, -0.72, 0.24, 0.025);
  const rotor = a.group(g, 0, 2.8, 1.85);
  if (id === 'mill') {
    for (let i = 0; i < 4; i++) {
      const sail = a.group(rotor);
      sail.rotation.z = (i * Math.PI) / 2;
      a.cube(sail, timber, 0, 0.94, 0, 0.06, 1.13, 0.07);
      a.cube(sail, cream, 0.18, 1.33, 0, 0.19, 0.62, 0.05);
      for (let j = 0; j < 3; j++) a.cube(sail, roof, 0.18, 0.88 + j * 0.47, 0.065, 0.19, 0.042, 0.026);
    }
    a.ball(rotor, honey, 0, 0, 0.13, 0.23);
  } else if (id === 'smithy') {
    a.cube(g, ink, 0, 2.69, 1.47, 0.44, 0.15, 0.11).rotation.z = -0.52;
    a.cube(g, honey, 0.08, 2.49, 1.52, 0.062, 0.41, 0.07).rotation.z = -0.52;
  } else if (id === 'roost') {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++)
        a.ball(g, mint, side * (0.25 + i * 0.14), 2.38 + i * 0.13, 1.49, 0.35, 0.1, 0.11).rotation.z =
          side * 0.48;
    a.gem(g, honey, 0, 2.43, 1.66, 0.23, 0.41, 0.11);
  } else {
    a.hoop(g, roof, 0, 2.63, 1.46, 0.37);
    a.gem(g, honey, 0, 2.63, 1.46, 0.19, 0.3, 0.08);
  }
  batchScenery(g, new Set([rotor]));
  return {g, rotor};
}

export function villager(a: WorldArt, g: T.Group, color: number) {
  a.ball(g, color, 0, 0.62, 0, 0.36, 0.42, 0.32);
  a.ball(g, 0xffce94, 0, 1.15, 0, 0.42, 0.39, 0.39);
  a.ball(g, color, 0, 1.42, -0.05, 0.48, 0.23, 0.46);
  a.ball(g, cream, 0, 1.58, -0.17, 0.12);
  for (const s of [-1, 1]) {
    a.ball(g, timber, s * 0.18, 0.17, 0.06, 0.16, 0.16, 0.23);
    a.ball(g, 0xffc189, s * 0.35, 0.59, 0, 0.12, 0.19, 0.13);
    a.ball(g, ink, s * 0.155, 1.17, 0.357, 0.044, 0.065, 0.036);
    a.ball(g, 0xef886b, s * 0.25, 1.06, 0.31, 0.065, 0.035, 0.03);
  }
  a.ball(g, ink, 0, 1, 0.373, 0.079, 0.023, 0.024);
}
export function banner(a: WorldArt, parent: T.Group, x: number, z: number, color: number) {
  const g = a.group(parent, x, 0, z);
  a.drum(g, timber, 0, 1.07, 0, 0.07, 1.14);
  a.ball(g, honey, 0, 2.22, 0, 0.127);
  a.cube(g, color, 0.47, 1.72, 0, 0.47, 0.34, 0.048);
  a.gem(g, cream, 0.49, 1.73, 0, 0.14, 0.21, 0.076);
  return g;
}
export function landscape(a: WorldArt, parent: T.Group) {
  const g = a.group(parent);
  a.environment.terrain(g, {x: -87, h: 0, z: 0, r: 11.6, rz: 11.6, shape: 'box'}, 'forest', 601);
  for (let i = 0; i < 12; i++) {
    const x = -76.1 + i * 0.4;
    a.cube(g, i % 2 ? oak : 0xcd8850, x, -0.096, 0, 0.19, 0.105, 1.95);
    if (i % 3 === 0)
      for (const side of [-1, 1]) {
        a.drum(g, timber, x, 0.24, side * 1.93, 0.103, 0.46);
        a.ball(g, honey, x, 0.76, side * 1.93, 0.125);
        a.branch(g, oak, [x, 0.51, side * 1.93], [x + 1.2, 0.51, side * 1.93], 0.053);
      }
  }
  for (let i = 0; i < 20; i++) {
    a.ball(g, i % 3 ? 0xe3bb7c : 0xd69b61, -76.4 - i * 0.98, 0.013, 0.15 * Math.sin(i), 0.73, 0.04, 0.69);
    if (i < 13) a.ball(g, 0xe3bb7c, -86 + 0.21 * Math.sin(i), 0.009, 4.7 - i * 0.71, 0.75, 0.04, 0.6);
  }
  for (const side of [-1, 1]) {
    banner(a, g, -76.45, side * 2.07, 0xde584b);
    for (let i = 0; i < 7; i++) {
      const x = -96 + i * 3;
      a.ball(g, 0x4b9352, x, 0.34, side * 10.72, 1.56, 0.64, 0.82);
      a.ball(g, 0x82b94a, x + 0.36, 0.6, side * 10.48, 0.78, 0.59, 0.63);
      for (let j = 0; j < 4; j++)
        a.ball(g, j % 2 ? honey : cream, x - 0.69 + j * 0.42, 0.44 + 0.19 * (j % 2), side * 9.96, 0.097);
      if (i % 3 === 0) a.mushroom(g, 0xde5838, x + 0.25, side * 9.41, 0.59);
    }
  }
  for (const x of [-94, -79.6]) {
    for (let j = 1; j <= 6; j++) {
      const z = -0.73 * j;
      a.ball(g, j % 2 ? 0xebbe81 : 0xe5b471, x + 0.1 * Math.sin(j), 0.008, z, 0.68, 0.04, 0.52);
    }
  }
  for (let j = 0; j < 24; j++) {
    const x = -96.4 + (j % 12) * 1.69,
      z = (j < 12 ? -1 : 1) * (1.12 + 0.51 * Math.sin(j * 2) ** 2);
    if (
      [-94, -86, -79.6].some((X) => Math.abs(X - x) < 0.85) ||
      (x < -92 && z > 0) ||
      Math.hypot(x + 78.65, z - 1.05) < 1.32
    )
      continue;
    for (const side of [-1, 1])
      a.ball(g, 0x5e9741, x + 0.16 * side, 0.16, z, 0.11, 0.24, 0.11).rotation.z = -side * 0.56;
    if (j % 3 === 0) continue;
    a.drum(g, 0x5e9741, x, 0.22, z, 0.034, 0.24);
    for (let k = 0; k < 5; k++) {
      const t = (k * Math.PI * 2) / 5;
      a.ball(g, j % 2 ? 0xff896e : cream, x + 0.127 * Math.sin(t), 0.48 + 0.127 * Math.cos(t), z, 0.107);
    }
    a.ball(g, honey, x, 0.48, z + 0.065, 0.104);
  }
  const pond = a.group(g, -88, 0, 7.4);
  a.ball(pond, 0xa07551, 0, 0.02, 0, 3.02, 0.06, 2.42);
  a.ball(pond, 0x42bfc5, 0, 0.05, 0, 2.79, 0.07, 2.24);
  for (let i = 0; i < 20; i++) {
    const t = i * Math.PI * 0.1;
    a.ball(
      pond,
      i % 2 ? 0xcbb597 : 0x968a80,
      2.93 * Math.cos(t),
      0.1,
      2.36 * Math.sin(t),
      0.47,
      0.22 + 0.05 * (i % 3),
      0.32,
    ).rotation.y = -t;
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      a.drum(pond, 0x519847, s * (1.4 + j * 0.18), 0.134, j * 0.61 - 0.84, 0.28, 0.02);
      if (j !== 1) a.ball(pond, 0xff998a, s * (1.4 + j * 0.18), 0.23, j * 0.61 - 0.84, 0.15, 0.13, 0.15);
    }
  for (let j = 0; j < 5; j++) a.cube(pond, oak, 0, 0.17, -2.93 + j * 0.25, 0.82, 0.08, 0.112);
  for (const s of [-1, 1]) a.drum(pond, timber, s * 0.79, 0.24, -2, 0.08, 0.35);
  batchScenery(g, new Set());
}

export function crownDragon(a: WorldArt, g: T.Group) {
  const young = a.group(g),
    sky = a.group(g),
    aurora = a.group(g);
  a.hoop(young, honey, 0, 0.8, 0.61, 0.44, 0.48, 0.64).rotation.x = -0.32;
  a.gem(young, 0x65ffe0, 0, 1.27, 1.03, 0.14, 0.23, 0.12);
  for (const side of [-1, 1]) {
    a.gem(sky, 0x94f8ed, side * 0.31, 1.48, 0.73, 0.12, 0.47, 0.12).rotation.z = -side * 0.3;
    a.hoop(aurora, honey, side * 0.34, 1.57, 0.74, 0.135, 0.135, 0.41).rotation.x = 1.21;
    for (let i = 0; i < 4; i++)
      a.ball(aurora, 0xa280f6, side * (0.55 + i * 0.12), 0.72 - i * 0.08, -0.66, 0.12, 0.13, 0.43).rotation.y =
        -side * 0.38;
  }
  const stages = [young, sky, aurora];
  return (stage: number) => stages.forEach((o, i) => (o.visible = i < stage));
}

// Keep the silhouettes high and the centre clear for landing and re-mounting.
export function islandLandmark(a: WorldArt, parent: T.Group, i: number) {
  const g = a.group(parent, 0, 0, -2.65);
  if (i === 0) {
    a.drum(g, cream, 0, 1.12, 0, 0.14, 1.12);
    a.ball(g, 0xff758a, 0, 2.27, 0, 1.13, 1.13, 0.32);
    for (let j = 0; j < 32; j++) {
      const t = j * 0.35,
        r = 0.065 + j * 0.028;
      a.ball(g, cream, r * Math.cos(t), 2.27 + r * Math.sin(t), 0.275, 0.156, 0.156, 0.074);
    }
    for (const side of [-1, 1])
      a.ball(g, 0xee7290, side * 0.29, 1.09, 0, 0.36, 0.19, 0.18).rotation.z = side * 0.37;
  } else if (i === 1) {
    a.branch(g, 0x6e6791, [0, 0, 0], [0, 2.7, 0], 0.24);
    for (const side of [-1, 1]) {
      a.branch(g, 0x6e6791, [0, 1.08, 0], [side * 0.92, 2.19, 0], 0.145);
      a.gem(g, 0x52d1bc, side * 0.94, 2.31, 0, 0.61, 0.91, 0.54).rotation.z = -side * 0.31;
      a.gem(g, honey, side * 0.81, 1.86, 0.37, 0.22, 0.32, 0.22);
    }
    a.gem(g, 0x91f2ea, 0, 2.75, 0, 0.69, 1.12, 0.66);
  } else {
    for (let j = -2; j <= 2; j++) {
      const h = 1.78 - 0.22 * Math.abs(j);
      const pillar = a.group(g, j * 0.45, 0, 0);
      pillar.rotation.z = -j * 0.13;
      a.gem(pillar, j % 2 ? 0x86c6e9 : 0xccefff, 0, h - 0.22, 0, 0.44, h + 0.38, 0.35);
      a.ball(pillar, honey, 0, h * 2 + 0.06, 0, 0.15);
    }
    a.hoop(g, honey, 0, 1.65, 0.32, 0.65);
    a.gem(g, 0x9e82f6, 0, 1.65, 0.33, 0.36, 0.51, 0.3);
  }
}
