// Sir Syed Library: pale stone panels with salmon bands. A tall corner wall bears one verse in many languages; round the
// corner a curved plain wall leads to the salmon entrance block, with the university's vision on the wall beyond it. The
// long sides have deep white fins with salmon spandrels between them.
import { toRgb } from '../geometry.js';
import { Face, GLASS, emblem, faceOf, pot, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const STONE = toRgb('#e9e8e5');
const SALMON = toRgb('#cfa294');
const PANE = toRgb('#2b343b');
const BAR = toRgb('#4a3a36');
const GRANITE = [0.55, 0.58, 0.66];
const CEILING = toRgb('#efe9d8');
const INK = '#4a2a28';
const H = 10.2;
// The parapet stands well above the roof
const RIM = 1.5;

const VERSE = [
  'اقرأ باسم ربك الذي خلق',
  'Read in the name of your Lord Who created.',
  'Yaratan Rabbinin adıyla oku!',
  '你应当奉你的创造主的名义宣读',
  'Lis, au nom de ton Seigneur qui a créé.',
  'Lies im Namen deines Herrn, der erschaffen hat',
  'পড়ো তোমার প্রভুর নামে, যিনি সৃষ্টি করেছেন',
  'Bacalah dengan nama Tuhanmu yang menciptakan',
  'पढ़ो अपने प्रभु के नाम से जिसने सृष्टि की',
];

const VISION = [
  'Vision',
  'To become a leading institution',
  'in creating knowledge and',
  'competencies for inclusive',
  'development',
  '',
  'Mission',
  'To foster creative pedagogy,',
  'innovative research and',
  'inclusive communication',
  '',
  'Values',
  'Merit, Transparency,',
  'Inclusiveness, Social',
  'Responsibility, Creativity,',
  'Tolerance, Integrity',
];

// A barred window from y0 to y1
function barred(f, u0, u1, y0, y1, v = 0.06) {
  f.glass(u0, u1, y0, y1, 2, 1, v, PANE);
  for (let u = u0 + 0.14; u < u1; u += 0.16) {
    f.box('cp', u, u + 0.03, v + 0.04, v + 0.08, y0, y1, BAR);
  }
}

// A salmon strip running up the wall, open at two windows
function strip(f, u0, u1, top) {
  f.box('cp', u0 - 0.5, u0, -0.3, 0.45, -1, top, SALMON);
  for (const [y0, y1] of [
    [-1, 0.9],
    [3.2, 5],
    [7.6, top],
  ]) {
    f.box('cp', u0, u1, -0.3, 0.45, y0, y1, SALMON);
  }
  for (const y of [0.9, 5]) {
    barred(f, u0 + 0.15, u1 - 0.15, y, y + (y > 3 ? 2.6 : 2.3));
  }
}

export function library(b, id) {
  const floor = stand(b, [83, -4.6], H);
  const top = H + RIM;
  shell(b, id, 'cl', STONE, { rim: RIM });
  const verse = faceOf(b, id, floor, 82.3, 7.8);
  const curve = faceOf(b, id, floor, 82.3, 2.3);
  const door = faceOf(b, id, floor, 80.9, -4.9);
  const right = faceOf(b, id, floor, 83, -10.2);

  // The corner with the verse, higher than the rest
  verse.box('cl', 0, verse.len, -0.4, 0.15, -1, top + 1, STONE);
  verse.text(VERSE, verse.len / 2, 5.9, 0.82, {
    font: '700 {}px "Times New Roman", serif',
    color: INK,
    v: 0.2,
    w: 4.6,
  });
  strip(curve, 0.5, 2.1, top + 1);
  // The plain wall bends in towards the entrance
  const n = 8;
  const bulge = t => 0.9 * Math.sin(Math.PI * t * 0.5) ** 2;
  for (let i = 0; i < n; i++) {
    const at = k => {
      const t = k / n;
      return curve.at(2.1 + (curve.len - 2.1) * t, 0.45 + bulge(t) * 0.6 - t * 0.2);
    };
    const part = new Face(at(i), at(i + 1), floor, id);
    part.box('cl', 0, part.len, -0.9, 0, -1, top + 1 - (i > 4 ? 2.4 : 0), STONE);
  }
  right.text(VISION, 1.9, 5.2, 0.34, {
    font: 'italic 700 {}px "Times New Roman", serif',
    color: INK,
    v: 0.12,
    w: 2.7,
  });
  strip(right, right.len - 1.3, right.len - 0.1, H + 0.4);
  for (const f of [verse, curve, right]) {
    f.box('mb', 0, f.len, 0, 0.5, -1, 0.3, GRANITE);
  }

  // Entrance block, open in the middle: salmon piers and a deep fascia with the name, a dark grille and the emblem inside
  const D = 1.6;
  const w = door.len;
  const c = w / 2;
  const high = 8.6;
  for (const [u0, u1] of [
    [0.1, 0.9],
    [w - 0.9, w - 0.1],
  ]) {
    door.box('cp', u0, u1, 0, D, -1, high, SALMON);
    door.solid(u0, u1, 0, D);
  }
  door.shape(
    'cp',
    [
      [0.9, 6.2],
      [1.6, 6.6],
      [w - 1.6, 6.6],
      [w - 0.9, 6.2],
      [w - 0.9, high],
      [0.9, high],
    ],
    0,
    D,
    SALMON,
  );
  door.box('cl', 0.9, w - 0.9, 0, D, 3.3, 3.75, STONE);
  door.box('cp', 0.9, w - 0.9, 0.1, D - 0.1, 3.22, 3.3, CEILING);
  barred(door, 0.9, w - 0.9, 4.9, 6.5, 0.5);
  door.box('cl', 0.9, w - 0.9, 0, 0.5, 3.75, 4.9, STONE);
  door.picture(emblem(), c, 4.75, 1.9, 1.9, 0.75);
  door.text('LIBRARY', c, 7.6, 0.95, { font: '900 {}px Arial', color: INK, v: D + 0.05, w: 3.2 });
  door.glass(0.9, w - 0.9, 0.45, 3.22, 4, 1, 0.5, GLASS);
  for (const u of [c - 0.25, c + 0.25]) {
    door.box('cp', u - 0.03, u + 0.03, 0.5, 0.6, 1.2, 2.1, WHITE);
  }
  // Granite landing and steps
  door.box('mb', 0.1, w - 0.1, 0, D + 0.6, -1, 0.45, GRANITE);
  door.box('mb', -0.3, w + 0.3, D, D + 1.1, -1, 0.3, GRANITE);
  door.box('mb', -0.7, w + 0.7, D, D + 1.6, -1, 0.15, GRANITE);
  door.solid(0.9, w - 0.9, 0, 0.5);
  pot(...curve.at(3, 1.6));
  pot(...curve.at(5, 1.7));
  pot(...right.at(right.len - 0.8, 1.3));
  pot(...right.at(1.6, 1.2));

  // The long sides: fins with two windows on each floor between them, under salmon spandrels
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    if (f.len < 6.8 || f.at(0)[0] === curve.at(0)[0] || f.at(0)[0] === door.at(0)[0]) {
      return;
    }
    const bays = Math.max(1, Math.round(f.len / 3.5));
    const bay = f.len / bays;
    for (let k = 0; k <= bays; k++) {
      const u = Math.min(f.len - 0.25, Math.max(0.25, k * bay));
      f.box('cl', u - 0.25, u + 0.25, 0, 1, -1, top, STONE);
    }
    for (let k = 0; k < bays; k++) {
      const [u0, u1] = [k * bay + 0.25, (k + 1) * bay - 0.25];
      for (const [y0, y1] of [
        [3.1, 4.6],
        [6.7, 8],
        [10.4, top],
      ]) {
        f.box('cp', u0, u1, 0, 0.85, y0, y1, SALMON);
      }
      for (const y of [0.9, 4.8, 8.2]) {
        barred(f, u0 + 0.2, u1 - 0.2, y, y + 1.8);
      }
    }
  });
}
