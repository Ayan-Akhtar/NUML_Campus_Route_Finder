// Ibn-e-Khaldun Block: warm cream over maroon columns. Tall arches take in the three upper floors; on the side facing the
// footpath a slate tower with a silver panel and the emblem rises over a wide arched porch, where dark steps climb to the
// doors. The whole block stands on a maroon plinth.
import * as THREE from 'three';
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import {
  Face,
  GLASS,
  addGeometry,
  arch,
  band,
  column,
  emblem,
  faceOf,
  porch,
  pot,
  shell,
  stand,
} from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#f1e6cb');
const SHADE = toRgb('#dccfb0');
const TRIM = toRgb('#d4a79b');
const MAROON = toRgb('#8c2f2c');
const DARK = toRgb('#4b443d');
const CAP = toRgb('#6d342c');
const SLATE = toRgb('#c9cdcf');
const PANE = toRgb('#c3c9ce');
const STONE = toRgb('#565d5e');
const LION = toRgb('#4a4a46');
const PLINTH_BLACK = toRgb('#1d1d1f');
const MARBLE = toRgb('#f2f0ea');
const H = 14.4;
// Height of the plinth; everything else is measured from the top of it
const PLINTH = 1.1;
const PITCH = 5.6;

// One bay: the arch with its windows and little balconies, over a window on the ground floor. An open one shows the dark
// landings of the stairs instead.
function bay(f, c, open) {
  const w = 3.9;
  f.shape('cp', arch(c, w, 3.9, 11.9, 1.1), 0, 0.03, open ? DARK : SHADE);
  f.shape('cp', band(c, w, 0.22, 3.9, 11.9, 1.1), 0, 0.4, TRIM);
  f.shape(
    'cp',
    [
      [c - 0.2, 13],
      [c + 0.2, 13],
      [c + 0.42, 13.6],
      [c - 0.42, 13.6],
    ],
    0.3,
    0.46,
    TRIM,
  );
  for (const y of open ? [] : [5, 8.1, 11]) {
    for (const s of [-1, 1]) {
      f.glass(c + s * 0.95 - 0.5, c + s * 0.95 + 0.5, y, y + 1.5, 2, 1, 0.1);
    }
  }
  f.box('cp', c - w / 2, c + w / 2, 0, 0.5, 3.9, 4.1, CREAM);
  if (!open) {
    f.box('cp', c - w / 2, c + w / 2, 0, 0.06, 4.1, 6.8, MAROON);
  }
  for (const y of [7.2, 10.3]) {
    f.box('cp', c - w / 2, c + w / 2, 0, 0.32, y, y + 0.14, CREAM);
    if (open) {
      f.box('cp', c - w / 2, c + w / 2, 0.22, 0.32, y + 0.14, y + 0.95, CAP);
    }
  }
  for (const s of [-1, 1]) {
    f.glass(c + s * 1.05 - 0.55, c + s * 1.05 + 0.55, 0.9, 2.4, 2, 1, 0.07);
    f.glass(c + s * 1.05 - 0.75, c + s * 1.05 + 0.75, -0.8, -0.35, 3, 1, 0.34);
  }
}

// n bays from u0, with a pair of maroon columns at each end and between them
function bays(f, u0, n, open) {
  for (let k = 0; k < n; k++) {
    bay(f, u0 + (k + 0.5) * PITCH, k === open);
  }
  for (let k = 0; k <= n; k++) {
    const u = u0 + k * PITCH;
    for (const s of [-0.42, 0.42]) {
      column(f, u + s, 0.55, 0.28, 3.6, MAROON, MAROON);
    }
    f.box('cp', u - 0.8, u + 0.8, 0, 0.95, -2.5, -0.5, MAROON);
    f.box('cp', u - 0.06, u + 0.06, 0, 0.1, 3.9, H - 0.4, MAROON);
  }
  f.box('cp', u0 - 0.9, u0 + n * PITCH + 0.9, 0, 0.95, 3.6, 3.9, CREAM);
}

// A seated stone lion on a plinth, looking out from the doors; s is the side it sits on
function lion(f, u, v, s) {
  f.box('cp', u - 0.55, u + 0.55, v - 0.65, v + 0.65, 0, 0.9, STONE);
  f.box('cp', u - 0.6, u + 0.6, v - 0.7, v + 0.7, 0.9, 1, CAP);
  f.box('cp', u - 0.4, u + 0.4, v - 0.55, v + 0.45, 1, 1.35, LION);
  f.box('cp', u - 0.34, u + 0.34, v - 0.45, v + 0.05, 1.35, 2.15, LION);
  f.box('cp', u - 0.36, u + 0.36, v + 0.05, v + 0.5, 1.35, 1.6, LION);
  const [x, z] = f.at(u, v + 0.05);
  addGeometry('cp|campus', new THREE.SphereGeometry(0.36, 12, 8).translate(x, f.floor + 2.35, z), LION);
  const [bx, bz] = f.at(u - s * 0.12, v + 0.45);
  addGeometry('cp|campus', new THREE.SphereGeometry(0.14, 8, 6).translate(bx, f.floor + 1.72, bz), LION);
  f.solid(u - 0.55, u + 0.55, v - 0.65, v + 0.65, 2.6);
}

// The white statue of Confucius on a black plinth with its inscription
function statue(f, u, v) {
  f.box('cp', u - 0.45, u + 0.45, v - 0.35, v + 0.35, 0, 1.1, PLINTH_BLACK);
  f.box('cp', u - 0.3, u + 0.3, v + 0.35, v + 0.37, 0.35, 0.85, SLATE);
  const [x, z] = f.at(u, v);
  const at = (g, y) => addGeometry('cp|campus', g.translate(x, f.floor + y, z), MARBLE);
  at(new THREE.CylinderGeometry(0.22, 0.34, 1.5, 14), 1.85);
  at(new THREE.CylinderGeometry(0.28, 0.22, 0.3, 14), 2.7);
  at(new THREE.SphereGeometry(0.15, 12, 8), 3);
  at(new THREE.CylinderGeometry(0.06, 0.04, 0.35, 8).translate(0, 0, 0), 3.2);
  f.solid(u - 0.45, u + 0.45, v - 0.35, v + 0.35, 3);
}

export function khaldun(b, id) {
  const floor = stand(b, [-127, 4.5], H + PLINTH) + PLINTH;
  shell(b, id, 'cp', CREAM, { rim: 0.6, cap: CAP });
  const front = faceOf(b, id, floor, -122.8, 11.5);
  const c = front.len / 2;
  const garden = faceOf(b, id, floor, -87.6, 12.5);
  const faces = [front, garden, faceOf(b, id, floor, -102.6, 44), faceOf(b, id, floor, -137.8, 43)];
  for (const f of faces) {
    f.box('cp', -0.12, f.len + 0.12, -0.3, 0.16, H + 0.4, H + 0.64, CAP);
    f.box('cp', -0.2, f.len + 0.2, -0.1, 0.28, -2.5, 0, MAROON);
    if (f === front) {
      bays(f, c - 4.9 - 4 * PITCH, 4);
      bays(f, c + 4.9, 4);
    } else {
      const n = Math.floor((f.len - 2) / PITCH);
      bays(f, (f.len - n * PITCH) / 2, n, f === garden ? 0 : -1);
    }
  }

  // Slate tower with its silver panel and the emblem
  front.box('cp', c - 4.2, c + 4.2, -1.5, 0.95, 5.6, H + 0.9, SLATE);
  const panel = front.out(0.95);
  for (let y = 7.6; y < H + 0.8; y += 1.15) {
    panel.box('cp', c - 4.2, c + 4.2, 0, 0.01, y, y + 0.04, CAP);
  }
  panel.box('cp', c - 3.05, c + 3.05, 0, 0.05, 6.8, H - 0.4, PANE);
  for (let i = 1; i < 6; i++) {
    panel.box('cp', c - 3.07 + i * 1.02, c - 3.03 + i * 1.02, 0.05, 0.06, 6.8, H - 0.4, SLATE);
    panel.box('cp', c - 3.05, c + 3.05, 0.05, 0.06, 6.78 + i * 1.2, 6.82 + i * 1.2, SLATE);
  }
  panel.picture(emblem(), c, H - 2.5, 2.1, 2.1, 0.12);

  // Porch with the air conditioners on its roof
  const D = 6.5;
  const w = 8.2;
  const top = 6.8;
  const face = porch(front, c, w, D, [2.4, top], 2.1, { wall: CREAM, trim: CAP, cap: CAP, pier: 2.3 });
  face.text('Ibne Khaldun Block', w, 6.05, 0.62, { v: 0.06 });
  face.text('Faculty of Management Sciences', w, 5.3, 0.55, { v: 0.06 });
  for (const s of [-1, 1]) {
    for (const [u, v] of [
      [w - 0.5, D - 0.5],
      [w - 1.6, D - 0.5],
      [w - 0.5, 1.8],
    ]) {
      column(front, c + s * u, v, 0.34, 2.4, MAROON, MAROON);
      front.box('cp', c + s * u - 0.48, c + s * u + 0.48, v - 0.48, v + 0.48, -2.5, -0.5, MAROON);
    }
    for (const u of [5.2, 6.4, 7.4]) {
      front.box('cp', c + s * u - 0.45, c + s * u + 0.45, 4.2, 4.6, top, top + 0.7, WHITE);
    }
  }

  // Dark steps up to the doors, a stone lion on a plinth each side of them and the white statue of Confucius before the doors
  const landing = 2.6;
  const foot = 5.5;
  const half = 6.1;
  const n = 7;
  const run = (foot - landing) / (n - 1);
  front.box('cp', c - half, c + half, 0, landing, -2, 0, STONE);
  for (let i = 1; i < n; i++) {
    const out = landing + i * run;
    front.box('cp', c - half, c + half, out - run, out, -2, (-PLINTH * i) / n, STONE);
    front.box(
      'cp',
      c - half,
      c + half,
      out - 0.05,
      out + 0.01,
      (-PLINTH * i) / n - 0.03,
      (-PLINTH * i) / n + 0.005,
      SLATE,
    );
  }
  front.deck(c - half, c + half, 0, landing, 0);
  // Down the steps, u runs out from the doors
  const down = new Face(front.at(c - half, foot), front.at(c - half, landing), floor, id);
  down.deck(foot - landing, 0, 0, half * 2, 0, -PLINTH);
  for (const s of [-1, 1]) {
    addBarrier(front.at(c + s * half), front.at(c + s * half, foot), floor - 0.15);
    lion(front, c + s * 4.6, 1.5, s);
    pot(...front.at(c + s * 6.9, 5), floor - PLINTH);
    pot(...front.at(c + s * 6.9, 3.8), floor - PLINTH);
  }
  statue(front, c, 1.3);
  front.box('cp', c - half, c + half, 0, 0.05, 0, 4.4, CREAM);
  front.glass(c - 3.1, c + 3.1, 0, 2.9, 6, 1, 0.1, GLASS);
  for (const u of [-4.9, 4.9]) {
    front.glass(c + u - 0.6, c + u + 0.6, 0.9, 2.4, 2, 1, 0.1, GLASS);
  }
  front.text(['CONFUCIUS INSTITUTE', 'ISLAMABAD'], c, 3.65, 0.4, { v: 0.12, color: '#7c2b28' });
}
