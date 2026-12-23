// Small hand-placed things: water coolers, benches, rooftop solar panels, and basketball hoops with a badminton net
// on the campus court
import * as THREE from 'three';
import { orientedBox, pointInPolygon, toPoints } from '../../core/math.js';
import { Toon } from '../../core/toon.js';
import { buildings } from '../buildings.js';
import { campus } from '../data.js';
import { groundHeight } from '../heights.js';
import { makeCanvas } from '../textures.js';
import { CAMPUS_OUTLINE, addBox, addQuad, cross3, sub3, toRgb } from '../geometry.js';
import { signboard } from './fork.js';
import { addBarrier } from '../barriers.js';
import { Face, addGeometry, palm, topiary } from './kit.js';
import { frame, landmarkMeshes, WHITE } from './shared.js';

const STEEL = toRgb('#c3c7cc');
const COOLER_BLUE = toRgb('#2f6fb0');
const DARK = toRgb('#3b3d40');
const POLE = toRgb('#6d7278');
const BIN = toRgb('#1f9460');
const SIGN_BLUE = toRgb('#1e62a8');
const RAILING = toRgb('#2f8a5f');
const IRON = toRgb('#1e2a28');
// Colours of each kind of bench: frame and slats
const BENCHES = { bench: [DARK, WHITE], ironbench: [IRON, IRON], greenbench: [RAILING, toRgb('#d07a3c')] };
const SLAT = toRgb('#c76a49');
const TIMBER = toRgb('#94683f');
const STONE = toRgb('#8f938f');
const KERB_YELLOW = toRgb('#e8b923');
const KERB_BLACK = toRgb('#1f1f21');
const DUGOUT = toRgb('#2b5fa8');
const CONCRETE = toRgb('#b9b5ab');
const netMat = new Toon({ color: 0x2a2a2a, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
const cageMat = new Toon({
  color: 0x2f6b3a,
  transparent: true,
  opacity: 0.35,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const fenceMat = new Toon({
  color: 0x9aa0a6,
  transparent: true,
  opacity: 0.3,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const MIRROR = toRgb('#a9bcc6');
const FASCIA = toRgb('#2c5aa0');
const SHEET = toRgb('#8d877c');
const PAD = toRgb('#2a2b2e');
const RUST = toRgb('#a8604f');
const RED = toRgb('#c8342c');
const BRICK = [0.9, 0.85, 0.8];

for (const [k, x, z, a] of campus.P || []) {
  const fr = frame(x, z, a);
  const y = groundHeight(x, z);
  if (k === 'cooler') {
    addBox('cp|campus', fr, -0.38, 0.38, -0.3, 0.3, y - 0.1, y + 1.3, STEEL, -1);
    addBox('cp|campus', fr, -0.4, 0.4, -0.32, 0.32, y + 1.3, y + 1.38, WHITE, -1);
    addBox('cp|campus', fr, -0.3, 0.3, -0.33, 0.33, y + 0.55, y + 1.15, COOLER_BLUE, -1);
    addBox('cp|campus', fr, -0.05, 0.05, -0.42, 0.42, y + 0.95, y + 1.02, DARK, -1);
  } else if (k === 'umbrella') {
    topiary(x, z, [
      [1.9, 2.5],
      [1.3, 1.5],
    ]);
    addBox('cp|campus', fr, -0.12, 0.12, -0.12, 0.12, y - 0.1, y + 0.9, WHITE, -1);
  } else if (k === 'board') {
    signboard(x, z, a, 4);
  } else if (k === 'cafesign') {
    cafeSign(new Face(fr(-1.1, 0), fr(1.1, 0), y));
  } else if (k === 'dracaena') {
    // A clump of leafy heads on bare stems of different heights
    for (const [dx, dz, h] of [
      [0, 0, 2.5],
      [0.3, 0.4, 1.5],
      [0.7, -0.4, 1.8],
      [-0.6, 0.5, 0.9],
    ]) {
      palm(x + dx, z + dz, h, 1.4, 0.09);
    }
  } else if (k === 'handpump') {
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    box(-0.9, 0.5, -0.4, 0.4, y - 0.2, y + 0.12, CONCRETE);
    box(-0.25, 0.25, -0.25, 0.25, y + 0.1, y + 0.6, CONCRETE);
    box(-0.07, 0.07, -0.07, 0.07, y + 0.6, y + 1.15, POLE);
    box(-0.4, 0, -0.04, 0.04, y + 0.85, y + 0.93, POLE);
    box(-0.04, 0.65, -0.03, 0.03, y + 1.15, y + 1.2, POLE);
  } else if (k === 'generator') {
    generatorHut(fr, y);
  } else if (k === 'nosmoking') {
    // A white board on two blue posts, lettered on both sides
    for (const f of [new Face(fr(-1, 0), fr(1, 0), y), new Face(fr(1, 0), fr(-1, 0), y)]) {
      f.box('cp', 0.1, 0.2, -0.05, 0.05, -0.3, 2.4, SIGN_BLUE);
      f.box('cp', 1.8, 1.9, -0.05, 0.05, -0.3, 2.4, SIGN_BLUE);
      f.box('cp', 0, 2, -0.03, 0.03, 1.5, 2.35, WHITE);
      f.text(['This is a', 'No Smoking University'], 1, 1.92, 0.28, { v: 0.04 });
    }
  } else if (k === 'bin') {
    addBox('cp|campus', fr, -0.28, 0.28, -0.28, 0.28, y + 0.1, y + 0.95, BIN, -1);
    addBox('cp|campus', fr, -0.33, 0.33, -0.33, 0.33, y + 0.95, y + 1.05, BIN, -1);
  } else if (k === 'mast') {
    // Floodlights on a ring at the top of a tall pole
    addGeometry('cp|campus', new THREE.CylinderGeometry(0.1, 0.2, 18, 10).translate(x, y + 8.8, z), POLE);
    addGeometry('cp|campus', new THREE.CylinderGeometry(1.1, 0.5, 0.5, 14).translate(x, y + 17.9, z), POLE);
  } else if (k === 'yucca') {
    for (const [dx, dz, h] of [
      [0, 0, 1.1],
      [1.1, 0.5, 0.6],
      [-0.7, 0.9, 0.5],
    ]) {
      palm(x + dx, z + dz, h, 1.5);
    }
  } else if (k === 'slatbench') {
    // Orange slats between two curved iron sides
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    for (const u of [-0.8, 0.8]) {
      box(u - 0.05, u + 0.05, -0.32, 0.4, y - 0.1, y + 0.1, DARK);
      box(u - 0.05, u + 0.05, -0.06, 0.12, y + 0.1, y + 0.4, DARK);
      box(u - 0.05, u + 0.05, 0.24, 0.36, y + 0.34, y + 0.95, DARK);
    }
    for (const v of [-0.28, -0.1, 0.08]) {
      box(-1.1, 1.1, v, v + 0.15, y + 0.4, y + 0.46, SLAT);
    }
    for (const h of [0.58, 0.78]) {
      box(-1.1, 1.1, 0.18, 0.24, y + h, y + h + 0.15, SLAT);
    }
  } else if (k === 'picnic') {
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    box(-0.9, 0.9, -0.42, 0.42, y + 0.7, y + 0.76, TIMBER);
    for (const v of [-0.8, 0.8]) {
      box(-0.9, 0.9, v - 0.14, v + 0.14, y + 0.42, y + 0.47, TIMBER);
    }
    for (const u of [-0.65, 0.65]) {
      box(u - 0.04, u + 0.04, -0.8, 0.8, y + 0.34, y + 0.41, IRON);
      box(u - 0.04, u + 0.04, -0.06, 0.06, y - 0.1, y + 0.7, IRON);
    }
  } else if (k === 'ringbench') {
    // Four curved stone seats in a ring
    for (let i = 0; i < 4; i++) {
      const from = a + (i * Math.PI) / 2 + 0.12;
      const seat = new THREE.Shape();
      seat.absarc(0, 0, 1.6, from, from + Math.PI / 2 - 0.24, false);
      seat.absarc(0, 0, 1.15, from + Math.PI / 2 - 0.24, from, true);
      const g = new THREE.ExtrudeGeometry(seat, { depth: 0.1, bevelEnabled: false, curveSegments: 7 });
      addGeometry('cp|campus', g.rotateX(-Math.PI / 2).translate(x, y + 0.38, z), STONE);
      for (const t of [0.22, Math.PI / 2 - 0.46]) {
        const leg = new THREE.CylinderGeometry(0.13, 0.17, 0.5, 8);
        const at = from + t;
        addGeometry(
          'cp|campus',
          leg.translate(x + 1.37 * Math.cos(at), y + 0.15, z - 1.37 * Math.sin(at)),
          STONE,
        );
      }
    }
  } else if (k === 'goal') {
    // A small white football goal, its mouth towards +v and the net sloping back
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    for (const u of [-1.5, 1.5]) {
      box(u - 0.04, u + 0.04, -0.04, 0.04, y - 0.1, y + 1.9, WHITE);
      box(u - 0.03, u + 0.03, -1.1, 0.04, y, y + 0.05, WHITE);
    }
    box(-1.54, 1.54, -0.04, 0.04, y + 1.86, y + 1.94, WHITE);
    box(-1.5, 1.5, -1.1, -1.06, y, y + 0.05, WHITE);
    const net = new THREE.PlaneGeometry(3, 2.1).rotateX(-0.5).translate(0, 0.95, -0.5).rotateY(-a);
    landmarkMeshes.push([net.translate(x, y, z), netMat]);
  } else if (k === 'dugout') {
    // A blue dugout open towards +v, with a bench inside
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    box(-2.2, 2.2, -0.9, -0.75, y - 0.1, y + 2.1, DUGOUT);
    for (const u of [-2.2, 2.05]) {
      box(u, u + 0.15, -0.9, 0.6, y - 0.1, y + 2.1, DUGOUT);
    }
    box(-2.3, 2.3, -1, 0.8, y + 2.1, y + 2.22, DUGOUT);
    box(-2, 2, -0.7, -0.3, y + 0.42, y + 0.48, WHITE);
    addBarrier(fr(-2.2, -0.8), fr(2.2, -0.8), y + 2.2);
  } else if (k === 'battingnet') {
    // A long cage of green netting on poles over a concrete strip, for batting practice
    const box = (...q) => addBox('cp|campus', fr, ...q, -1);
    box(-10, 10, -1.2, 1.2, y - 0.1, y + 0.04, CONCRETE);
    for (let u = -10; u <= 10; u += 4) {
      for (const v of [-1.6, 1.6]) {
        box(u - 0.04, u + 0.04, v - 0.04, v + 0.04, y - 0.1, y + 3.2, POLE);
      }
      box(u - 0.03, u + 0.03, -1.6, 1.6, y + 3.17, y + 3.23, POLE);
    }
    for (const v of [-1.6, 1.6]) {
      box(-10, 10, v - 0.03, v + 0.03, y + 3.17, y + 3.23, POLE);
      const side = new THREE.PlaneGeometry(20, 3.2).translate(0, 1.6, v).rotateY(-a);
      landmarkMeshes.push([side.translate(x, y, z), cageMat]);
    }
    const top = new THREE.PlaneGeometry(20, 3.2)
      .rotateX(-Math.PI / 2)
      .translate(0, 3.2, 0)
      .rotateY(-a);
    landmarkMeshes.push([top.translate(x, y, z), cageMat]);
    const end = new THREE.PlaneGeometry(3.2, 3.2)
      .rotateY(Math.PI / 2)
      .translate(10, 1.6, 0)
      .rotateY(-a);
    landmarkMeshes.push([end.translate(x, y, z), cageMat]);
    addBarrier(fr(-10, -1.6), fr(10, -1.6), y + 3.2);
    addBarrier(fr(-10, 1.6), fr(10, 1.6), y + 3.2);
  } else if (k === 'outdoorgym') {
    outdoorGym(fr, x, z, a, y);
  } else if (BENCHES[k]) {
    const [metal, slat] = BENCHES[k];
    const key = k === 'bench' ? 'wd|campus' : 'cp|campus';
    for (const u of [-0.75, 0.75]) {
      addBox('cp|campus', fr, u - 0.04, u + 0.04, -0.22, 0.22, y - 0.1, y + 0.42, metal, -1);
      addBox('cp|campus', fr, u - 0.04, u + 0.04, 0.16, 0.22, y + 0.42, y + 0.95, metal, -1);
    }
    addBox(key, fr, -0.95, 0.95, -0.24, 0.24, y + 0.42, y + 0.48, slat, -1);
    addBox(key, fr, -0.95, 0.95, 0.2, 0.25, y + 0.58, y + 0.92, slat, -1);
  }
}

// The blue board on two posts with an arrow, the name and a plate: the way to the cafeteria from the walk
function cafeSign(f) {
  const [c, g] = makeCanvas(512, 136);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 136);
  g.fillStyle = '#1763b0';
  g.fillRect(6, 6, 500, 124);
  g.fillStyle = '#ffffff';
  g.font = 'bold 58px Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Cafeteria', 252, 72);
  g.beginPath();
  for (const p of [
    [24, 68],
    [64, 34],
    [64, 58],
    [108, 58],
    [108, 78],
    [64, 78],
    [64, 102],
  ]) {
    g.lineTo(...p);
  }
  g.fill();
  g.fillRect(398, 24, 92, 88);
  for (const [r, color] of [
    [32, '#1c2a3c'],
    [24, '#ffffff'],
    [15, '#c9d2dc'],
  ]) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(444, 68, r, 0, Math.PI * 2);
    g.fill();
  }
  for (const u of [0.32, f.len - 0.32]) {
    f.box('cp', u - 0.05, u + 0.05, -0.12, -0.02, -0.3, 1.65, SIGN_BLUE);
  }
  f.box('cp', 0, f.len, -0.02, 0.02, 1.1, 1.68, SIGN_BLUE);
  f.picture(c, f.len / 2, 1.39, f.len, 0.58, 0.03);
}

// A small white hut for the generator: a rust-coloured roof slab, brick on its side towards the road, and double doors
// under a hood at the top of two steps
function generatorHut(fr, y) {
  const at = ([a, b], [c, d]) => new Face(fr(a, b), fr(c, d), y);
  const front = at([-2, 1.8], [2, 1.8]);
  const side = at([-2, -1.8], [-2, 1.8]);
  front.box('cp', 0, 4, -3.6, 0, -0.5, 3.1, WHITE);
  front.box('cp', -0.35, 4.35, -3.95, 0.45, 3.1, 3.45, RUST);
  side.box('bk', 0, 3.3, 0, 0.06, -0.4, 3.05, BRICK);
  front.box('cp', 1.2, 2.9, 0, 0.04, 0.35, 2.3, PAD);
  front.box('cp', 2.03, 2.07, 0.04, 0.07, 0.35, 2.3, POLE);
  front.box('cp', 1, 3.1, 0, 0.4, 2.45, 2.75, POLE);
  front.box('cp', 1.1, 3, 0, 0.8, -0.3, 0.17, CONCRETE);
  front.box('cp', 1.1, 3, 0, 0.4, -0.3, 0.34, CONCRETE);
  for (const [f, u] of [
    [front, 0.35],
    [front, 0.65],
    [side, 2.6],
    [side, 2.95],
  ]) {
    f.box('cp', u - 0.1, u + 0.1, 0.06, 0.26, 0.5, 1.1, RED);
    f.box('cp', u - 0.04, u + 0.04, 0.1, 0.2, 1.1, 1.22, PAD);
  }
  front.solid(0, 4, -3.6, 0, 3);
}

// Yellow and black painted kerbs
for (const l of campus.L) {
  if (l.k !== 'kerb') {
    continue;
  }
  const p = toPoints(l.p);
  for (let i = 1; i < p.length; i++) {
    const f = new Face(p[i - 1], p[i], 0);
    const n = Math.max(1, Math.round(f.len / 0.75));
    const step = f.len / n;
    for (let k = 0; k < n; k++) {
      f.floor = groundHeight(...f.at((k + 0.5) * step));
      f.box('cp', k * step, (k + 1) * step, -l.w / 2, l.w / 2, -0.3, 0.2, k % 2 ? KERB_BLACK : KERB_YELLOW);
    }
  }
}

// Concrete terraces climbing from the sunken sports ground to the ground around it: the line runs with the ground on its
// left, and its width is the level of the ground
for (const l of campus.L) {
  if (l.k !== 'terrace') {
    continue;
  }
  const p = toPoints(l.p);
  for (let i = 1; i < p.length; i++) {
    const f = new Face(p[i - 1], p[i], l.w);
    const n = Math.max(1, Math.round(f.len / 4));
    const step = f.len / n;
    for (let k = 0; k < n; k++) {
      const [u0, u1] = [k * step, (k + 1) * step];
      const rise = groundHeight(...f.at((u0 + u1) / 2, 1)) - l.w;
      const rows = Math.round(rise / 0.4);
      for (let r = 0; r < rows; r++) {
        f.box('cp', u0, u1 + 0.01, -(rows - r) * 0.8, 0, -0.6, ((r + 1) * rise) / rows, CONCRETE);
      }
    }
  }
}

// Green steel railings
for (const l of campus.L) {
  if (l.k !== 'railing') {
    continue;
  }
  const p = toPoints(l.p);
  for (let i = 1; i < p.length; i++) {
    const f = new Face(p[i - 1], p[i], 0);
    const n = Math.max(1, Math.round(f.len / 2.2));
    const step = f.len / n;
    for (let k = 0; k < n; k++) {
      const [u0, u1] = [k * step, (k + 1) * step];
      f.floor = groundHeight(...f.at((u0 + u1) / 2));
      for (const y of [0.25, 1.2]) {
        f.box('cp', u0, u1, -0.025, 0.025, y, y + 0.05, RAILING);
      }
      for (const u of [u0, u1]) {
        f.box('cp', u - 0.035, u + 0.035, -0.035, 0.035, -0.3, 1.32, RAILING);
      }
      for (let u = u0 + 0.18; u < u1 - 0.1; u += 0.18) {
        f.box('cp', u - 0.012, u + 0.012, -0.012, 0.012, 0.25, 1.2, RAILING);
      }
    }
    addBarrier(p[i - 1], p[i], groundHeight(...p[i]) + 1.2);
  }
}

// Rows of tilted solar panels over the flat roofs that carry them, called once the landmarks have set their heights
const PANEL = toRgb('#22385a');
export function solarPanels() {
  for (const b of buildings) {
    if (!b.sp) {
      continue;
    }
    const ob = orientedBox(b._p);
    const fr = frame(ob.cx, ob.cz, ob.a);
    const y = b.b + b.h + 0.2;
    const inside = (u, v) =>
      pointInPolygon(...fr(u, v), b._p) && !(b._well?.length && pointInPolygon(...fr(u, v), b._well));
    for (let v = -ob.W / 2 + 1.6; v <= ob.W / 2 - 1.6; v += 2.6) {
      for (let u = -ob.L / 2 + 1.2; u + 2 <= ob.L / 2 - 1.2; u += 2.1) {
        if (![-0.8, 2.8].every(du => [-1.6, 1.6].every(dv => inside(u + du, v + dv)))) {
          continue;
        }
        const [a, c, d, e] = [fr(u, v - 0.8), fr(u + 2, v - 0.8), fr(u + 2, v + 0.8), fr(u, v + 0.8)];
        const A = [a[0], y, a[1]];
        const B = [c[0], y, c[1]];
        const C = [d[0], y + 0.7, d[1]];
        const Q = [e[0], y + 0.7, e[1]];
        const n = cross3(sub3(B, A), sub3(Q, A));
        const l = Math.hypot(...n) * Math.sign(n[1]);
        addQuad('cp|campus', A, B, C, Q, [n[0] / l, n[1] / l, n[2] / l], PANEL, -1);
      }
    }
  }
}

const rimMat = new Toon({ color: 0xe0601e });

for (const a of campus.A) {
  if (a.k !== 'court' || a.s !== 'basketball' || !a.x) {
    continue;
  }
  const [cx, cz, L, W, an] = a.x;
  const fr = frame(cx, cz, an);
  const y = groundHeight(cx, cz);
  const cl = Math.min(28, L - 2) / 2;
  const cw = Math.min(15, W - 2) / 2;
  for (const q of [-1, 1]) {
    // Post behind the baseline, an arm over it, the backboard and the rim
    const post = q * (cl + 1);
    const board = q * (cl - 1.2);
    addBox('cp|campus', fr, post - 0.09, post + 0.09, -0.09, 0.09, y - 0.2, y + 3.4, POLE, -1);
    addBox(
      'cp|campus',
      fr,
      Math.min(post, board),
      Math.max(post, board),
      -0.06,
      0.06,
      y + 3.2,
      y + 3.32,
      POLE,
      -1,
    );
    addBox('cp|campus', fr, board - 0.03, board + 0.03, -0.9, 0.9, y + 2.9, y + 3.95, WHITE, -1);
    const rim = new THREE.TorusGeometry(0.23, 0.02, 6, 18).rotateX(Math.PI / 2);
    const [rx, rz] = fr(q * (cl - 1.575), 0);
    rim.translate(rx, y + 3.05, rz);
    landmarkMeshes.push([rim, rimMat]);
  }
  if (pointInPolygon(cx, cz, CAMPUS_OUTLINE)) {
    // Badminton net strung across the middle
    for (const q of [-1, 1]) {
      addBox(
        'cp|campus',
        fr,
        -0.04,
        0.04,
        q * (cw + 0.4) - 0.04,
        q * (cw + 0.4) + 0.04,
        y - 0.1,
        y + 1.55,
        POLE,
        -1,
      );
    }
    addBox('cp|campus', fr, -0.02, 0.02, -cw - 0.4, cw + 0.4, y + 1.5, y + 1.55, WHITE, -1);
    const net = new THREE.PlaneGeometry(cw * 2 + 0.8, 0.7).rotateY(-an - Math.PI / 2);
    net.translate(cx, y + 1.15, cz);
    landmarkMeshes.push([net, netMat]);
  }
}

// An open shed against a wall at v = 0: a barrel roof of sheeting on steel arches and posts over a concrete floor, a
// mirror wall above a white ledge, weight benches, racks and plates, and a chain-link fence round its open sides
function outdoorGym(fr, x, z, a, y) {
  const [L, D, EAVE, RISE] = [8, 7, 3.2, 1];
  const box = (...q) => addBox('cp|campus', fr, ...q, -1);
  const at = (u, v, h) => {
    const [px, pz] = fr(u, v);
    return [px, y + h, pz];
  };
  const roof = v => EAVE + RISE * Math.sin((Math.PI * v) / (D + 0.4));
  box(-L, L, 0, D + 0.4, y - 0.3, y + 0.1, CONCRETE);
  box(-L + 0.5, L - 0.5, 0.05, 0.4, y, y + 0.6, WHITE);
  addBox('gl|campus', fr, -L + 0.7, L - 0.7, 0.04, 0.08, y + 0.6, y + 2.5, MIRROR, -1);
  for (let u = -L + 0.6; u <= L - 0.5; u += (2 * L - 1.2) / 4) {
    box(u - 0.15, u + 0.15, 0.04, 0.12, y + 0.6, y + 2.6, WHITE);
  }
  // The roof, seen from above and below, and an arch under it at every post
  const n = 12;
  const [cu, su] = [Math.cos(a), Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const [v0, v1] = [((D + 0.4) * i) / n, ((D + 0.4) * (i + 1)) / n];
    const q = [
      at(-L - 0.3, v0, roof(v0)),
      at(L + 0.3, v0, roof(v0)),
      at(L + 0.3, v1, roof(v1)),
      at(-L - 0.3, v1, roof(v1)),
    ];
    const slope = (roof(v1) - roof(v0)) / (v1 - v0);
    const len = Math.hypot(1, slope);
    const nv = [-su * (-slope / len), 1 / len, cu * (-slope / len)];
    for (const s of [1, -1]) {
      addQuad(
        'cp|campus',
        ...q,
        nv.map(c => c * s),
        SHEET,
        -1,
      );
    }
    for (let u = -L; u <= L; u += 4) {
      const r = [
        at(u, v0, roof(v0) - 0.02),
        at(u, v1, roof(v1) - 0.02),
        at(u, v1, roof(v1) - 0.32),
        at(u, v0, roof(v0) - 0.32),
      ];
      for (const s of [1, -1]) {
        addQuad('cp|campus', ...r, [cu * s, 0, su * s], POLE, -1);
      }
    }
  }
  for (let u = -L; u <= L; u += 4) {
    box(u - 0.07, u + 0.07, D - 0.07, D + 0.07, y, y + EAVE, POLE);
  }
  box(-L - 0.3, L + 0.3, D + 0.4, D + 0.5, y + EAVE - 0.3, y + EAVE + 0.05, FASCIA);
  // Equipment: flat benches, power racks, plate trees and a dumbbell rack along the mirror
  for (const [u, v] of [
    [-5, 3],
    [-1.5, 4.2],
    [3, 3],
    [6, 4.5],
  ]) {
    box(u - 0.6, u + 0.6, v - 0.15, v + 0.15, y + 0.35, y + 0.47, PAD);
    for (const e of [-0.45, 0.45]) {
      box(u + e - 0.04, u + e + 0.04, v - 0.12, v + 0.12, y, y + 0.35, POLE);
    }
  }
  for (const u of [-6.5, 1]) {
    for (const [du, dv] of [
      [-0.6, 1.4],
      [0.6, 1.4],
      [-0.6, 2.4],
      [0.6, 2.4],
    ]) {
      box(u + du - 0.04, u + du + 0.04, dv - 0.04, dv + 0.04, y, y + 2.2, PAD);
    }
    box(u - 0.7, u + 0.7, 1.35, 1.45, y + 2.15, y + 2.25, PAD);
    box(u - 0.7, u + 0.7, 2.35, 2.45, y + 2.15, y + 2.25, PAD);
    box(u - 1.1, u + 1.1, 1.87, 1.93, y + 1.3, y + 1.35, STEEL);
  }
  for (const [u, v] of [
    [-3, 5.6],
    [4.5, 1.6],
  ]) {
    box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, y, y + 1.2, POLE);
    for (const h of [0.35, 0.75]) {
      for (const s of [-1, 1]) {
        const [px, pz] = fr(u + s * 0.12, v);
        const g = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14).rotateZ(Math.PI / 2).rotateY(-a);
        addGeometry('cp|campus', g.translate(px, y + h, pz), PAD);
      }
    }
  }
  box(-2.2, 0.2, 0.5, 0.95, y, y + 0.8, PAD);
  // The fence: along the open side, and across the far end; the near end is the way in
  const F = 2.6;
  const side = new THREE.PlaneGeometry(2 * L + 1.2, F).translate(0, F / 2, D + 1.2).rotateY(-a);
  landmarkMeshes.push([side.translate(x, y, z), fenceMat]);
  const end = new THREE.PlaneGeometry(D + 1.2, F)
    .rotateY(Math.PI / 2)
    .translate(-L - 0.6, F / 2, (D + 1.2) / 2)
    .rotateY(-a);
  landmarkMeshes.push([end.translate(x, y, z), fenceMat]);
  for (let u = -L - 0.6; u <= L + 0.6; u += (2 * L + 1.2) / 6) {
    box(u - 0.04, u + 0.04, D + 1.16, D + 1.24, y - 0.1, y + F, POLE);
  }
  box(-L - 0.6, L + 0.6, D + 1.17, D + 1.23, y + F - 0.05, y + F + 0.02, POLE);
  addBarrier(fr(-L - 0.6, D + 1.2), fr(L + 0.6, D + 1.2), y + F);
  addBarrier(fr(-L - 0.6, 0), fr(-L - 0.6, D + 1.2), y + F);
}
