// Johar Block: two cream storeys round an inner court. A taller bay marks the entrance, behind a porch with a shallow
// arched roof; to its right an arcade of clipped openings runs under the upper floor, and hoods shade the windows.
import * as THREE from 'three';
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { makeCanvas } from '../textures.js';
import { awning, stalls, teaKiosk } from './foodstreet.js';
import { Face, addGeometry, arch, faceOf, pot, rail, shell, stand } from './kit.js';

const WALL = toRgb('#f1e9d2');
const TAN = toRgb('#d3bf98');
const PANE = toRgb('#2c2826');
const FLOOR = toRgb('#cbc4b4');
const ROOF = toRgb('#cfccc5');
const TILE = toRgb('#84543a');
const CORK = toRgb('#e6e3da');
const WINDOW_AC = toRgb('#f4f4f0');
const INK = '#4a2322';
const H = 7.4;
const TOP = 9.1;
const UPPER = 3.4;
const PITCH = 3.5;
// The arcade: where it starts and ends along the front, its depth and the height of its floor
const [A0, A1, DEPTH, STEP] = [4.4, 25.4, 2.3, 0.55];

// An upstairs window under its hood
function hooded(f, u) {
  f.glass(u - 1, u + 1, 4.75, 6.1, 3, 1, 0.05, PANE);
  f.shape(
    'cp',
    [
      [-1.45, 5.85],
      [-1, 6.65],
      [1, 6.65],
      [1.45, 5.85],
      [1.2, 5.85],
      [0.85, 6.35],
      [-0.85, 6.35],
      [-1.2, 5.85],
    ].map(([a, y]) => [u + a, y]),
    0,
    0.6,
    WALL,
  );
}

const low = (f, u) => f.glass(u - 0.9, u + 0.9, 2, 2.85, 3, 1, 0.05, PANE);

// The view down the corridor through the open doors, out to the light at the far end
function corridor() {
  const [c, g] = makeCanvas(512, 280);
  const quad = (color, ...p) => {
    g.fillStyle = color;
    g.beginPath();
    p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.fill();
  };
  const [l, r, t, b] = [218, 294, 104, 168];
  quad('#4b463e', [0, 0], [512, 0], [r, t], [l, t]);
  quad('#8a8372', [0, 280], [512, 280], [r, b], [l, b]);
  quad('#3a342d', [0, 0], [l, t], [l, b], [0, 280]);
  quad('#5a5246', [512, 0], [r, t], [r, b], [512, 280]);
  quad('#d9dccf', [l, t], [r, t], [r, b], [l, b]);
  quad('#2b2723', [244, 118], [268, 118], [268, b], [244, b]);
  for (const x of [70, 130, 176]) {
    const k = x / l;
    quad('#1d1a18', [x, t * k + 30], [x + 22, t * k + 38], [x + 22, 280 - 106 * k], [x, 280 - 100 * k]);
    quad(
      '#d8cfae',
      [512 - x, t * k + 30],
      [490 - x, t * k + 38],
      [490 - x, 200 - 30 * k],
      [512 - x, 206 - 30 * k],
    );
  }
  return c;
}

function arcade(f) {
  const n = (A1 - A0) / PITCH;
  // The upper floor carried over it, and its raised floor
  f.box('cp', A0, A1, -DEPTH - 0.1, 0, UPPER, H, WALL);
  f.box('cp', A0, A1, -DEPTH - 0.1, 0, H, H + 0.02, ROOF);
  f.box('cp', A0, A1, -0.3, 0, H, H + 0.4, WALL);
  f.box('cp', A0, A1, -DEPTH, 0.1, -1.5, STEP, WALL);
  f.box('cp', A0, A1, -DEPTH, 0.1, STEP, STEP + 0.01, FLOOR);
  f.deck(A0, A1, -DEPTH, 0.1, STEP);
  const back = f.out(-DEPTH);
  for (let i = 0; i < n; i++) {
    const a = A0 + i * PITCH;
    const b = a + PITCH;
    f.shape(
      'cp',
      [
        [a, UPPER],
        [b, UPPER],
        [b, 2.4],
        [b - 0.28, 2.4],
        [b - 0.95, 3],
        [a + 0.95, 3],
        [a + 0.28, 2.4],
        [a, 2.4],
      ],
      -0.35,
      0,
      WALL,
    );
    const c = (a + b) / 2;
    if (i % 3 === 0) {
      back.box('cp', c - 0.55, c + 0.55, 0, 0.06, STEP, 2.75, PANE);
    } else {
      low(back, c);
    }
    if (i % 3 === 1) {
      back.box('cp', c - 0.9, c + 0.9, 0, 0.08, 1.2, 1.9, CORK);
    } else if (i % 3 === 2) {
      back.box('cp', c + 0.2, c + 1.1, 0, 0.35, 2.95, 3.25, WINDOW_AC);
    }
    if (i) {
      rail(f, a + 0.25, b - 0.25, -0.15, STEP);
    }
  }
  for (let i = 0; i <= n; i++) {
    const u = Math.min(Math.max(A0 + i * PITCH, A0 + 0.14), A1 - 0.14);
    f.box('cp', u - 0.28, u + 0.28, -0.35, 0, STEP, 2.4, WALL);
  }

  // Steps up into the first opening, between two rails
  const [s0, s1, foot] = [A0 + 0.5, A0 + PITCH - 0.5, 1.15];
  for (let i = 1; i < 3; i++) {
    f.box('cp', s0, s1, 0, 0.1 + (3 - i) * 0.35, -1, (STEP * i) / 3, FLOOR);
  }
  const side = u => new Face(f.at(u, 0.1), f.at(u, foot), f.floor, f.id);
  side(s0).deck(0, foot - 0.1, s0 - s1, 0, STEP, 0);
  for (const u of [s0, s1]) {
    rail(side(u), 0, foot - 0.1, 0, STEP, 0);
    addBarrier(f.at(u, 0), f.at(u, foot), f.floor + STEP + 1);
  }
  addBarrier(f.at(s1, 0), f.at(A1, 0), f.floor + STEP + 1);
}

// The porch, D deep and w each side of the middle: a curved roof on two side walls, each open near the front
function entrance(f) {
  const [w, D] = [4, 4];
  const dark = new Face(f.at(-3, 0.02), f.at(3, 0.02), f.floor, f.id);
  f.box('cp', -3.4, 3.4, -3, 0.25, UPPER, TOP, WALL);
  f.box('cp', -3.5, 3.5, -3.1, 0.32, TOP - 0.85, TOP, TAN);
  f.box('cp', -3.85, -3.4, 0, 1, 0, TOP - 0.85, TAN);
  const wall = f.out(0.25);
  for (const u of [-2.05, 0, 2.05]) {
    wall.glass(u - 0.75, u + 0.75, 5.75, 8.05, 1, 1, 0.05, PANE);
    wall.box('cp', u - 0.75, u + 0.75, 0.05, 0.08, 6.85, 6.92, CORK);
  }
  f.text('Johar Block', 0, TOP - 0.43, 0.68, { v: 0.36, color: INK });
  f.text('Faculty of Social Sciences', 0, 5.15, 0.57, { v: 0.29, color: INK });

  const vault = (half, spring) => arch(0, half * 2, 2.6, spring, 0.75);
  f.shape('cp', [...vault(w, 3.4), ...vault(w - 0.2, 3.15).reverse()], 0, D - 0.4, WALL);
  const opening = arch(0, 2 * w - 0.9, 0, 2.7, 0.75);
  f.shape('cp', [...arch(0, 2 * w, 0, 3.4, 0.75), ...opening.reverse()], D - 0.45, D, TAN);
  for (const s of [-1, 1]) {
    const [a, b] = [s * w, s * (w - 0.3)].sort((p, q) => p - q);
    f.box('cp', a, b, 0, 1.9, -0.5, 3.4, WALL);
    f.box('cp', a, b, 1.9, D - 0.45, -0.5, 0.95, WALL);
    f.box('cp', a, b, 1.9, D - 0.45, 2.75, 3.4, WALL);
    f.solid(a, b, 0, D);
    pot(...f.at(s * 4.5, D - 0.1), undefined, 1.5);
    pot(...f.at(s * 5.3, D - 0.5), undefined, 1.1);
  }
  f.box('cp', -w, w, 0, D, -0.5, 0.06, FLOOR);
  f.shape(
    'cp',
    [
      [-w - 0.8, -0.5],
      [w + 0.8, -0.5],
      [w + 0.6, 0.03],
      [-w - 0.6, 0.03],
    ],
    D,
    D + 0.9,
    FLOOR,
  );
  dark.glass(0, 6, 0.06, 2.9, 4, 1, 0.05, PANE);
  dark.picture(corridor(), 3, 1.46, 4.6, 2.75, 0.1);
  addGeometry(
    'cp|campus',
    new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12).translate(f.at(0, 2)[0], f.floor + 3.8, f.at(0, 2)[1]),
    CORK,
  );
}

// The back, towards the ground: windows in groups of three under a tiled sunshade, over the food stalls
function groundSide(f) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const c = (f.len * (i + 0.5)) / n;
    f.glass(c - 2, c + 2, 4.6, 6, 3, 1, 0.05, PANE);
    f.box('cp', c - 2.1, c + 2.1, 0, 0.12, 4.5, 4.6, TAN);
  }
  awning(f, 0.4, f.len - 0.4, 0.95, 6.85, 6.4, TILE);
  f.box('cp', 0, f.len, 0, 0.1, 7.1, 7.8, CORK);
  stalls(f);
  teaKiosk(f, 4.2, 6.6);
}

export function johar(b, id) {
  const floor = stand(b, [-209.5, 20], H);
  const edge = faceOf(b, id, floor, -215.5, 10.3);
  // u = 0 at the middle of the entrance, 27 m from the left end
  const f = new Face(edge.at(27), edge.at(28), floor, id);
  // The inner court, open to the sky
  const well = [
    [-16, -12],
    [-2.7, -12],
    [-2.7, -24],
    [-16, -24],
  ].map(q => f.at(...q));
  shell(b, id, 'cp', WALL, { rim: 0.4, cap: TAN, well });
  f.box('cp', -27, 27, 0, 0.07, 3.75, 3.95, TAN);

  for (let u = 4.4 + PITCH / 2; u < 27; u += PITCH) {
    hooded(f, u);
    if (u < 24) {
      hooded(f, -u - 0.6);
      low(f, -u - 0.6);
    }
  }
  for (const [u, v] of [
    [27, -19],
    [-3, -35.4],
  ]) {
    const side = faceOf(b, id, floor, ...f.at(u, v));
    const n = Math.floor((side.len - 2) / PITCH);
    for (let i = 0; i < n; i++) {
      const at = side.len / 2 + (i - (n - 1) / 2) * PITCH;
      hooded(side, at);
      low(side, at);
    }
    side.box('cp', 0, side.len, 0, 0.07, 3.75, 3.95, TAN);
  }
  arcade(f);
  entrance(f);
  groundSide(faceOf(b, id, floor, ...f.at(-27, -17.7)));
}
