// Rumi Block: three storeys of cream tile. The south front has a framed strip of louvred windows at each end and a tall
// window over the canopied door, and the garden side plain windows between salmon fins. The back, facing the cafeteria, is
// blank below high windows in deep bays, with a door up a few steps and a ramp; a steel fire escape climbs the road side.
import * as THREE from 'three';
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { Face, GLASS, addGeometry, faceOf, pot, shell, stand, windowStrip } from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#efe8d4');
const ORANGE = toRgb('#d8ada0');
const BLACK = toRgb('#24221f');
const PAINT = toRgb('#dfdcc2');
const PINK = toRgb('#dd9f8c');
const STEEL = toRgb('#d3805f');
const PALE_GLASS = toRgb('#a3ad90');
const DUSTY = toRgb('#85836f');
const SILVER = toRgb('#dfe3e4');
const CONCRETE = toRgb('#a3a199');
const PIPE = toRgb('#b9c0c4');
const GRILLE = toRgb('#6f6e62');
const WOOD = toRgb('#5b4030');
const H = 10.8;

// The same wall measured up from the ground at u, with the height of its roof above that
function grounded(b, id, floor, x, z, u) {
  const f = faceOf(b, id, floor, x, z);
  f.floor = groundHeight(...f.at(u * f.len, 1));
  return [f, floor + H - f.floor];
}

// Paint over the tiles up to the parapet, and the coping
function painted(f, top) {
  f.box('cp', 0, f.len, 0, 0.03, -1.5, top + 0.6, PAINT);
  f.box('cp', -0.06, f.len + 0.06, -0.3, 0.1, top + 0.45, top + 0.75, PINK);
}

// Four tall panes in silver frames under two dusty ones
function paleWindow(f, u0, u1, y0, y1) {
  const bar = y1 - 0.38;
  f.box('cp', u0, u1, 0, 0.05, y0, bar, PALE_GLASS);
  f.box('cp', u0, u1, 0, 0.05, bar, y1, DUSTY);
  const line = (a, c, d, e) => f.box('cp', a, c, 0.04, 0.09, d, e, SILVER);
  line(u0, u1, bar - 0.03, bar + 0.03);
  line(u0, u1, y0 - 0.03, y0 + 0.03);
  for (let i = 0; i <= 4; i++) {
    const u = u0 + ((u1 - u0) * i) / 4;
    line(u - 0.025, u + 0.025, y0, i % 2 ? bar : y1);
  }
}

// The wall facing the cafeteria: seven bays between deep pilasters, blank up to the high windows of the upper floors
function back(b, id, floor) {
  const [f, top] = grounded(b, id, floor, 104, -14, 0.5);
  const bay = f.len / 7;
  const D = 0.6;
  painted(f, top);
  const beams = [6.1, top + 0.15];
  for (let i = 0; i <= 7; i++) {
    const u = Math.min(Math.max(i * bay, 0.2), f.len - 0.2);
    f.box('cp', u - 0.2, u + 0.2, 0, D - 0.04, -1, top + 0.45, PAINT);
    f.box('cp', u - 0.2, u + 0.2, D - 0.04, D, -1, top + 0.45, PINK);
  }
  for (const y of beams) {
    f.box('cp', 0, f.len, 0, D - 0.06, y, y + 0.3, PAINT);
    f.box('cp', 0, f.len, D - 0.06, D - 0.02, y, y + 0.3, PINK);
    for (let i = 0; i < 7; i++) {
      paleWindow(f, i * bay + 0.24, (i + 1) * bay - 0.24, y - 1.4, y - 0.04);
    }
  }
  f.solid(0, f.len, 0, D - 0.2);

  // The door in the middle bay: one leaf open on a dark lobby, under a panel of bricks behind a black grille
  const [d0, d1] = [3 * bay + 0.2, 4 * bay - 0.2];
  const LOW = 0.62;
  f.box('cp', d0, d1, 0, 0.05, LOW, 2.7, toRgb('#1d1b19'));
  f.box('cp', d0 + 0.35, d0 + 0.95, 0.05, 0.08, LOW, 2.6, WOOD);
  f.box('gl', d0 + 0.43, d0 + 0.87, 0.08, 0.09, LOW + 1, 2.5, GLASS);
  f.box('cp', d0, d1, 0, 0.06, 2.7, 4, GRILLE);
  for (let k = 1; k < 9; k++) {
    f.box('cp', d0, d1, 0.06, 0.065, 2.7 + k * 0.145, 2.715 + k * 0.145, WOOD);
  }
  for (const y of [2.68, 3.3, 3.94]) {
    f.box('cp', d0, d1, 0.06, 0.12, y, y + 0.07, BLACK);
  }
  for (const u of [d0, d0 + (d1 - d0) / 3, d0 + ((d1 - d0) * 2) / 3, d1 - 0.07]) {
    f.box('cp', u, u + 0.07, 0.06, 0.12, u === d1 - 0.07 ? LOW : 2.7, 4, BLACK);
  }

  // Concrete ramp up to it from the left with a rounded end, and white steps on the right beside a tiled parapet and a rail
  const [r0, r1, out] = [2 * bay - 0.1, d0 + 0.1, 1.75];
  const s0 = d0 + 0.95;
  const R = s0 - r1;
  f.shape(
    'cp',
    [
      [r0, -0.6],
      [r1, -0.6],
      [r1, LOW],
      [r0, 0.02],
    ],
    D + 0.05,
    out,
    CONCRETE,
  );
  f.box('cp', r1, s0, 0, out - R, -0.6, LOW, CONCRETE);
  f.box('cp', d0, r1, 0, D + 0.05, -0.6, LOW, CONCRETE);
  const turn = Math.atan2(-f.U[1], f.U[0]);
  const [cx, cz] = f.at(r1, out - R);
  const quarter = new THREE.CylinderGeometry(R, R, LOW + 0.6, 12, 1, false, 0, Math.PI / 2);
  addGeometry('cp|campus', quarter.rotateY(turn).translate(cx, f.floor + LOW / 2 - 0.3, cz), CONCRETE, id);
  f.deck(r0, r1, D, out, 0, LOW);
  f.deck(d0, s0, 0, out, LOW);
  const treads = 4;
  const depth = 0.3;
  for (let i = 0; i < treads; i++) {
    f.box('mr', s0, d1 + 0.05, 0, 0.45 + i * depth, -0.6, LOW * (1 - i / treads), WHITE);
  }
  const steps = new Face(f.at(s0, 0), f.at(s0, 5), f.floor, id);
  steps.deck(0, 0.4, s0 - d1, 0, LOW);
  steps.deck(0.4, 0.45 + treads * depth, s0 - d1, 0, LOW, 0);
  f.box('mr', d1 - 0.02, d1 + 0.14, 0, 1.5, -0.6, LOW + 0.5, WHITE);
  f.box('cp', d1 + 0.02, d1 + 0.09, D, 1.6, 1.3, 1.37, PIPE);
  f.box('cp', d1 + 0.02, d1 + 0.09, 1.53, 1.6, -0.2, 1.37, PIPE);
  f.solid(d1, d1 + 0.14, 0, 1.5);

  // Concrete benches against the wall
  for (const [i, high] of [
    [1, 1],
    [4, 0],
    [5, 0],
    [6, 0],
  ]) {
    const u = (i + 0.5) * bay;
    f.box('cp', u - 0.85, u + 0.85, 0.3, 0.85, 0.36, 0.46, CONCRETE);
    for (const s of [-0.62, 0.62]) {
      f.box('cp', u + s - 0.14, u + s + 0.14, 0.32, 0.8, -0.3, 0.36, CONCRETE);
    }
    if (high) {
      f.box('cp', u - 0.85, u + 0.85, 0.18, 0.3, 0.36, 0.95, CONCRETE);
    }
    f.solid(u - 0.85, u + 0.85, 0.2, 0.7);
  }
}

// The long side along the tree-lined road: flat pilasters, dark windows, and a salmon steel fire escape up to the first
// floor near the back corner, with a row of steel posts after it
function roadSide(b, id, floor) {
  const [f, top] = grounded(b, id, floor, 121, -2, 0.85);
  const L = f.len;
  const n = 8;
  const bay = L / n;
  painted(f, top);
  for (let i = 0; i <= n; i++) {
    const u = Math.min(Math.max(i * bay, 0.3), L - 0.3);
    f.box('cp', u - 0.3, u + 0.3, 0, 0.35, -1.5, top + 0.45, PINK);
  }
  f.box('cp', 0, L, 0, 0.14, 3.75, 4.05, PINK);
  f.box('cp', 0, L, 0, 0.14, 7.35, 7.65, PINK);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) * bay;
    for (const y of [1.4, 4.9, 8.4]) {
      if (i < n - 2 || y !== 4.9) {
        f.glass(u - 0.9, u + 0.9, y, y + 1.7, 2, 1, 0.05, toRgb('#3a3431'));
      }
    }
    f.box('cp', u + 1.15, u + 1.95, 0.02, 0.4, 2.75, 3.35, SILVER);
  }

  // The fire escape climbs away from the corner in two flights with a landing between them
  const [v0, v1] = [0.9, 2.3];
  const flight = (u, y0, y1) => {
    const end = u - 3.2;
    const count = 11;
    const at = k => [u - ((u - end) * k) / count, y0 + ((y1 - y0) * k) / count];
    for (let k = 1; k <= count; k++) {
      const [a, y] = at(k);
      f.box('cp', a, a + 0.3, v0, v1, y - 0.05, y, STEEL);
    }
    for (const v of [v0, v1]) {
      const beam = (h0, h1) =>
        f.shape(
          'cp',
          [
            [end, y1 + h0],
            [u, y0 + h0],
            [u, y0 + h1],
            [end, y1 + h1],
          ],
          v - 0.03,
          v + 0.03,
          STEEL,
        );
      beam(-0.2, -0.02);
      beam(0.12, 0.16);
      beam(0.95, 1.02);
      for (let k = 0; k <= count * 2; k++) {
        const [a, y] = at(k / 2);
        f.box('cp', a - 0.014, a + 0.014, v - 0.014, v + 0.014, y, y + 0.96, STEEL);
      }
    }
    f.deck(end, u, v0, v1, y1, y0);
    return end;
  };
  // A level stretch from u1 down to u0, railed on the outside and, if closed, at its far end
  const landing = (u0, u1, y, closed) => {
    f.box('cp', u0, u1, v0, v1, y - 0.12, y, STEEL);
    const rail = (a, c, v, w) => {
      for (const h of [0.14, 0.98]) {
        f.box('cp', a, c, v, w, y + h, y + h + 0.05, STEEL);
      }
    };
    rail(u0, u1, v1 - 0.03, v1 + 0.03);
    for (let u = u0; u <= u1; u += 0.15) {
      f.box('cp', u - 0.014, u + 0.014, v1 - 0.014, v1 + 0.014, y, y + 1, STEEL);
    }
    if (closed) {
      f.box('cp', u0, u1, 0, v0, y - 0.12, y, STEEL);
      rail(u0 - 0.03, u0 + 0.03, 0, v1);
      for (let v = 0.1; v < v1; v += 0.15) {
        f.box('cp', u0 - 0.014, u0 + 0.014, v - 0.014, v + 0.014, y, y + 1, STEEL);
      }
    }
    f.deck(u0, u1, closed ? 0 : v0, v1, y);
    for (const u of [u0 + 0.1, u1 - 0.1]) {
      for (const v of [v0 + 0.06, v1 - 0.06]) {
        f.box('cp', u - 0.06, u + 0.06, v - 0.06, v + 0.06, -0.6, y - 0.1, STEEL);
      }
    }
  };
  const FIRST = 4.05;
  const foot = L - 2.4;
  const mid = flight(foot, 0, FIRST / 2);
  landing(mid - 1.3, mid, FIRST / 2);
  const head = flight(mid - 1.3, FIRST / 2, FIRST);
  const far = head - 1.6;
  landing(far, head, FIRST, true);
  f.box('cp', far + 0.35, far + 1.3, 0, 0.06, FIRST, FIRST + 2.1, WOOD);
  f.surround(far + 0.35, far + 1.3, FIRST, FIRST + 2.1, 0.08, 0.09, SILVER);
  const stop = (p, q, y) => addBarrier(f.at(...p), f.at(...q), f.floor + y);
  stop([far, v1], [foot, v1], FIRST + 1);
  stop([head, v0], [foot, v0], FIRST + 1);
  stop([far, 0], [far, v1], FIRST + 1);

  // Steel posts carrying a light beam in front of the rest of the wall
  for (let u = 1; u < far - 1; u += 3.1) {
    f.box('cp', u - 0.06, u + 0.06, v1 - 0.06, v1 + 0.06, -0.6, 4, STEEL);
    f.box('cp', u - 0.04, u + 0.04, 0, v1, 3.88, 3.98, STEEL);
  }
  f.box('cp', 0.9, far - 1, v1 - 0.05, v1 + 0.05, 3.85, 4, STEEL);
}

export function rumi(b, id) {
  const floor = stand(b, [125.5, 19.5], H);
  shell(b, id, 'tl', CREAM, { rim: 0.6, cap: ORANGE });
  const front = faceOf(b, id, floor, 125, 18.7);
  const W = front.len;
  const c = W / 2;

  for (const f of [front, faceOf(b, id, floor, 108, 6)]) {
    f.box('cp', -0.06, f.len + 0.06, -0.3, 0.08, H + 0.3, H + 0.62, ORANGE);
    f.box('cp', 0, f.len, 0, 0.05, -1.4, 0.35, BLACK);
    if (f.len < 20) {
      windowStrip(f, 0.9, 2.9, 3, 3.5, ORANGE, CREAM);
      windowStrip(f, f.len - 2.9, f.len - 0.9, 3, 3.5, ORANGE, CREAM);
      continue;
    }
    const n = 9;
    const bay = f.len / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * bay;
      for (const y of [1.1, 4.6, 8.1]) {
        f.glass(u - 1.1, u + 1.1, y, y + 1.6, 3, 1, 0.05, GLASS);
        f.box('cp', u - 1.35, u + 1.35, 0, 0.4, y + 1.7, y + 1.85, CREAM);
      }
    }
    for (const y of [3.4, 6.9]) {
      f.box('cp', 0, f.len, 0, 0.08, y, y + 0.35, ORANGE);
    }
    for (let i = 0; i <= n; i++) {
      const u = Math.min(Math.max(i * bay, 0.35), f.len - 0.35);
      f.box('cp', u - 0.14, u + 0.14, 0, 0.9, 0.35, H + 0.3, ORANGE);
    }
  }

  back(b, id, floor);
  roadSide(b, id, floor);

  // Tall window over the entrance
  front.glass(c - 1.5, c + 1.5, 3.95, 9.5, 4, 7, 0.05, toRgb('#8fa3ad'));
  front.surround(c - 1.5, c + 1.5, 3.95, 9.5, 0.4, 0.35, ORANGE);
  front.text('Rumi Block', c, 10.55, 0.75, { font: 'italic 900 {}px Arial', v: 0.06 });

  // Canopy on two columns, and the door under it
  front.box('cp', c - 2.7, c + 2.7, 0, 3.1, 3.1, 3.65, ORANGE);
  front.box('tl', c - 2.55, c + 2.55, 0, 2.95, 3.0, 3.1, CREAM);
  for (const s of [-1, 1]) {
    const u = c + s * 2.1;
    front.box('tl', u - 0.24, u + 0.24, 2.3, 2.78, -0.6, 3.05, CREAM);
    front.box('cp', u - 0.3, u + 0.3, 2.24, 2.84, -0.6, 0.35, ORANGE);
    front.solid(u - 0.24, u + 0.24, 2.3, 2.78);
  }
  front.box('pv', c - 2.7, c + 2.7, 0, 3.1, -1, 0.1, WHITE);
  front.glass(c - 1.3, c + 1.3, 0.1, 2.7, 4, 1, 0.06, GLASS);
  front.surround(c - 1.3, c + 1.3, 0.1, 2.7, 0.14, 0.14, BLACK);
  for (const u of [3.9, 4.7, W - 4.7, W - 3.9]) {
    pot(...front.at(u, 0.6));
  }
}
