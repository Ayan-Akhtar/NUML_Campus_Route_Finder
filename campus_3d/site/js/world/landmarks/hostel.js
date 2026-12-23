// Boys Hostel: a white four-storey block. A porch on dark red square columns, with white lattice screens above them, covers
// wide marble steps up to the doors.
import { toRgb } from '../geometry.js';
import { faceOf, rail, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const WALL = toRgb('#efe8dc');
const HOOD = toRgb('#e0d6c6');
const RED = toRgb('#7c2d2c');
const BASE = toRgb('#b5735e');
const PANE = toRgb('#2b2f34');
const MARBLE = toRgb('#f0e7d6');
const H = 13.6;

// A window under a thin projecting hood
function window(f, u, y) {
  f.glass(u - 0.8, u + 0.8, y, y + 1.4, 2, 1, 0.05, PANE);
  f.box('cp', u - 1.05, u + 1.05, 0, 0.6, y + 1.5, y + 1.62, HOOD);
  f.box('cp', u - 1, u + 1, 0, 0.12, y - 0.12, y, HOOD);
}

export function hostel(b, id) {
  const floor = stand(b, [147, -83], H);
  shell(b, id, 'cp', WALL, { rim: 0.8 });
  const front = faceOf(b, id, floor, 149.5, -83.2);
  const c = front.len / 2;
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    f.box('bk', 0, f.len, 0, 0.1, -1.5, 0.9, BASE);
    const n = Math.floor(f.len / 3.3);
    const isFront = f.at(0)[0] === front.at(0)[0];
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) * f.len) / n;
      for (const y of [1.5, 4.8, 8.1, 11.4]) {
        if (!(isFront && Math.abs(u - c) < 7 && y < 8)) {
          window(f, u, y);
        }
      }
    }
  });

  // Porch
  const D = 4.6;
  const w = 6.6;
  const top = 1.2;
  front.box('cp', c - w, c + w, 0, D, 4.4, 5, WALL);
  front.box('cp', c - w - 0.2, c + w + 0.2, 0, D + 0.2, 7.4, 7.8, WALL);
  for (const u of [-w + 0.35, -w / 3 + 0.1, w / 3 - 0.1, w - 0.35]) {
    front.box('cp', c + u - 0.35, c + u + 0.35, D - 0.7, D, -1, 7.4, RED);
    front.solid(c + u - 0.35, c + u + 0.35, D - 0.7, D);
  }
  // Lattice screens between the columns: crossing diagonal bars
  const lattice = front.out(D - 0.3);
  for (let u = c - w + 0.8; u < c + w - 0.8; u += 0.45) {
    for (const s of [-1, 1]) {
      const [a, e] = s > 0 ? [u, Math.min(c + w - 0.7, u + 1.2)] : [Math.min(c + w - 0.7, u + 1.2), u];
      lattice.shape(
        'cp',
        [
          [a - 0.05, 5],
          [a + 0.05, 5],
          [e + 0.05, 7.4],
          [e - 0.05, 7.4],
        ],
        -0.03,
        0.03,
        WHITE,
      );
    }
  }
  // Marble steps, with rails at their sides, up to glass doors
  const n = 8;
  for (let i = 0; i < n; i++) {
    front.box('cp', c - w + 1, c + w - 1, 0, D - 0.8 - i * 0.34, -1, (top * (i + 1)) / n, MARBLE);
  }
  const back = D - 0.8 - (n - 1) * 0.34;
  front.deck(c - w + 1, c + w - 1, 0, back, top);
  for (const s of [-1, 1]) {
    const u = c + s * (w - 1.1);
    rail(front, Math.min(u, u + s * 0.9), Math.max(u, u + s * 0.9), back, top);
  }
  front.glass(c - 2.4, c + 2.4, top, top + 2.6, 4, 1, 0.1, PANE);
  front.text('BOYS HOSTEL', c, 4.7, 0.4, { v: D + 0.05, color: '#7c2d2c' });
}
