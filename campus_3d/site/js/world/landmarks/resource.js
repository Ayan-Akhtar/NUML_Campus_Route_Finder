// The low white row facing the Jinnah Block garden, with the glazed two-storey Student Resource Center at its Gate 2 end,
// and the small white block past the row's far end
import { toRgb } from '../geometry.js';
import { GLASS, Face, faceOf, pot, rail, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const WALL = toRgb('#f3f1ec');
const SHADE = toRgb('#dcd8cf');
const BLACK = toRgb('#232325');
const PANE = toRgb('#37444d');
const DOOR = toRgb('#7a3b2c');
const BOARD = toRgb('#2a6bb4');
const PAVING = toRgb('#c9c5bd');
const PANEL = toRgb('#22385a');
const LOW = 3.7;
const HIGH = 3.3;
// Length of the glazed centre at the gate end, and how far the upper floor stands back along the row
const CENTER = 17;
const BACK = 2.4;
const BAY = 4.2;

export function resource(b, id) {
  const floor = stand(b, [142, 130], LOW);
  shell(b, id, 'cp', WALL, { rim: 0.35 });
  // u runs along the garden front from the far end to the gate
  const front = faceOf(b, id, floor, 116.8, 147.3);
  const L = front.len;
  const D = 7;
  const c0 = L - CENTER;

  // The centre: big panes between white piers over a black base, under an upper floor set a little back
  const gate = faceOf(b, id, floor, 145.3, 134.2);
  for (const [f, from, to] of [
    [front, c0, L],
    [gate, 0, gate.len],
  ]) {
    f.box('cp', from, to, 0, 0.1, -1, 0.35, BLACK);
    f.box('cp', from - 0.3, to + 0.3, 0, 0.8, LOW - 0.45, LOW + 0.35, WALL);
    const n = Math.round((to - from) / 3.6);
    const w = (to - from) / n;
    for (let k = 0; k < n; k++) {
      const door = f === front && k === n - 2;
      const u = from + k * w;
      f.glass(u + 0.35, u + w - 0.35, door ? 0.1 : 0.95, 2.95, door ? 2 : 1, 1, 0.08, PANE);
    }
  }
  const upper = (u0, u1, v) => {
    front.box('cp', u0, u1, -D + 0.1, v, LOW, LOW + HIGH, WALL);
    front.box('cp', u0 - 0.6, u1 + 0.6, -D - 0.4, v + 0.7, LOW + HIGH, LOW + HIGH + 0.3, WALL);
    const f = front.out(v);
    const n = Math.round((u1 - u0) / 4);
    for (let k = 0; k < n; k++) {
      const u = u0 + ((k + 0.5) * (u1 - u0)) / n;
      f.glass(u - 0.9, u + 0.9, LOW + 0.9, LOW + 2.4, 2, 1, 0.06, PANE);
    }
    // Solar panels on frames
    for (let u = u0 + 0.6; u + 2 <= u1 - 0.4; u += 2.15) {
      const y = LOW + HIGH + 0.5;
      front.box('cp', u, u + 2, -D + 1, v - 1, y, y + 0.08, PANEL);
    }
  };
  upper(c0 + 0.6, L - 0.8, -0.9);
  const side = new Face(front.at(L - 0.8, -0.9), front.at(L - 0.8, -D), floor, id);
  side.glass(1, 2.4, LOW + 0.9, LOW + 2.4, 1, 1, 0.06, PANE);
  front.text('STUDENT RESOURCE CENTER', L - CENTER / 2, LOW - 0.05, 0.5, { v: 0.84, color: '#27406b' });
  for (const u of [c0 + 2, L - 6.6, L - 3.6]) {
    pot(...front.at(u, 1.2), undefined, 1.3);
  }

  // The row: an arcade along the ground floor with doors and windows behind it, and a railing along the roof in front of
  // the upper floor
  const n = Math.floor(c0 / BAY);
  const bay = c0 / n;
  front.box('cp', 0, c0, 0, 2.2, LOW - 0.35, LOW + 0.1, WALL);
  front.box('pv', 0, L, 0, 2.2, -1, 0.06, PAVING);
  for (let k = 0; k <= n; k++) {
    const u = Math.min(c0 - 0.2, Math.max(0.2, k * bay));
    front.box('cp', u - 0.2, u + 0.2, 1.8, 2.2, -0.5, LOW - 0.3, WALL);
    front.solid(u - 0.2, u + 0.2, 1.8, 2.2);
  }
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) * bay;
    if (k % 2) {
      front.glass(u - 1, u + 1, 0.9, 2.5, 3, 1, 0.06, GLASS);
      front.box('cp', u - 1.2, u + 1.2, 0, 0.12, 2.5, 2.62, SHADE);
    } else {
      front.box('cp', u - 0.6, u + 0.6, 0, 0.06, 0.06, 2.4, DOOR);
    }
  }
  upper(0.4, c0 - 0.6, -BACK);
  rail(front, 0.2, c0 - 0.4, 2, LOW + 0.1);
  // The bank beside the centre
  const bank = c0 - bay * 1.5;
  front.box('cp', bank - 2.6, bank + 2.6, 2.2, 2.3, LOW - 0.5, LOW + 0.25, BOARD);
  front.text('askari bank', bank, LOW - 0.12, 0.6, { v: 2.35, color: '#ffffff', font: '700 {}px Arial' });
}

export function villa(b, id) {
  const H = 6.6;
  const floor = stand(b, [80, 152], H);
  shell(b, id, 'cp', WALL, { rim: 0.6 });
  // Two storeys of open balconies, five bays wide, on a tiled platform
  const front = faceOf(b, id, floor, 79.7, 153.2);
  const L = front.len;
  front.box('pv', -0.8, L + 0.8, 0, 3, -1, 0.3, WHITE);
  front.box('cp', 0, L, 0, 1.8, 3.1, 3.4, WALL);
  front.box('cp', -0.3, L + 0.3, 0, 2, H - 0.1, H + 0.3, WALL);
  for (let k = 0; k <= 5; k++) {
    const u = Math.min(L - 0.15, Math.max(0.15, (k * L) / 5));
    front.box('cp', u - 0.15, u + 0.15, 1.5, 1.8, -0.5, H, WALL);
  }
  for (let k = 0; k < 5; k++) {
    const u = ((k + 0.5) * L) / 5;
    for (const y of [0.3, 3.4]) {
      if (k === 2) {
        front.box('cp', u - 0.55, u + 0.55, 0, 0.06, y, y + 2.2, DOOR);
      } else {
        front.glass(u - 0.7, u + 0.7, y + 0.8, y + 2.1, 2, 1, 0.06, PANE);
      }
    }
  }
  rail(front, 0.2, L - 0.2, 1.65, 3.4);
  // Outside stairs up the end wall
  const end = faceOf(b, id, floor, 80.5, 161.1);
  for (let i = 0; i < 18; i++) {
    const u = 0.3 + i * 0.36;
    end.box('cp', u, u + 0.36, 0, 1.2, i * 0.19 - 0.3, (i + 1) * 0.19, SHADE);
  }
  end.solid(0.3, 6.8, 0, 1.2);
}
