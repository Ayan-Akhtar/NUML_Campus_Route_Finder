// Car-parking shelters: long curved fabric roofs slung from tall white masts with cables; and the white two-peaked tent
// over the benches by the masjid footpath
import * as THREE from 'three';
import { orientedBox } from '../../core/math.js';
import { addBox, addQuad, cross3, sub3, toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { addGeometry } from './kit.js';
import { frame, WHITE } from './shared.js';

const FABRIC = toRgb('#eadfcd');
const UNDER = toRgb('#c9bda8');
const TENT = toRgb('#f5f3ef');
const MAST = toRgb('#e9e9e6');
const { PI, sin, hypot } = Math;

// Both sides of a quad, the lower one shaded
function cloth(a, b, c, d, color, under, id) {
  let n = cross3(sub3(b, a), sub3(d, a));
  const l = hypot(...n) * Math.sign(n[1]) || 1;
  n = n.map(q => q / l);
  addQuad('cp|campus', a, b, c, d, n, color, id);
  const drop = p => [p[0], p[1] - 0.05, p[2]];
  addQuad(
    'cp|campus',
    ...[a, b, c, d].map(drop),
    n.map(q => -q),
    under,
    id,
  );
}

// A thin tube from one [x, y, z] to another
function cable(a, b, r, color, id) {
  const up = new THREE.Vector3(0, 1, 0);
  const d = new THREE.Vector3(...sub3(b, a));
  const g = new THREE.CylinderGeometry(r, r, d.length(), 5).applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()),
  );
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  addGeometry('cp|campus', g, color, id);
}

export function shelter(b, id) {
  const o = orientedBox(b._p);
  const at = frame(o.cx, o.cz, o.a);
  const y = groundHeight(o.cx, o.cz);
  const bays = Math.max(1, Math.round(o.L / 8));
  const step = o.L / bays;
  const up = (u, v, h) => {
    const [x, z] = at(u, v);
    return [x, y + h, z];
  };
  const w = o.W / 2;
  // Height of the cloth: an arch across the bays that also dips between the masts
  const top = (u, v) => 2.5 + 0.75 * Math.cos((v / w) * 1.2) - 0.22 * sin((((u + o.L / 2) / step) % 1) * PI);
  const us = Array.from({ length: bays * 3 + 1 }, (_, i) => -o.L / 2 + (i * step) / 3);
  const vs = [-1, -0.5, 0, 0.5, 1].map(q => q * w);
  for (let i = 1; i < us.length; i++) {
    for (let j = 1; j < vs.length; j++) {
      const p = (u, v) => up(u, v, top(u, v));
      cloth(
        p(us[i - 1], vs[j - 1]),
        p(us[i], vs[j - 1]),
        p(us[i], vs[j]),
        p(us[i - 1], vs[j]),
        FABRIC,
        UNDER,
        id,
      );
    }
  }
  for (let k = 0; k <= bays; k++) {
    const u = Math.min(o.L / 2 - 0.15, Math.max(-o.L / 2 + 0.15, -o.L / 2 + k * step));
    addBox('cp|campus', (a, c) => at(u + a, c), -0.08, 0.08, -0.08, 0.08, y - 0.3, y + 4.6, MAST, id);
    for (const s of [-1, 1]) {
      cable(up(u, 0, 4.5), up(u, s * w * 0.92, top(u, w)), 0.025, MAST, id);
    }
  }
}

export function tent(b, id) {
  const o = orientedBox(b._p);
  const at = frame(o.cx, o.cz, o.a);
  const y = groundHeight(o.cx, o.cz);
  const up = (u, v, h) => {
    const [x, z] = at(u, v);
    return [x, y + h, z];
  };
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-o.L / 2, 0] : [0, o.L / 2];
    const c = (u0 + u1) / 2;
    const w = o.W / 2;
    const n = 5;
    // Each side sweeps up to the peak in a curve
    const ring = t => {
      const h = 2.35 + 1.9 * (1 - t) ** 2.2;
      const q = (u, v) => up(c + (u - c) * t, v * t, h);
      return [q(u0, -w), q(u1, -w), q(u1, w), q(u0, w)];
    };
    for (let k = 0; k < n; k++) {
      const [p, q] = [ring((k + 0.02) / n), ring((k + 1) / n)];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        cloth(p[i], p[j], q[j], q[i], TENT, WHITE, id);
      }
    }
    for (const [u, v] of [
      [u0, -w],
      [u1, -w],
      [u1, w],
      [u0, w],
    ]) {
      cable(up(u, v, -0.2), up(u, v, 2.35), 0.05, MAST, id);
    }
  }
}
