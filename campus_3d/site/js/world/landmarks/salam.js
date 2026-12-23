// Salam Block and the Jinnah Auditorium: pale panelled walls. Two flat wings with maroon-framed windows stand each side of
// a curved entrance on four piers, and a ribbed dome rises behind it.
import * as THREE from 'three';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { Face, addGeometry, emblem, faceOf, palm, pot, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const PANEL = toRgb('#eceae4');
const CREAM = toRgb('#e6d9bd');
const MAROON = toRgb('#9c4038');
const PANE = toRgb('#23282d');
const PLINTH = toRgb('#2b2b2d');
const STEEL = toRgb('#c3c7cc');
const RIB = toRgb('#d58a6a');
const BRICK = [0.9, 0.85, 0.8];
const STONE = toRgb('#bdb9b2');
const SOIL = toRgb('#5a4632');
const PINK = [1.15, 0.95, 0.9];
const H = 8;
const RISE = 0.5;
const OPEN = 3.5;
const STEP = 0.3;
// The entrance notch in the outline: how far in from each end of the front, and how deep
const NOTCH = { inset: 9.6, depth: 2.6 };

// Two windows, one over the other, between maroon posts under a maroon lintel
function frame(f, c) {
  const w = 1.9;
  for (const s of [-1, 1]) {
    f.box('cp', c + s * (w + 0.4) - 0.4, c + s * (w + 0.4) + 0.4, 0, 0.3, -0.4, 6.4, MAROON);
  }
  f.box('cp', c - w - 1.1, c + w + 1.1, 0, 0.5, 6.4, 6.85, MAROON);
  f.glass(c - w, c + w, 4.1, 6.4, 3, 2, 0.08, PANE);
  f.glass(c - w, c + w, 0.6, 2.7, 3, 2, 0.08, PANE);
}

export function salam(b, id) {
  const floor = stand(b, [152, 2], H);
  shell(b, id, 'cl', PANEL, { rim: RISE, cap: PANEL });
  const [a, c] = [
    [139.5, -3.5],
    [166, 2.5],
  ];
  const front = new Face(a, c, floor, id);
  const L = front.len;
  const [p0, p1] = [NOTCH.inset, L - NOTCH.inset];
  const mid = L / 2;

  // Every other wall has plain windows on both floors
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const inFront = [p, q].every(([x, z]) => {
      const v = (x - a[0]) * -front.U[1] + (z - a[1]) * front.U[0];
      return v > -NOTCH.depth - 0.5;
    });
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    if (inFront || f.len < 5) {
      return;
    }
    const n = Math.floor(f.len / 4);
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * f.len) / n;
      for (const y of [1, 4.6]) {
        f.glass(u - 0.9, u + 0.9, y, y + 1.6, 2, 1, 0.06, PANE);
      }
    }
  });

  // The back of the auditorium, facing Ghalib Block: one long curve of brick with the emblem, under a projecting roof,
  // between pink pilasters
  const stage = faceOf(b, id, floor, 162.8, -49.1);
  const S = stage.len;
  const out = u => 2.4 * (1 - ((u - S / 2) / (S / 2)) ** 2);
  const parts = 16;
  for (let i = 0; i < parts; i++) {
    const [u0, u1] = [i, i + 1].map(k => (k * S) / parts);
    const part = new Face(stage.at(u0, out(u0)), stage.at(u1, out(u1)), floor, id);
    part.box('bk', 0, part.len, -2.6, 0, -5, H + 0.6, BRICK);
    part.box('cp', -0.1, part.len + 0.1, -2.6, 0.9, H + 0.6, H + 1, CREAM);
    part.solid(0, part.len, -0.3, 0);
  }
  stage.picture(
    emblem({ ring: '#e9e2d2', ink: '#5a3527', field: '#e9e2d2', disc: '#5a3527', mark: '#e9e2d2' }),
    S / 2,
    5.2,
    3,
    3,
    2.5,
  );
  for (const [x, z] of [
    [152.3, -45],
    [172.4, -44],
    [168.2, -27],
    [150.5, -31],
  ]) {
    const f = faceOf(b, id, floor, x, z);
    for (let u = 0.4; u < f.len; u += 3.8) {
      f.box('bk', u - 0.35, u + 0.35, 0, 0.35, -1.5, H, PINK);
    }
  }

  // The side wing facing Rumi Block across the road: brick, with barred windows on both floors between white posts
  const brick = faceOf(b, id, floor, 134.7, -12);
  brick.box('bk', 0.05, brick.len - 0.05, 0, 0.12, -1.5, H - 0.2, BRICK);
  brick.box('cp', 0, brick.len, 0, 0.3, H - 0.2, H + RISE, PANEL);
  for (let k = 0; k < 4; k++) {
    const u = ((k + 0.5) * brick.len) / 4;
    for (const s of [-1, 1]) {
      brick.box('cp', u + s * 1.15 - 0.17, u + s * 1.15 + 0.17, 0, 0.5, -1, 6.5, WHITE);
    }
    brick.box('cp', u - 1.45, u + 1.45, 0, 0.6, 6.5, 6.75, WHITE);
    for (const y of [1, 4.4]) {
      brick.glass(u - 0.98, u + 0.98, y, y + 1.9, 9, 4, 0.2, PANE);
    }
  }

  // The wings stand forward of the entrance
  const wing = front.out(0.9);
  for (const [u0, u1, win] of [
    [-0.1, p0, 5.6],
    [p1, L + 0.1, L - 5.6],
  ]) {
    front.box('cl', u0, u1, 0, 0.9, -1.4, H + RISE, PANEL);
    wing.box('cp', u0, u1, 0, 0.06, -1.4, 0.15, PLINTH);
    frame(wing, win);
  }

  // The curved wall over the entrance, on four piers, with the lobby set back behind them
  const bulge = u => 0.75 * (1 - ((u - mid) / (mid - p0)) ** 2);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [p0 + ((p1 - p0) * i) / n, p0 + ((p1 - p0) * (i + 1)) / n];
    const part = new Face(front.at(u0, bulge(u0)), front.at(u1, bulge(u1)), floor, id);
    part.box('cl', 0, part.len, -0.6, 0, OPEN, H + RISE, PANEL);
    part.box('cp', 0, part.len, -0.6, 0.35, -1, STEP, PLINTH);
  }
  front.box('cp', p0, p1, -NOTCH.depth, -0.3, OPEN, H, CREAM);
  front.box('mr', p0, p1, -NOTCH.depth, 0.1, -1, STEP, WHITE);
  const pier = (p1 - p0) / 8;
  for (const [u0, u1] of [
    [p0, p0 + pier * 0.7],
    [p0 + pier * 2.3, p0 + pier * 3.1],
    [p1 - pier * 3.1, p1 - pier * 2.3],
    [p1 - pier * 0.7, p1],
  ]) {
    const v = bulge((u0 + u1) / 2);
    front.box('cl', u0, u1, -0.7, v + 0.02, STEP, OPEN + 0.1, PANEL);
    front.solid(u0, u1, -0.7, v);
  }
  const back = front.out(-NOTCH.depth);
  back.box('cp', p0, p1, 0, 0.04, STEP, OPEN, CREAM);
  back.glass(mid - 1.35, mid + 1.35, STEP, 3, 2, 1, 0.1, PANE);
  for (const s of [-1, 1]) {
    back.box('cp', mid + s * 0.2 - 0.03, mid + s * 0.2 + 0.03, 0.14, 0.2, 1, 2.2, STEEL);
    back.glass(mid + s * 3 - 0.5, mid + s * 3 + 0.5, STEP, 2.9, 1, 2, 0.1, PANE);
  }
  const sign = front.out(0.75);
  sign.text('Salam Block', mid, 6.75, 0.85, { v: 0.12 });
  sign.text('Jinnah Auditorium', mid, 5.25, 0.8, { v: 0.12 });

  // Ribbed dome on a low drum
  const [dx, dz] = front.at(mid, -7.5);
  const round = (g, y, color) => addGeometry('cp|campus', g.translate(dx, floor + H + y, dz), color, id);
  round(new THREE.CylinderGeometry(3.4, 3.4, 1.7, 32), 0.85, PANEL);
  for (let i = 0; i < 20; i++) {
    const g = new THREE.SphereGeometry(3.35, 4, 12, (i * Math.PI) / 10, Math.PI / 10, 0, Math.PI / 2);
    round(g.scale(1, 0.85, 1), 1.7, i % 5 ? WHITE : RIB);
  }
  for (let i = 0; i < 20; i++) {
    const t = new THREE.TorusGeometry(3.37, 0.04, 4, 12, Math.PI / 2).scale(1, 0.85, 1);
    round(t.rotateY((i * Math.PI) / 10), 1.7, STEEL);
  }

  // Terracotta pots along the way in, with two big palms
  for (const s of [-1, 1]) {
    for (const v of [1.6, 3.4, 5.6]) {
      pot(...front.at(mid + s * 4.3, v), undefined, 1.3);
    }
    pot(...front.at(mid + s * 6.4, 6.4), undefined, 2.6);
  }
  court(front, mid);
}

// The front court: a wide flight of gently curved steps climbs from it to the road, between fan palms, and a cycad
// grows in a round bed on the lawn each side
function court(front, mid) {
  const y0 = groundHeight(...front.at(mid, 9));
  const yard = new Face(front.at(0), front.at(front.len), y0);
  const [W, R, FOOT, TOP, END, RISER] = [5, 12, 8.5, 11.5, 13, 0.12];
  for (let i = 0; i < 4; i++) {
    const r = R - i * 0.4;
    const arc = [];
    for (let k = 0; k <= 16; k++) {
      const u = -W + (2 * W * k) / 16;
      arc.push(yard.at(mid + u, FOOT + R - Math.sqrt(r * r - u * u)));
    }
    arc.push(yard.at(mid + W, TOP), yard.at(mid - W, TOP));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(arc.map(([x, z]) => new THREE.Vector2(x, -z))), {
      depth: (i + 1) * RISER,
      bevelEnabled: false,
    });
    addGeometry('cp|campus', g.rotateX(-Math.PI / 2).translate(0, y0, 0), i % 2 ? STONE : WHITE);
  }
  // Up the flight, across the landing and down the short ramp to the road; u runs out from the building
  const side = new Face(yard.at(mid - W, 0), yard.at(mid - W, 1), y0);
  const top = 4 * RISER;
  side.deck(FOOT, FOOT + 1.6, -2 * W, 0, 0, top);
  side.deck(FOOT + 1.6, TOP, -2 * W, 0, top);
  side.deck(TOP, END, -2 * W, 0, top, 0);
  side.shape(
    'cp',
    [
      [TOP, 0],
      [END, 0],
      [TOP, top],
    ],
    -2 * W,
    0,
    STONE,
  );
  for (const s of [-1, 1]) {
    palm(...yard.at(mid + s * (W + 1.2), 9.6), 2.4, 2.2, 0.16);
    const [x, z] = yard.at(mid + s * 8.2, 4.6);
    const y = groundHeight(x, z);
    addGeometry('cp|campus', new THREE.CylinderGeometry(1, 1, 0.18, 20).translate(x, y + 0.09, z), STONE);
    addGeometry('cp|campus', new THREE.CylinderGeometry(0.88, 0.88, 0.2, 20).translate(x, y + 0.1, z), SOIL);
    palm(x, z, 0.35, 1.2, 0.2);
  }
}
