// Jinnah Block: pale cladding panels on a front that steps back from the tall NUML panel beside the open entrance. Five
// rounded blank wings face the garden on the south, the western ones in brick, with recessed openings between them. The stone name wall, the two flags and the clipped shrubs stand on the lawn next to it.
import { Face, GLASS, emblem, faceOf, pot, shell, stand, topiary } from './kit.js';
import { pointInPolygon } from '../../core/math.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { WHITE } from './shared.js';

// West of this line the block is brick
const BRICK = 88;
const SLAB = toRgb('#c69582');

const CLAD = toRgb('#f4f2ec');
const BLACK = toRgb('#1f1f21');
const BRONZE = '#4b3434';
const STEEL = toRgb('#d5d8da');
const DOOR = toRgb('#5b3626');
const GRANITE = [1.15, 0.72, 0.58];
const SAND = toRgb('#d9bf95');
const HEDGE = toRgb('#4f7a30');
const H = 8.2;
const inside = ([x, z], p) => pointInPolygon(x, z, p);

function window(f, u0, u1, y0, y1, hood) {
  f.glass(u0, u1, y0, y1, Math.max(2, Math.round((u1 - u0) / 0.8)), 2, 0.05, toRgb('#4a423b'));
  if (hood) {
    f.box('cl', u0 - 0.2, u1 + 0.2, 0, 0.4, y1 + 0.05, y1 + 0.3, CLAD);
  }
}

export function jinnah(b, id) {
  const floor = stand(b, [134, 99], H);
  shell(b, id, 'cl', CLAD, { rim: 0.5 });
  const TOP = H + 1.5;

  // South wing with two pairs of windows, then the open entrance: a pier, the roof over it and a balcony inside
  const wing = faceOf(b, id, floor, 127.6, 103.3);
  for (const y of [1.1, 4.9]) {
    window(wing, 1.1, 2.1, y, y + 2);
    window(wing, 3.4, 4.4, y, y + 2);
  }
  const [p0, p1, end] = [6, 7.1, wing.len];
  wing.box('cl', p0, p1, 0, 4, -1, TOP, CLAD);
  wing.box('cl', p1, end, 0, 4, H - 0.4, TOP, CLAD);
  wing.box('gl', p0 - 0.04, p0, 1.5, 2.5, 1.6, 2.9, GLASS);
  wing.solid(p0, p1, 0, 4);
  wing.box('cp', p1, end, 0, 3, 3.7, 4.05, CLAD);
  wing.box('cp', p1, end, 0, 0.04, 0.45, 3.7, SAND);
  wing.box('cp', p1 + 1, end - 1, 0.04, 0.12, 0.45, 2.9, DOOR);
  wing.glass(p1 + 0.9, end - 0.9, 4.05, 6.6, 4, 1, 0.08);
  for (let y = 4.3; y < 5.2; y += 0.28) {
    wing.box('cp', p1, end, 2.9, 2.94, y, y + 0.05, STEEL);
  }
  for (let u = p1 + 0.05; u <= end; u += 1.05) {
    wing.box('cp', u - 0.03, u + 0.03, 2.88, 2.96, 4.05, 5.2, STEEL);
  }
  for (const u of [p1 + 0.5, end - 0.6]) {
    pot(...wing.at(u, 2.4), floor + 4.05, 1.2);
  }
  for (const [v, y] of [
    [4.5, 0.45],
    [4.9, 0.3],
    [5.3, 0.15],
  ]) {
    wing.box('cp', p0, end, 0, v, -1, y, SAND);
  }
  for (const [u, v] of [
    [p0 - 0.6, 4.2],
    [p0 - 0.5, 5.2],
    [p0 + 0.4, 5.9],
    [end + 0.5, 5.2],
  ]) {
    pot(...wing.at(u, v), undefined, 1.3);
  }

  // The tall panel with the emblem and letters
  const panel = faceOf(b, id, floor, 132, 94.3);
  panel.box('cl', 0, panel.len, -9, 0.02, -1, TOP, CLAD);
  panel.box('cp', 0, panel.len, 0, 0.08, -1, 0.3, BLACK);
  const bronze = { ring: BRONZE, ink: '#eee6da', field: '#eee6da', disc: BRONZE, mark: '#eee6da' };
  panel.picture(emblem(bronze), panel.len / 2, 7.5, 1.7, 1.7, 0.08);
  panel.text('NUML', panel.len / 2, 5.5, 1.5, {
    font: '900 {}px "Arial Black", Arial',
    color: BRONZE,
    v: 0.08,
    w: 4.1,
  });
  pot(...panel.at(1.2, 0.7));
  pot(...panel.at(panel.len - 1, 0.7));

  // Lower sections stepping back to the north
  const middle = faceOf(b, id, floor, 130, 87.2);
  window(middle, 0.15, 1.5, 2.4, 4.9, true);
  window(middle, 3.3, 5.5, 4.3, 5.7, true);
  const far = faceOf(b, id, floor, 127.5, 80.2);
  window(far, 2.6, 4.2, 4.7, 5.9, true);
  window(far, 0.8, 1.4, 1.4, 2.6);
  // The other sides: the garden wings are blank, the walls between them open and shaded by terracotta slabs, and the
  // courts on the north have pairs of windows
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (x > 127) {
      return;
    }
    const f = faceOf(b, id, floor, x, z);
    const south = z > 101;
    if (x < BRICK) {
      f.box('bk', 0, f.len, 0, 0.08, -1, H + 0.2, WHITE);
      f.box('cp', -0.05, f.len + 0.05, -0.3, 0.14, H + 0.2, H + 0.52, CLAD);
    }
    const wing = south && z > 109.5 - (x > 115 ? 3 : 0);
    if (wing || f.len < 3) {
      return;
    }
    if (south) {
      f.glass(
        0.4,
        f.len - 0.4,
        0.4,
        H - 1.2,
        Math.max(2, Math.round(f.len / 1.6)),
        4,
        0.12,
        toRgb('#39434b'),
      );
      for (const y of [3.3, H - 1.1]) {
        f.box('cp', 0, f.len, 0, 1.1, y, y + 0.35, SLAB);
      }
      return;
    }
    const n = Math.max(1, Math.floor(f.len / 4.5));
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * f.len) / n;
      window(f, u - 0.7, u + 0.7, 1.7, 3.3);
      window(f, u - 0.7, u + 0.7, 5, 6.7);
    }
  });
  // Beams over the roof in a wide grid
  for (let x = 66; x < 125; x += 9.6) {
    const f = new Face([x, 112], [x, 84], floor, id);
    for (let u = 0; u + 2 <= f.len; u += 2) {
      if (inside(f.at(u), b._p) && inside(f.at(u + 2), b._p)) {
        f.box('cp', u, u + 2, -0.12, 0.12, H, H + 0.35, CLAD);
      }
    }
  }

  nameWall();
}

function nameWall() {
  const A = [134, 85.4];
  const B = [131.1, 73];
  const f = new Face(A, B, groundHeight((A[0] + B[0]) / 2, (A[1] + B[1]) / 2));
  const L = f.len;
  f.box('mb', 2.2, 4.3, -0.45, 0, -0.6, 1.55, GRANITE);
  f.box('mb', 6, L, -0.45, 0, -0.6, 1.55, GRANITE);
  f.box('mb', 4.3, 6, -0.45, 0, -0.6, 0.25, GRANITE);
  for (let u = 4.4; u < 5.95; u += 0.32) {
    f.box('cp', u, u + 0.1, -0.35, -0.1, 0.25, 1.55, SAND);
  }
  f.box('cp', 4.3, 6, -0.4, -0.05, 1.45, 1.55, SAND);
  f.picture(emblem({ ring: '#2c7fc4' }), 3.2, 0.82, 1.15, 1.15, 0.03);
  f.text('NATIONAL UNIVERSITY OF MODERN LANGUAGES', (6 + L) / 2, 0.85, 0.36, {
    font: '700 {}px Georgia, serif',
    color: '#f1ece2',
    v: 0.03,
    w: L - 6.6,
  });
  f.solid(0, L, -0.45, 0);
  // Clipped hedge rounding off its near end
  f.box('cp', 0, 2.1, -0.9, 0.05, -0.6, 1.05, HEDGE);
  f.box('cp', 0, 0.9, -2.6, -0.9, -0.6, 1.05, HEDGE);
  for (const u of [0.4, 1.1, 1.8]) {
    pot(...f.at(u, 0.45));
  }

  // Flags on stone pedestals behind the wall
  [
    [4.2, ['#0f5132', '#f3f3f0']],
    [6, ['#5fa8dc', '#5fa8dc']],
  ].forEach(([u, colors]) => {
    const v = -2;
    f.box('lm', u - 0.5, u + 0.5, v - 0.5, v + 0.5, -0.6, 1);
    f.box('cp', u - 0.035, u + 0.035, v - 0.035, v + 0.035, 1, 7.6, STEEL);
    // Hanging in folds
    for (let k = 0; k < 4; k++) {
      f.box(
        'cp',
        u + 0.04 + k * 0.13,
        u + 0.17 + k * 0.13,
        v - 0.05 + (k % 2) * 0.07,
        v + (k % 2) * 0.07,
        5.4 - k * 0.1,
        7.5 - k * 0.16,
        toRgb(colors[k ? 0 : 1]),
      );
    }
  });
  topiary(...f.at(7.6, -2.2), [
    [0.95, 0.9],
    [0.8, 1.75],
    [0.5, 2.4],
  ]);
  topiary(...f.at(10.2, -2), [[0.8, 0.85]]);
}
