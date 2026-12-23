// Campus gates as the tour shows them: brick gatehouses under small domes at Gates 1 and 3 with a pillar between the ways in
// and out, and low brick piers with a brown steel gate at Gate 2
import * as THREE from 'three';
import { addBarrier } from '../barriers.js';
import { groundHeight } from '../heights.js';
import { CAMPUS_OUTLINE, addBox, toRgb } from '../geometry.js';
import { GATES } from '../../site.js';
import { Face, addGeometry, emblem } from './kit.js';
import { WHITE } from './shared.js';

const BRICK = WHITE;
const CAP = toRgb('#ece8e0');
const ORANGE = toRgb('#d98a68');
const PLAIN = toRgb('#f0efeb');
const STEEL = toRgb('#4a2f2b');
const PANE = toRgb('#2b3238');
const YELLOW = toRgb('#e8b923');
const BLACK = toRgb('#1f1f21');
const CLOTH = ['#2f6fc0', '#e0b52c', '#c8392f', '#e9e6de'].map(toRgb);

// Direction of the campus wall segment nearest a gate
function nearestWall(x, z) {
  let best = null;
  const p = CAMPUS_OUTLINE;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[(i + 1) % p.length];
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(ax + t * dx - x, az + t * dz - z);
    if (!best || d < best.d) {
      best = { d, a: Math.atan2(dz, dx) };
    }
  }
  return best.a;
}

// How far each opening reaches to the left and right of its gate's map pin, seen on the way in
export const OPENINGS = { 'Gate 1': [-6.9, 5.2], 'Gate 2': [-5, 5.4], 'Gate 3': [-6.9, 6.9] };
// Where the pillar between the two ways stands, and whether the domes are striped
const DOMED = { 'Gate 1': { pillar: 1.1, striped: true }, 'Gate 3': { pillar: 0, striped: false } };

for (const [name, [gx, gz]] of Object.entries(GATES)) {
  const a = nearestWall(gx, gz) + Math.PI / 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  // u runs in through the gate, v to the right along the wall
  const point = (u, v) => [gx + u * c - v * s, gz + u * s + v * c];
  const y = groundHeight(gx, gz);
  const box = (key, u0, u1, v0, v1, y0, y1, color) =>
    addBox(`${key}|campus`, point, u0, u1, v0, v1, y + y0, y + y1, color, -1);
  const block = (u0, u1, v0, v1) => {
    const p = [point(u0, v0), point(u1, v0), point(u1, v1), point(u0, v1)];
    p.forEach((q, i) => addBarrier(q, p[(i + 1) % 4], Infinity, y + 4));
  };
  const [left, right] = OPENINGS[name];

  const domed = DOMED[name];
  if (domed) {
    const dome = (u, v, r, top) => {
      const [x, z] = point(u, v);
      const drum = new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.3, 20).translate(x, y + top + 0.1, z);
      addGeometry('cp|campus', drum, CAP);
      const n = 14;
      for (let i = 0; i < n; i++) {
        const g = new THREE.SphereGeometry(
          r,
          3,
          10,
          (i * 2 * Math.PI) / n,
          (2 * Math.PI) / n,
          0,
          Math.PI / 2,
        );
        const color = domed.striped && i % 2 === 0 ? ORANGE : PLAIN;
        addGeometry('cp|campus', g.translate(x, y + top + 0.2, z), color);
      }
    };
    // A gatehouse at each side: brick walls with guard-room windows, a white rim and the dome
    for (const side of [-1, 1]) {
      const inner = side < 0 ? left : right;
      const [v0, v1] = side < 0 ? [inner - 4.4, inner] : [inner, inner + 4.4];
      box('bk', -1, 3.4, v0, v1, -0.4, 4.1, BRICK);
      box('cp', -1.1, 3.5, v0 - 0.1, v1 + 0.1, 4.1, 4.5, CAP);
      box('bk', -1.12, -0.4, v0 - 0.12, v0 + 0.5, -0.4, 4.5, BRICK);
      box('bk', -1.12, -0.4, v1 - 0.5, v1 + 0.12, -0.4, 4.5, BRICK);
      const road = side < 0 ? v1 : v0;
      box(
        'gl',
        0.4,
        1.8,
        Math.min(road, road - side * 0.06),
        Math.max(road, road - side * 0.06),
        1.5,
        2.7,
        PANE,
      );
      box(
        'cp',
        2.2,
        3,
        Math.min(road, road - side * 0.06),
        Math.max(road, road - side * 0.06),
        0,
        2.2,
        STEEL,
      );
      dome(1.2, (v0 + v1) / 2, 1.45, 4.5);
      block(-1, 3.4, v0, v1);
      const face = new Face(point(-1, v0), point(-1, v1), y);
      face.box('cp', 1.2, 3.2, 0, 0.08, 1.5, 3.5, toRgb('#c9c9c6'));
      face.picture(emblem(), 2.2, 2.5, 1.6, 1.6, 0.12);
    }
    const p = domed.pillar;
    box('bk', -0.6, 1.4, p - 1, p + 1, -0.4, 3.6, BRICK);
    box('cp', -0.7, 1.5, p - 1.1, p + 1.1, 3.6, 3.9, CAP);
    dome(0.4, p, 0.85, 3.9);
    block(-0.6, 1.4, p - 1, p + 1);
    // Boom barrier, raised
    const b0 = p - 1.3;
    for (let k = 0; k < 8; k++) {
      box(
        'cp',
        1.6,
        1.72,
        b0 - 0.12 - k * 0.12,
        b0 - k * 0.12,
        1 + k * 0.5,
        1.5 + k * 0.5,
        k % 2 ? BLACK : YELLOW,
      );
    }
    box('cp', 1.5, 1.85, b0 - 0.2, b0 + 0.15, -0.2, 1.1, YELLOW);
  } else {
    // Low brick piers with a pot on each, the steel gate slid open behind the left one, and a raised boom
    for (const v of [left - 0.5, left - 4, right + 0.5]) {
      box('bk', -0.55, 0.55, v - 0.55, v + 0.55, -0.4, 2.2, BRICK);
      box('cp', -0.65, 0.65, v - 0.65, v + 0.65, 2.2, 2.35, CAP);
    }
    box('bk', -0.2, 0.2, left - 4, left - 0.5, -0.4, 1.9, BRICK);
    for (let k = 0; k < 34; k++) {
      const v = right + 0.6 + k * 0.16;
      box('cp', 0.6, 0.66, v, v + 0.09, 0.1, 2.1, STEEL);
    }
    box('cp', 0.62, 0.7, right + 0.5, right + 6.1, 0.1, 0.25, STEEL);
    box('cp', 0.62, 0.7, right + 0.5, right + 6.1, 1.6, 1.75, STEEL);
    for (let k = 0; k < 9; k++) {
      const v = left + 0.3 + k * 0.28;
      box('cp', 1.2, 1.32, v, v + 0.28, 1 + k * 0.42, 1.5 + k * 0.42, k % 2 ? BLACK : YELLOW);
    }
    box('cp', 1, 1.5, left + 0.1, left + 0.5, -0.2, 1.1, YELLOW);
  }

  // The guards' striped umbrella just inside
  if (name !== 'Gate 3') {
    const [x, z] = point(3.6, name === 'Gate 1' ? 1.1 : left - 1.6);
    addGeometry('cp|campus', new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6).translate(x, y + 1.2, z), PLAIN);
    for (let i = 0; i < 8; i++) {
      const g = new THREE.ConeGeometry(1.3, 0.55, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4);
      addGeometry('cp|campus', g.translate(x, y + 2.45, z), CLOTH[i % 4]);
    }
  }
}
