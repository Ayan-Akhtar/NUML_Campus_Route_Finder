// Ghazali Block: cream with terracotta trim. Four arched bays stand on columns each side of a wide glazed centre, a
// domed drum rises behind it, and steps climb to the doors under a deep arched porch.
import * as THREE from 'three';
import { toRgb } from '../geometry.js';
import { GLASS, addGeometry, arch, band, column, faceOf, palm, porch, pot, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#f5f1e8');
const SHADE = toRgb('#cfc6b2');
const PINK = toRgb('#d8a59a');
const COLUMN = toRgb('#cf9d92');
const CAP = toRgb('#d3b1a6');
const DARK = toRgb('#1c1e20');
const STEEL = toRgb('#c3c7cc');
const H = 11;

function bay(f, c, w) {
  f.shape('cp', arch(c, w, -1, 9.2, 0.55), 0, 0.03, SHADE);
  f.shape('cp', band(c, w, 0.24, 3.9, 9.2, 0.55), 0, 0.3, PINK);
  f.box('cp', c - 0.18, c + 0.18, 0.28, 0.36, 9.7, 10.15, PINK);
  for (const [y0, y1] of [
    [1.1, 2.9],
    [4.5, 6.2],
  ]) {
    f.glass(c - w / 2 + 0.3, c + w / 2 - 0.3, y0, y1, 2, 1, 0.07);
  }
  f.shape('gl', arch(c, w - 0.6, 7.6, 9.1, 0.4), 0, 0.07, GLASS);
  f.box('cp', c - 0.03, c + 0.03, 0.07, 0.1, 7.6, 9.5, DARK);
}

// Pier between two bays: a column below, a flat cream pilaster with terracotta edges above
function pier(f, u, w) {
  f.box('cp', u - w / 2, u + w / 2, 0, 0.22, 3.9, H - 0.6, CREAM);
  f.box('cp', u - 0.42, u + 0.42, 0, 0.5, 3.6, 3.9, PINK);
  const g = new THREE.CylinderGeometry(0.28, 0.32, 5, 12).translate(0, 1.1, 0);
  const [x, z] = f.at(u, 0.2);
  addGeometry('cp|campus', g.translate(x, f.floor, z), COLUMN, f.id);
}

export function ghazali(b, id) {
  const floor = stand(b, [28, 25], H);
  shell(b, id, 'cp', CREAM, { rim: 0.7, cap: CAP });
  const front = faceOf(b, id, floor, 24.3, 20);
  const c = front.len / 2;

  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % 4];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    f.box('cp', -0.1, f.len + 0.1, -0.3, 0.14, H + 0.5, H + 0.74, CAP);
    // On the front the bays leave the middle 10.4 m clear
    const n = f.len === front.len && i === 2 ? 4 : Math.floor((f.len - 1) / 3.7 / 2);
    const gap = i === 2 ? 5.2 : f.len / 2 - n * 3.7;
    const starts = i === 2 ? [c - gap - n * 3.7, c + gap] : [gap];
    for (const u0 of starts) {
      const count = i === 2 ? n : n * 2;
      for (let k = 0; k < count; k++) {
        bay(f, u0 + (k + 0.5) * 3.7, 2.2);
      }
      for (let k = 0; k <= count; k++) {
        pier(f, u0 + k * 3.7, 1);
      }
    }
  });

  // The top storey stands back from the front on both sides of the dome
  for (const [u0, u1] of [
    [3, c - 6.2],
    [c + 6.2, front.len - 3],
  ]) {
    front.box('cp', u0, u1, -17, -5.5, H, H + 3.2, CREAM);
    front.box('cp', u0 - 0.3, u1 + 0.3, -17.3, -5.2, H + 3.2, H + 3.45, CAP);
    const top = front.out(-5.5);
    for (let u = u0 + 1.2; u + 1 < u1; u += 2.7) {
      top.glass(u, u + 1, H + 1.2, H + 2.2, 1, 1, 0.05);
    }
  }

  // Centre: a raised parapet over the name, and the great window
  front.box('cp', c - 5, c + 5, -0.4, 0.04, H - 0.1, H + 1.1, CREAM);
  front.box('cp', c - 5.1, c + 5.1, -0.5, 0.3, H + 1.1, H + 1.35, CAP);
  front.shape('gl', arch(c, 8.4, 5.9, 9, 0.55, 16), 0, 0.08, toRgb('#7f9db5'));
  for (let i = 1; i < 9; i++) {
    const u = c - 4.2 + (i * 8.4) / 9;
    front.box(
      'cp',
      u - 0.04,
      u + 0.04,
      0.05,
      0.13,
      5.9,
      9 + 0.55 * Math.sqrt(1 - ((u - c) / 4.2) ** 2),
      DARK,
    );
  }
  for (const y of [7, 8.1]) {
    front.box('cp', c - 4.2, c + 4.2, 0.05, 0.13, y - 0.04, y + 0.04, DARK);
  }
  front.shape('cp', band(c, 8.4, 0.3, 5.9, 9, 0.55), 0, 0.35, PINK);
  front.text('Ghazali Block', c, H + 0.2, 0.85, { font: 'italic 900 {}px Arial', v: 0.15 });

  // Dome on a drum with small windows
  const [dx, dz] = front.at(c, -5.6);
  const round = (g, y, color) => addGeometry('cp|campus', g.translate(dx, floor + H + y, dz), color, id);
  round(new THREE.CylinderGeometry(3.5, 3.5, 2.6, 32), 1.3, CREAM);
  round(new THREE.CylinderGeometry(3.85, 3.7, 0.25, 32), 2.7, CAP);
  for (let i = 0; i < 12; i++) {
    const from = (i * Math.PI) / 6;
    const g = new THREE.SphereGeometry(3.55, 6, 14, from, Math.PI / 6, 0, Math.PI / 2).scale(1, 0.95, 1);
    round(g, 2.8, i % 3 ? WHITE : toRgb('#dca99c'));
    const win = new THREE.BoxGeometry(0.06, 0.9, 0.75).translate(3.5, 0, 0).rotateY(from);
    round(win, 1.75, DARK);
  }

  // Porch over terracotta columns
  const D = 6.6;
  const w = 4.7;
  const face = porch(front, c, w, D, [4.1, 6], 0.75, { wall: CREAM, trim: PINK, cap: CAP });
  face.text('Faculty of Engineering & Computing', w, 5.52, 0.52, { v: 0.06 });
  for (const u of [c - w + 0.5, c + w - 0.5]) {
    for (const v of [1.6, D - 0.5]) {
      column(front, u, v, 0.34, 4.1, COLUMN, PINK);
    }
  }
  // Steps up to the dark entrance
  for (let i = 0; i < 7; i++) {
    front.box('pv', c - 3.4, c + 3.4, 0, 1 + (7 - i) * 0.36, -1, 0.15 * (i + 1), WHITE);
  }
  front.box('gl', c - 3, c + 3, 0, 0.1, 1.05, 3.6, DARK);
  for (const u of [-1.5, 0, 1.5]) {
    front.box('cp', c + u - 0.05, c + u + 0.05, 0.1, 0.16, 1.05, 3.6, CAP);
  }
  for (const s of [-3.3, 3.3]) {
    front.box('cp', c + s - 0.03, c + s + 0.03, 0.3, 1.3, 1.95, 2.02, STEEL);
    for (const v of [0.4, 1.2]) {
      front.box('cp', c + s - 0.03, c + s + 0.03, v - 0.03, v + 0.03, 1.05, 2, STEEL);
    }
    pot(...front.at(c + s * 1.12, D - 1.6));
  }
  for (const u of [-13.5, -9.5, -6.4, 6.4, 9.5, 13.5]) {
    palm(...front.at(c + u, 3.6), 1.1 + (Math.abs(u) % 3) * 0.3, 2);
  }
}
