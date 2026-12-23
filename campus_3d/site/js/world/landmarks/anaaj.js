// Anaaj Cafe in the Students Facilitation Center: a narrow white building between Johar and Iqbal blocks. Its main face
// looks over the food street to the ground: a screen of steel louvres in a white frame, over a porch up a flight of steps
// and a ramp. A glazed door on the other side opens towards the Ibn-e-Khaldun footpath.
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { quettaKiosk } from './foodstreet.js';
import { Face, faceOf, pot, rail, shell, stand } from './kit.js';

const WALL = toRgb('#efeeea');
const TRIM = toRgb('#dcdad3');
const FLOOR = toRgb('#bcb6aa');
const SILVER = toRgb('#b9bfc4');
const PERGOLA = toRgb('#5b4038');
const WOOD = toRgb('#5b3d2b');
const PANE = toRgb('#2b3338');
const FREEZER = toRgb('#c8202a');
const POSTERS = ['#b5503a', '#cfa548', '#4a739b', '#7d9452', '#a8523e', '#e6e3d8'].map(c => toRgb(c));
// Heights above the ground at the back: the roof, the top of the screen wall, and the entrance floor
const ROOF = 10.4;
const TOP = 12;
const STEP = 0.9;
// How far the upper floors stand out over the porch
const OVER = 2.2;
const BEAM = 3.9;

// The louvred screen and its frame, in front of the upper floors
function screen(f) {
  const n = f.len;
  const [u0, u1] = [0.8, n - 0.9];
  f.box('cp', 0, n, -OVER, -0.8, BEAM, ROOF, WALL);
  f.box('cp', 0, n, -0.8, 0, BEAM, 5, WALL);
  f.box('cp', 0, u0, -0.8, 0, 5, ROOF, WALL);
  f.box('cp', u1, n, -0.8, 0, 5, ROOF, WALL);
  f.box('cp', u0, u1, -0.8, -0.72, 5, ROOF, PANE);
  for (let y = 5.12; y < ROOF - 0.15; y += 0.29) {
    f.box('cp', u0, u1, -0.22, -0.02, y, y + 0.1, SILVER);
  }
  for (let i = 1; i < 4; i++) {
    const u = u0 + ((u1 - u0) * i) / 4;
    f.box('cp', u - 0.05, u + 0.05, -0.34, -0.22, 5, ROOF, SILVER);
  }
  // Three slots open to the sky along the top
  f.box('cp', 0, n, -0.35, 0, ROOF, 10.85, WALL);
  f.box('cp', 0, n, -0.35, 0, 11.45, TOP, WALL);
  for (let i = 0; i < 4; i++) {
    const u = u0 + ((u1 - u0) * i) / 3;
    const [a, b] = [i ? u - 0.22 : 0, i < 3 ? u + 0.22 : n];
    f.box('cp', a, b, -0.35, 0, 10.85, 11.45, WALL);
  }
  for (const [a, b] of [
    [0, 0.3],
    [n - 0.3, n],
  ]) {
    f.box('cp', a, b, -OVER, -0.35, ROOF, TOP, WALL);
  }
  f.text('Students Facilitation Center', 5.1, 4.45, 0.52, { v: 0.05, color: '#3a3f45' });
}

// The raised floor under the screen: a deep porch on the left and the shop with its freezer on the right
function porch(f) {
  const n = f.len;
  const out = 2.2;
  const shop = 7.5;
  f.box('cp', 0, n, -OVER, out, -1.2, STEP, TRIM);
  f.box('cp', 0, n, -OVER, out, STEP, STEP + 0.01, FLOOR);
  f.deck(0, n, -OVER, out, STEP);
  f.box('cp', 0, 0.5, -OVER, 0, STEP, BEAM, WALL);
  f.box('cp', shop - 0.45, shop, -0.45, 0, STEP, BEAM, WALL);
  const back = f.out(-OVER);
  back.glass(3.9, 6.9, STEP, 3.4, 4, 1, 0.06, PANE);
  back.box('cp', 1.4, 2.5, 0, 0.05, 1.9, 2.7, TRIM);
  f.box('cp', shop, n, -OVER, -0.3, STEP, BEAM, WALL);
  f.solid(shop, n, -OVER, -0.3, TOP);
  f.solid(0, 0.5, -OVER, 0, TOP);
  const front = f.out(-0.3);
  front.glass(shop + 0.1, n - 0.5, STEP + 0.1, 3.6, 4, 2, 0.06, PANE);
  POSTERS.forEach((c, i) => {
    const u = shop + 0.2 + (i % 4) * 0.86;
    front.box('cp', u, u + 0.7, 0.1, 0.12, i < 4 ? 2.75 : 1.5, i < 4 ? 3.45 : 2.3, c);
  });
  f.box('cp', 8.5, 10.3, 0.15, 0.85, STEP, STEP + 0.9, FREEZER);
  f.box('cp', 8.5, 10.3, 0.15, 0.85, STEP + 0.9, STEP + 0.95, TRIM);
  f.text("Wall's", 9.4, STEP + 0.48, 0.34, { v: 0.88, color: '#ffffff' });

  // Steps down on the left; from the landing beside them a ramp runs down to the right
  const [s0, s1, foot] = [0.1, 3.5, 1.75];
  for (let i = 1; i < 6; i++) {
    f.box('cp', s0, s1, out, out + (foot * (6 - i)) / 5, -1.2, (STEP * i) / 6, i % 2 ? FLOOR : TRIM);
  }
  const down = u => new Face(f.at(u, out), f.at(u, out + foot), f.floor, f.id);
  const ground = groundHeight(...f.at((s0 + s1) / 2, out + foot)) - f.floor;
  down(s0).deck(0, foot, s0 - s1, 0, STEP, ground);
  for (const u of [s0, (s0 + s1) / 2, s1]) {
    rail(down(u), 0, foot, 0, STEP, ground);
    if (u !== (s0 + s1) / 2) {
      addBarrier(f.at(u, out), f.at(u, out + foot), f.floor + STEP + 1);
    }
  }
  const [r0, r1, w] = [4.6, n, 1.9];
  const low = groundHeight(...f.at(r1, out + w / 2)) - f.floor;
  f.box('cp', s1, r0, out, out + w, -1.2, STEP, FLOOR);
  f.deck(s1, r0, out, out + w, STEP);
  f.shape(
    'cp',
    [
      [r0, -1.2],
      [r1, -1.2],
      [r1, low],
      [r0, STEP],
    ],
    out,
    out + w,
    FLOOR,
  );
  f.deck(r0, r1, out, out + w, STEP, low);
  rail(f, s1, r0, out + w, STEP);
  rail(f, r0, r1, out + w, STEP, low);
  rail(f, r0, n, out, STEP);
  addBarrier(f.at(s1, out + w), f.at(r1, out + w), f.floor + STEP + 1);
  addBarrier(f.at(r0, out), f.at(n, out), f.floor + STEP + 1);
  for (const u of [0, n]) {
    const edge = new Face(f.at(u, 0), f.at(u, out), f.floor, f.id);
    rail(edge, 0, out, 0, STEP);
    addBarrier(f.at(u, 0), f.at(u, out), f.floor + STEP + 1);
  }
}

export function anaaj(b, id) {
  const floor = stand(b, [-189.6, -27.6], ROOF);
  shell(b, id, 'cp', WALL, { rim: TOP - ROOF });
  const f = faceOf(b, id, floor, -188, -26).out(OVER);
  screen(f);
  porch(f);

  // Tall windows on the side that rises over Johar Block, and a slot under its parapet
  const side = new Face(f.at(f.len), f.at(f.len, -1), floor, id);
  side.box('cp', 0.5, 1.5, 0, 0.05, 5.1, 7.6, PANE);
  for (const u of [3, 11, 19]) {
    side.glass(u, u + 3, 8.4, 10.3, 4, 1, 0.05, PANE);
  }
  side.box('cp', 3, 8, 0, 0.04, 10.95, 11.4, PANE);

  // A roof terrace under a louvred pergola, set back from the screen
  const roof = new Face(f.at(0), f.at(f.len), floor + ROOF, id);
  for (let v = 8; v < 24; v += 0.55) {
    roof.box('cp', 0.5, f.len - 0.5, -v - 0.07, -v + 0.07, 2.75, 2.95, PERGOLA);
  }
  for (const u of [0.7, f.len / 2, f.len - 0.7]) {
    roof.box('cp', u - 0.08, u + 0.08, -23.8, -8, 2.55, 2.75, PERGOLA);
    for (const v of [8.2, 13.4, 18.6, 23.6]) {
      roof.box('cp', u - 0.08, u + 0.08, -v - 0.08, -v + 0.08, 0, 2.6, PERGOLA);
    }
  }

  const door = [-167.6, 6];
  const front = faceOf(b, id, groundHeight(...door), -168, 5.5);
  const c = front.len / 2;
  front.glass(1, front.len - 1, 0.1, 2.8, 8, 1, 0.06, PANE);
  front.box('cp', 0.6, front.len - 0.6, 0, 1.6, 2.95, 3.1, WOOD);
  front.box('cp', 1.4, front.len - 1.4, 0, 0.12, 3.2, 4.3, WOOD);
  front.text('Anaaj Cafe', c, 3.75, 0.85, { v: 0.16, color: '#f6ecd2' });
  for (const y of [5.1, 8]) {
    front.glass(1.6, front.len - 1.6, y, y + 1.7, 6, 1, 0.05, PANE);
  }
  for (const u of [0.8, front.len - 0.8]) {
    pot(...front.at(u, 0.7), undefined, 1.2);
  }

  quettaKiosk(f, -3.6, 0.3);
}
