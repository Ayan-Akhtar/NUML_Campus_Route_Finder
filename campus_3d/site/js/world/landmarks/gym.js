// NUML Gymnasium: a blank hall of white panels in a thin beige grid with a row of small dark windows under the roof. The sports
// section's low entrance and a railed ramp face the road.
import { toRgb } from '../geometry.js';
import { faceOf, rail, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const PANEL = toRgb('#f0eeea');
const BEIGE = toRgb('#cfbcae');
const PANE = toRgb('#25292e');
const FLOOR = toRgb('#cfccc6');
const SIGN = toRgb('#eef2f6');
const H = 13;

export function gym(b, id) {
  const floor = stand(b, [-240, -18], H);
  shell(b, id, 'cp', PANEL, { rim: 0.5, cap: BEIGE });
  const front = faceOf(b, id, floor, -243, -22);
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    if (f.len < 2) {
      return;
    }
    const n = Math.max(1, Math.round(f.len / 6.2));
    const w = f.len / n;
    for (const y of [3, 6, 9.4, H - 0.5]) {
      f.box('cp', 0, f.len, 0, 0.1, y, y + 0.22, BEIGE);
    }
    for (let k = 0; k <= n; k++) {
      const u = Math.min(f.len - 0.15, Math.max(0.15, k * w));
      f.box('cp', u - 0.15, u + 0.15, 0, 0.12, -1, H + 0.4, BEIGE);
    }
    for (let k = 0; k < n; k++) {
      for (const s of [0.28, 0.72]) {
        const u = (k + s) * w;
        f.glass(u - 0.6, u + 0.6, 10.9, 12, 1, 1, 0.06, PANE);
        f.glass(u - 0.6, u + 0.6, 1, 2.2, 1, 1, 0.06, PANE);
      }
    }
  });

  const c = front.len * 0.62;
  front.text('Gymnasium', c, 7.9, 1, { font: 'italic 900 {}px Arial', v: 0.1 });
  // The sports section: a canopy with its name over the doors, on a landing with a ramp beside it
  const D = 2.6;
  front.box('cp', c - 4.6, c + 4.6, 0, D, 2.7, 2.95, PANEL);
  front.box('cp', c - 4.6, c + 4.6, D, D + 0.12, 2.5, 3.15, SIGN);
  front.text('SPORTS SECTION', c, 2.83, 0.5, { v: D + 0.16, color: '#27406b' });
  front.box('pv', c - 4.6, c + 4.6, 0, D + 1.2, -1, 0.35, WHITE);
  front.box('pv', c - 4.6, c + 4.6, D + 1.2, D + 1.6, -1, 0.17, WHITE);
  front.deck(c - 4.6, c + 4.6, 0, D + 1.2, 0.35);
  front.box('gl', c - 1.2, c + 1.2, 0.1, 0.16, 0.35, 2.5, PANE);
  front.glass(c + 1.8, c + 3.8, 0.9, 2.2, 2, 1, 0.16, PANE);
  front.shape(
    'cp',
    [
      [c + 4.6, -0.6],
      [c + 10, -0.6],
      [c + 10, 0],
      [c + 4.6, 0.35],
    ],
    D - 0.4,
    D + 1.2,
    FLOOR,
  );
  front.deck(c + 4.6, c + 10, D - 0.4, D + 1.2, 0.35, 0);
  rail(front, c + 4.6, c + 10, D + 1.1, 0.35, 0);
}
