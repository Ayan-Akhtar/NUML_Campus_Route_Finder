// Quality Enhancement Cell: one long low storey behind a veranda, its flat concrete roof carried on square pillars with a
// brick-red railing between them, facing the path behind Ghazali Block
import { toRgb } from '../geometry.js';
import { faceOf, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const CREAM = toRgb('#efe3c8');
const CONCRETE = toRgb('#e6dcc3');
const RED = toRgb('#9c4a35');
const PIPE = toRgb('#cfc19c');
const FLOOR = toRgb('#c9c0ac');
const DOOR = toRgb('#6b4a33');
const H = 3.9;
const DEPTH = 2.4;
const STEP = 0.18;

export function qec(b, id) {
  const floor = stand(b, [-11, -9], H);
  shell(b, id, 'cp', CREAM, { rim: 0.35, cap: CONCRETE });
  const front = faceOf(b, id, floor, -11.4, -10.2);
  const n = Math.round(front.len / 3.6);
  const bay = front.len / n;
  const open = n >> 1;

  front.box('cp', -0.3, front.len + 0.3, 0, DEPTH + 0.5, H - 0.75, H - 0.1, CONCRETE);
  front.box('cp', 0, front.len, 0, DEPTH + 0.1, -0.8, STEP, FLOOR);
  for (let k = 0; k <= n; k++) {
    const u = Math.min(front.len - 0.2, Math.max(0.2, k * bay));
    front.box('cp', u - 0.2, u + 0.2, DEPTH - 0.3, DEPTH + 0.1, 0, H - 0.75, CONCRETE);
    if (k % 3 === 0) {
      front.box('cp', u + 0.25, u + 0.35, DEPTH + 0.02, DEPTH + 0.12, 0, H - 0.5, PIPE);
    }
  }
  for (let k = 0; k < n; k++) {
    const c = (k + 0.5) * bay;
    if (k % 2) {
      front.glass(c - 0.9, c + 0.9, 1.1, 2.6, 3, 1);
    } else {
      front.box('cp', c - 0.55, c + 0.55, 0, 0.05, STEP, 2.4, DOOR);
    }
    if (k === open) {
      continue;
    }
    // Low wall and red railing between the pillars
    const [u0, u1] = [k * bay + 0.2, (k + 1) * bay - 0.2];
    front.box('cp', u0, u1, DEPTH - 0.2, DEPTH, STEP, 0.5, CONCRETE);
    for (const y of [0.62, 1.15]) {
      front.box('cp', u0, u1, DEPTH - 0.16, DEPTH - 0.04, y, y + 0.1, RED);
    }
    for (let u = u0 + 0.15; u < u1; u += 0.28) {
      front.box('cp', u - 0.05, u + 0.05, DEPTH - 0.14, DEPTH - 0.06, 0.5, 1.15, RED);
    }
  }
  front.solid(0, open * bay + 0.2, 0, DEPTH);
  front.solid((open + 1) * bay - 0.2, front.len, 0, DEPTH);
  front
    .out(DEPTH + 0.5)
    .text('Quality Enhancement Cell', (open + 0.5) * bay, H - 0.42, 0.42, { color: '#27406b', v: 0.03 });
  front.box('cp', -0.1, front.len + 0.1, -0.2, 0.06, H + 0.2, H + 0.4, WHITE);
}
