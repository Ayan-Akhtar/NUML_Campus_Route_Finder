// The main cafeteria behind Rumi Block: two open verandas under orange bands, carried on tall white columns, with a round
// white stair tower at the left end
import * as THREE from 'three';
import { rng } from '../../core/math.js';
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { addGeometry, column, faceOf, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#f3f0e8');
const ORANGE = toRgb('#dbb0a0');
const RUST = toRgb('#bb8b7a');
const PANE = toRgb('#34383c');
const IRON = toRgb('#3a3331');
const LEAVES = [toRgb('#5b8a3a'), toRgb('#47742f')];
const FLOOR = toRgb('#cfc8ba');
const H = 8.1;
const DECK = 0.5;
const UPPER = 4.3;
const D = 2.7;
const TOWER = { u: 2.6, v: 0.2, r: 3.6, h: 10 };

export function cafe(b, id) {
  const floor = stand(b, [84, -23], H);
  shell(b, id, 'cp', CREAM, { rim: 1, cap: ORANGE });
  const front = faceOf(b, id, floor, 91.9, -31.8);
  const L = front.len;
  const r = rng(61);

  // An orange band round the roof, and plain windows on the other walls
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    f.box('cp', -0.1, f.len + 0.1, 0, 0.12, H - 0.2, H + 1, ORANGE);
    f.box('cp', -0.1, f.len + 0.1, 0, 0.1, UPPER - 0.5, UPPER + 0.1, ORANGE);
    const n = Math.floor(f.len / 3.4);
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * f.len) / n;
      for (const y of [1.4, UPPER + 1.1]) {
        f.glass(u - 0.8, u + 0.8, y, y + 1.7, 2, 1, 0.06, PANE);
      }
    }
  });

  // Verandas: a deck, a balcony and the roof, each with its orange band
  const u0 = TOWER.u + TOWER.r - 0.4;
  front.box('cp', u0, L, 0, D, -3, DECK, CREAM);
  front.box('cp', u0, L, 0, D - 0.1, DECK - 0.1, DECK + 0.02, FLOOR);
  front.box('cp', u0, L, 0, D, UPPER - 0.3, UPPER, CREAM);
  front.box('cp', u0, L + 0.3, 0, D + 0.5, H - 0.25, H + 0.1, CREAM);
  const band = (y0, y1, v, from, to) => {
    front.box('cp', from, to, v, v + 0.18, y0, y1, ORANGE);
    front.box('cp', from, to, v, v + 0.24, y0 + 0.28, y0 + 0.36, RUST);
  };
  band(H - 0.25, H + 1.05, D + 0.4, u0, L + 0.4);
  band(UPPER - 0.5, UPPER + 0.75, D - 0.1, u0, L);
  const pitch = (L - 0.5 - u0 - 1) / 4;
  const columns = [0, 1, 2, 3, 4].map(k => u0 + 1 + k * pitch);
  for (const u of columns) {
    column(front, u, D + 0.35, 0.34, H - 0.2, WHITE, WHITE);
  }

  // Steps up to the deck in the second bay, and orange planters along the rest of it
  const [s0, s1] = [columns[1] + 0.6, columns[2] - 0.6];
  band(DECK - 0.8, DECK + 0.45, D - 0.1, u0, s0);
  band(DECK - 0.8, DECK + 0.45, D - 0.1, s1, L);
  const rise = DECK - (groundHeight(...front.at((s0 + s1) / 2, D + 2)) - floor);
  const n = Math.max(2, Math.round(rise / 0.16));
  for (let i = 1; i < n; i++) {
    const top = DECK - (rise * i) / n;
    front.box('pv', s0, s1, D + (i - 1) * 0.3, D + i * 0.3, top - 0.6, top, WHITE);
  }
  for (const u of [s0, s1]) {
    for (let i = 0; i <= n; i += 2) {
      const y = DECK - (rise * i) / n;
      front.box('cp', u - 0.03, u + 0.03, D + i * 0.3 - 0.03, D + i * 0.3 + 0.03, y - 0.3, y + 0.95, IRON);
      if (i + 2 <= n) {
        for (let k = 0; k < 4; k++) {
          const v = D + (i + k / 2) * 0.3;
          const top = y - (rise * k) / 2 / n + 0.95;
          front.box('cp', u - 0.03, u + 0.03, v, v + 0.16, top - 0.1, top, IRON);
        }
      }
    }
  }
  const stop = (p, q) => addBarrier(front.at(...p), front.at(...q), floor + DECK + 1);
  stop([u0, D], [L, D]);
  stop([L, D], [L, 0]);

  // Plants trailing over both bands
  for (const [y, from, to] of [
    [UPPER + 0.78, u0 + 1, L - 0.4],
    [DECK + 0.5, u0 + 1, s0 - 0.3],
    [DECK + 0.5, s1 + 0.3, L - 0.4],
  ]) {
    for (let u = from; u < to; u += 0.45 + r() * 0.9) {
      const s = 0.16 + r() * 0.2;
      const [x, z] = front.at(u, D - 0.05 + r() * 0.15);
      const g = new THREE.IcosahedronGeometry(s, 1).scale(1, 0.8, 1).translate(x, floor + y, z);
      addGeometry('cp|campus', g, LEAVES[(r() * 2) | 0], id);
    }
  }

  // Neon lettering on the balcony
  const sign = front.out(D + 0.14);
  sign.text('Cafeteria', (columns[1] + columns[2]) / 2, UPPER + 0.32, 1.15, {
    font: 'italic 900 {}px "Brush Script MT", "Segoe Script", cursive',
    color: '#19b6d8',
    v: 0.1,
  });

  // Dark railing round the roof, stepping up and down
  const y = H + 1.05;
  const bays = Math.round((L - u0) / 1.5);
  for (let k = 0; k <= bays; k++) {
    const u = u0 + ((L - u0) * k) / bays;
    const top = k % 2 ? 0.62 : 0.4;
    front.box('cp', u - 0.03, u + 0.03, D + 0.4, D + 0.46, y, y + 0.62, IRON);
    if (k < bays) {
      const next = u + (L - u0) / bays;
      front.box('cp', u, next, D + 0.4, D + 0.46, y + top - 0.05, y + top, IRON);
    }
  }

  // Stair tower with its orange brim and slit windows, and the door with a small canopy beside it
  const [tx, tz] = front.at(TOWER.u, TOWER.v);
  const round = (g, up, color, key = 'cp|campus') =>
    addGeometry(key, g.translate(tx, floor + up, tz), color, id);
  round(new THREE.CylinderGeometry(TOWER.r, TOWER.r, TOWER.h + 3, 40), TOWER.h / 2 - 1.5, WHITE);
  round(new THREE.CylinderGeometry(TOWER.r + 0.45, TOWER.r + 0.3, 0.55, 40), TOWER.h + 0.1, ORANGE);
  round(new THREE.CylinderGeometry(TOWER.r + 0.3, TOWER.r + 0.45, 0.2, 40), TOWER.h + 0.47, RUST);
  const turn = Math.atan2(-front.U[1], front.U[0]);
  for (const a of [-1.1, -0.2, 0.7]) {
    for (const up of [3, 7.6]) {
      const g = new THREE.BoxGeometry(0.62, 1.5, 0.1).translate(0, 0, TOWER.r).rotateY(turn + a);
      round(g, up, PANE, 'gl|campus');
    }
  }
  const ring = Array.from({ length: 9 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return front.at(TOWER.u + TOWER.r * Math.cos(a), TOWER.v + TOWER.r * Math.sin(a));
  });
  ring.slice(1).forEach((p, i) => addBarrier(ring[i], p, floor + 3));
}
