// NUML Masjid: a low hall in pale stone cladding with a flat roof and deep cornice, a taller entrance block at the
// east end of the south front framed in blue tiles with a medallion over the door, and a slender minaret at the
// south-west corner with two balconies and a pointed cap.
import * as THREE from 'three';
import { Toon } from '../../core/toon.js';
import { addBox, toRgb } from '../geometry.js';
import { addGeometry } from './kit.js';
import { landmarkMeshes, WHITE } from './shared.js';

const CORNICE = toRgb('#ece8df');
const TRIM = toRgb('#5f8193');
const BLUE = toRgb('#1f5f8b');
const TURQUOISE = toRgb('#4aa3c8');
const GOLD = toRgb('#c99a3e');
const RED = toRgb('#b8432f');
const DOOR = toRgb('#1d1d1f');
const GLASS = toRgb('#3a4954');

const minaretMat = new Toon({ color: 0xe9e6df });
const goldMat = new Toon({ color: 0xc9a13e });
const railMat = new Toon({ color: 0x3b4144 });

export function masjid(b, id) {
  // The outline is the hall's rectangle: corner, along the front (u), toward the south front (v)
  const [o, e, , s] = b._p;
  const W = Math.hypot(e[0] - o[0], e[1] - o[1]);
  const D = Math.hypot(s[0] - o[0], s[1] - o[1]);
  const U = [(e[0] - o[0]) / W, (e[1] - o[1]) / W];
  const V = [(s[0] - o[0]) / D, (s[1] - o[1]) / D];
  const fr = (u, v) => [o[0] + u * U[0] + v * V[0], o[1] + u * U[1] + v * V[1]];
  const y = b.b;
  const box = (k, u0, u1, v0, v1, y0, y1, c) =>
    addBox(k + '|campus', fr, u0, u1, v0, v1, y + y0, y + y1, c, id);
  const hall = W - 7.5;

  box('pv', -0.4, W + 0.4, -0.4, D + 0.4, -0.5, 0.45, WHITE);
  // Prayer hall, then the lower east wing, each under a projecting flat roof
  box('lm', 0, hall, 0, D, 0.45, 6.6, WHITE);
  box('cp', -0.06, hall + 0.06, -0.06, D + 0.06, 6.2, 6.6, TRIM);
  box('cp', -0.45, hall + 0.45, -0.45, D + 0.45, 6.6, 7, CORNICE);
  box('lm', hall, W, 0, D - 3.5, 0.45, 5.4, WHITE);
  box('cp', hall, W + 0.4, -0.4, D - 3.1, 5.4, 5.75, CORNICE);
  // Tall windows along the hall
  for (const c of [3, 6.5, 10]) {
    box('cp', c - 0.5, c + 0.5, D, D + 0.04, 2.2, 4.8, GLASS);
    box('cp', c - 0.5, c + 0.5, -0.04, 0, 2.2, 4.8, GLASS);
  }
  for (const c of [4.5, 9, 13.5]) {
    box('cp', -0.04, 0, c - 0.5, c + 0.5, 2.2, 4.8, GLASS);
  }
  for (const c of [hall + 2, hall + 5]) {
    box('cp', c - 0.5, c + 0.5, -0.04, 0, 2, 4.2, GLASS);
  }

  // Entrance block: blue tile frame, dark doors and the medallion above them
  const p0 = hall + 0.7;
  const p1 = W - 0.6;
  const pm = (p0 + p1) / 2;
  const f = D + 0.5;
  box('lm', p0, p1, D - 4.8, f, 0.45, 8.3, WHITE);
  box('cp', p0 - 0.2, p1 + 0.2, D - 5, f + 0.2, 8.3, 8.6, CORNICE);
  box('cp', p0 + 0.35, p0 + 1.05, f, f + 0.08, 0.45, 7.75, BLUE);
  box('cp', p1 - 1.05, p1 - 0.35, f, f + 0.08, 0.45, 7.75, BLUE);
  box('cp', p0 + 0.35, p1 - 0.35, f, f + 0.08, 7.05, 7.75, BLUE);
  box('cp', p0 + 1.05, p0 + 1.3, f, f + 0.06, 0.45, 7.05, TURQUOISE);
  box('cp', p1 - 1.3, p1 - 1.05, f, f + 0.06, 0.45, 7.05, TURQUOISE);
  box('cp', p0 + 1.3, p1 - 1.3, f, f + 0.06, 6.8, 7.05, TURQUOISE);
  box('cp', pm - 1.3, pm + 1.3, f, f + 0.03, 0.45, 4.2, DOOR);
  box('cp', pm - 0.95, pm + 0.95, f, f + 0.06, 4.9, 6.5, BLUE);
  box('cp', pm - 0.55, pm + 0.55, f, f + 0.07, 5.25, 6.15, GOLD);
  box('cp', pm - 0.2, pm + 0.2, f, f + 0.08, 5.55, 5.85, RED);
  // The mosaic panel standing on the roof edge, with its round medallion, and the fabric canopy over the way in
  box('cp', pm - 2.3, pm + 2.3, f - 0.5, f, 8.6, 11.4, CORNICE);
  box('cp', pm - 2, pm + 2, f, f + 0.06, 8.8, 11.2, BLUE);
  box('cp', pm - 1.8, pm + 1.8, f + 0.06, f + 0.09, 8.95, 11.05, TURQUOISE);
  for (const [r, color] of [
    [0.95, BLUE],
    [0.78, GOLD],
    [0.5, BLUE],
    [0.2, RED],
  ]) {
    const g = new THREE.CylinderGeometry(r, r, 0.06, 28).rotateX(Math.PI / 2).rotateY(Math.atan2(V[0], V[1]));
    const [x, z] = fr(pm, f + 0.12 + (0.95 - r) * 0.06);
    addGeometry('cp|campus', g.translate(x, y + 10, z), color, id);
  }
  for (const [v0, v1, h] of [
    [0, 1.2, 4.4],
    [1.2, 2.4, 4.25],
    [2.4, 3.6, 4],
  ]) {
    box('cp', p0 - 0.6, p1 + 0.6, f + v0, f + v1, h, h + 0.06, CORNICE);
  }
  for (const u of [p0 - 0.4, p1 + 0.4]) {
    box('cp', u - 0.06, u + 0.06, f + 3.3, f + 3.42, -0.3, 4, CORNICE);
  }
  // Three steps up to the doors
  for (const [d, h] of [
    [1.2, 0.15],
    [0.8, 0.3],
    [0.4, 0.45],
  ]) {
    box('pv', pm - 2.1, pm + 2.1, f, f + d, -0.3, h, WHITE);
  }

  // Minaret by the south-west corner
  const [mx, mz] = fr(-2.4, D - 1.6);
  const part = (g, y0, mat = minaretMat) => {
    g.translate(mx, y + y0, mz);
    landmarkMeshes.push([g, mat]);
  };
  part(new THREE.CylinderGeometry(2.1, 2.2, 0.9, 28), 0.05);
  part(new THREE.CylinderGeometry(0.85, 0.95, 12.1, 20), 6.55);
  part(new THREE.CylinderGeometry(1.25, 1.25, 0.9, 20), 0.95);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    part(
      new THREE.CylinderGeometry(0.025, 0.025, 0.9, 5).translate(2 * Math.cos(a), 0, 2 * Math.sin(a)),
      0.95,
      railMat,
    );
  }
  part(new THREE.TorusGeometry(2, 0.03, 5, 40).rotateX(Math.PI / 2), 1.4, railMat);
  part(new THREE.TorusGeometry(2, 0.02, 5, 40).rotateX(Math.PI / 2), 0.85, railMat);
  part(new THREE.CylinderGeometry(1.3, 1.05, 0.45, 20), 12.83);
  part(new THREE.CylinderGeometry(1.25, 1.25, 0.55, 20), 13.33);
  part(new THREE.CylinderGeometry(0.7, 0.8, 5.6, 20), 16.4);
  part(new THREE.CylinderGeometry(1.1, 0.9, 0.4, 20), 19.4);
  part(new THREE.CylinderGeometry(0.6, 0.65, 2.2, 20), 20.7);
  part(new THREE.ConeGeometry(0.72, 4.2, 20), 23.9);
  part(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), 26.4, goldMat);
  const crescent = new THREE.TorusGeometry(0.24, 0.04, 6, 16, Math.PI * 1.3);
  crescent.rotateZ(Math.PI * 0.85);
  part(crescent, 27.05, goldMat);
}
