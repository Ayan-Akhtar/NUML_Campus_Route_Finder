// Ibn Rushd Block: cream walls in a taupe frame over a red brick base, with tall dark windows under a row of small ones.
// Half way along the front, marble steps climb to a deep porch where three tall columns carry a glazed taupe block.
import { toRgb } from '../geometry.js';
import { Face, column, faceOf, pot, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#f1ecdd');
const TAUPE = toRgb('#cdb8a8');
const BRICK = toRgb('#f0d9cf');
const COLUMN = toRgb('#e9dcc6');
const FRAME = toRgb('#5a4a3c');
const PANE = toRgb('#3a3a3c');
const STEEL = toRgb('#c3c7cc');
const H = 11.2;
const BASE = 2.2;
const DECK = 0.9;
const RECESS = 5;

// Small windows under the roof from u0 to u1: a wide one, two narrow ones, a wide one, and so on
function topRow(f, u0, u1) {
  const n = Math.max(1, Math.round((u1 - u0) / 8));
  const step = (u1 - u0) / n;
  for (let k = 0; k < n; k++) {
    for (const [at, w] of [
      [0.12, 1.5],
      [0.38, 0.7],
      [0.6, 0.7],
      [0.86, 1.5],
    ]) {
      const u = u0 + (k + at) * step;
      f.glass(u - w / 2, u + w / 2, 7.7, 9, w > 1 ? 2 : 1, 1, 0.06, PANE);
    }
  }
}

// A tall window in a bronze frame, standing on the brick base
function tall(f, u0, u1) {
  f.glass(u0, u1, 1.3, 6.2, Math.round((u1 - u0) / 1.35), 4, 0.2, PANE);
  f.surround(u0, u1, 1.3, 6.2, 0.1, 0.24, FRAME);
}

export function rushd(b, id) {
  const floor = stand(b, [-218, 35], H);
  shell(b, id, 'cp', CREAM, { rim: 0.5, cap: TAUPE });
  const [a, c] = [
    [-209.5, 55.8],
    [-233.3, 5.7],
  ];
  const front = new Face(a, c, floor, id);
  const L = front.len;
  const [p0, p1] = [18.5, 33.5];

  const dress = (f, u0, u1) => {
    f.box('bk', u0, u1, 0, 0.14, -1.6, BASE, BRICK);
    f.box('cp', u0, u1, 0, 0.22, H - 1, H + 0.5, TAUPE);
  };
  // The end wall by the gate road has one great window of its own
  const end = faceOf(b, id, floor, -214.3, 59.4);
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    const onFront = [p, q].every(([x, z]) => {
      const v = (x - a[0]) * -front.U[1] + (z - a[1]) * front.U[0];
      return v > -RECESS - 0.5;
    });
    if (onFront || f.len === end.len) {
      return;
    }
    dress(f, 0, f.len);
    if (f.len > 5) {
      topRow(f, 1, f.len - 1);
      for (let u = 2; u + 2 < f.len; u += 4) {
        f.glass(u, u + 1.8, 3, 4.8, 2, 1, 0.06, PANE);
      }
    }
  });

  // The great window in the end wall and the air conditioners beside it
  dress(end, 0, end.len);
  end.box('cp', end.len - 1.1, end.len + 0.2, 0, 0.22, BASE, H - 1, TAUPE);
  tall(end, 3.6, 9.6);
  for (const u of [3.2, 5.2, 7.2]) {
    end.glass(u, u + 0.9, 7.7, 9, 1, 1, 0.06, PANE);
  }
  for (const u of [1.2, 2.3]) {
    end.box('cp', u - 0.42, u + 0.42, 0, 0.35, 5.4, 6, WHITE);
  }

  dress(front, 0, p0);
  dress(front, p1, L);
  front.box('cp', -0.2, 1.1, 0, 0.22, BASE, H - 1, TAUPE);
  tall(front, 2, 8.7);
  tall(front, 10.2, 16.9);
  tall(front, L - 9, L - 2.3);
  topRow(front, 1.6, p0 - 0.8);
  topRow(front, p1 + 1, L - 1);
  for (const u of [p1 + 2.4, p1 + 5.2, p1 + 8]) {
    front.glass(u, u + 1.2, 3.4, 4.8, 1, 1, 0.06, PANE);
  }

  // The porch: doors and windows at the back of it, tall glass in its side walls, and the block overhead
  const back = front.out(-RECESS);
  back.glass(p0 + 4.5, p1 - 2.5, DECK, 4, 5, 1, 0.08, PANE);
  for (let i = 0; i < 5; i++) {
    const u = p0 + 3.2 + i * 2.15;
    back.glass(u - 0.65, u + 0.65, 5.3, 6.6, 2, 1, 0.08, PANE);
  }
  for (const side of [
    new Face(front.at(p0), front.at(p0, -RECESS), floor, id),
    new Face(front.at(p1, -RECESS), front.at(p1), floor, id),
  ]) {
    for (const u of [1, 2.7]) {
      side.glass(u, u + 1.1, 1.6, 6.7, 1, 4, 0.08, PANE);
    }
  }
  const top = H + 1.5;
  front.box('cp', p0 - 0.7, p1 + 0.7, -RECESS - 0.2, 1.3, 7.2, top, TAUPE);
  front.box('cp', p0 - 0.8, p1 + 0.8, -RECESS - 0.3, 1.4, top, top + 0.15, CREAM);
  const block = front.out(1.3);
  block.glass(p0 + 1.6, p1 - 1.6, 7.9, 10.2, 10, 2, 0.06, PANE);
  block.surround(p0 + 1.6, p1 - 1.6, 7.9, 10.2, 0.12, 0.12, FRAME);
  block.text('Ibn-e-Rushd Block', (p0 + p1) / 2, 11.5, 0.95, { font: 'italic 900 {}px Arial', v: 0.04 });

  // Marble steps between the columns, with a steel rail on each side and a ramp to the right
  const steps = 6;
  front.box('mr', p0, p1, -RECESS, 0.9, -1, DECK);
  for (let i = 0; i < steps - 1; i++) {
    front.box('mr', p0 + 0.6, p1 - 0.6, 0.9, 0.9 + (steps - 1 - i) * 0.36, -1, (DECK * (i + 1)) / steps);
  }
  for (const u of [p0 + 2.1, (p0 + p1) / 2, p1 - 2.1]) {
    column(front, u, 0.35, 0.55, 7.2, COLUMN, COLUMN);
  }
  front.solid(p0, p1, -RECESS, 0.9);
  const rail = (u0, u1, v, y0, y1) => {
    for (const h of [0.5, 0.95]) {
      front.shape(
        'cp',
        [
          [u0, y0 + h],
          [u1, y1 + h],
          [u1, y1 + h + 0.06],
          [u0, y0 + h + 0.06],
        ],
        v - 0.03,
        v + 0.03,
        STEEL,
      );
    }
    for (let i = 0; i <= 5; i++) {
      const u = u0 + ((u1 - u0) * i) / 5;
      const y = y0 + ((y1 - y0) * i) / 5;
      front.box('cp', u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.3, y + 1, STEEL);
    }
  };
  front.shape(
    'bk',
    [
      [p1, -1],
      [p1, DECK],
      [p1 + 10, 0],
      [p1 + 10, -1],
    ],
    0.5,
    2.1,
    BRICK,
  );
  rail(p1, p1 + 10, 0.6, DECK, 0);
  rail(p1, p1 + 10, 2, DECK, 0);
  for (const u of [p0 + 0.35, p1 - 0.35]) {
    for (const v of [0.9, 1.8, 2.7]) {
      const y = DECK - ((v - 0.9) * DECK) / 1.8;
      front.box('cp', u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.2, y + 1, STEEL);
    }
  }
  for (const u of [p1 - 1, p1 - 2]) {
    pot(...front.at(u, -RECESS + 0.8), floor + DECK, 1.2);
  }
}
