// Ghalib Block: blush walls with red hoods over every window and red bands between the floors. The glass doors stand a
// floor above the road, on a terrace reached by a flight of stairs at each end, under a sign on dark wooden slats.
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { makeCanvas } from '../textures.js';
import { faceOf, shell, stand } from './kit.js';

const WALL = toRgb('#f3efe8');
const RED = toRgb('#d0a396');
const WOOD = toRgb('#6b3a33');
const SLAT = toRgb('#54302b');
const PLATE = toRgb('#20302b');
const PANE = toRgb('#2e3033');
const DOOR = toRgb('#54706c');
const TEAL = toRgb('#a9cfc9');
const STEEL = toRgb('#c3c7cc');
const FLOOR = toRgb('#cfc8bd');
const GOLD = '#efe3ae';
const H = 14;
const LOW = 3.3;
const DEPTH = 2.4;
const HALF = 3.9;
const PITCH = 3;

// A window 1.8 m wide under its hood: a deep top with a cheek down each side
function hooded(f, u, y) {
  f.glass(u - 0.9, u + 0.9, y, y + 1.5, 2, 1, 0.05, PANE);
  f.box('cp', u - 1.15, u + 1.15, 0, 0.75, y + 1.42, y + 1.95, RED);
  for (const s of [-1, 1]) {
    const [a, c] = [u + s * 0.9, u + s * 1.15].sort((p, q) => p - q);
    f.box('cp', a, c, 0, 0.75, y + 0.95, y + 1.42, RED);
    f.box('cp', a, c, 0, 0.28, y, y + 0.95, RED);
  }
}

// The wall behind the doors: a tree of languages, its leaves in clusters of blue and red
function languageTree() {
  const [c, g] = makeCanvas(360, 400);
  g.fillStyle = '#e9e6df';
  g.fillRect(0, 0, 360, 400);
  g.fillStyle = '#5d2620';
  g.fillRect(0, 0, 360, 46);
  g.fillStyle = '#f0d9a0';
  g.font = 'bold 26px Arial';
  g.textAlign = 'center';
  g.fillText('LANGUAGE TREE', 180, 32);
  g.strokeStyle = '#20242c';
  g.lineCap = 'round';
  const leaves = [
    [60, 120, '#7d2430'],
    [50, 200, '#8d2b36'],
    [110, 95, '#8d2b36'],
    [120, 170, '#7d2430'],
    [185, 110, '#2f6f95'],
    [250, 90, '#1f4d74'],
    [310, 130, '#2f86a6'],
    [240, 170, '#2f86a6'],
    [305, 210, '#1f4d74'],
    [190, 200, '#1f4d74'],
  ];
  for (const [x, y] of leaves) {
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(180, 400);
    g.quadraticCurveTo(180, 270, x, y);
    g.stroke();
  }
  for (const [x, y, color] of leaves) {
    g.fillStyle = color;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(x + Math.cos(i * 1.05) * 20, y + Math.sin(i * 1.05) * 17, 17, 0, 7);
      g.fill();
    }
  }
  return c;
}

// The banner of the King Sejong Institute over its doors, between the flags of Pakistan and Korea
function sejongBanner() {
  const [c, g] = makeCanvas(1000, 130);
  const circle = (x, y, r, color, a = 0, b = 7) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, a, b);
    g.fill();
  };
  g.fillStyle = '#ffffff';
  g.fillRect(0, 20, 130, 90);
  g.fillRect(870, 20, 130, 90);
  g.fillStyle = '#0b5d33';
  g.fillRect(32, 20, 98, 90);
  circle(80, 65, 28, '#ffffff');
  circle(88, 59, 25, '#0b5d33');
  circle(935, 65, 24, '#c8313e', Math.PI, Math.PI * 2);
  circle(935, 65, 24, '#1d4a8c', 0, Math.PI);
  circle(923, 65, 12, '#c8313e');
  circle(947, 65, 12, '#1d4a8c');
  g.fillStyle = '#f0b3a6';
  g.font = 'bold 66px "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('이슬라마바드 세종학당', 500, 68, 700);
  return c;
}

export function ghalib(b, id) {
  const floor = stand(b, [141, -51], H);
  shell(b, id, 'cp', WALL, { rim: 0.5, cap: RED });
  const front = faceOf(b, id, floor, 136, -51.5);
  const c = 21.6;
  const ground = (f, u, v) => groundHeight(...f.at(u, v)) - floor;

  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const f = faceOf(b, id, floor, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    const isFront = f.at(0)[0] === front.at(0)[0];
    const middle = isFront ? c : f.len / 2;
    for (const [y0, y1] of [
      [6.8, 7.35],
      [10.15, 10.7],
    ]) {
      f.box('cp', -0.12, f.len + 0.12, 0, 0.14, y0, y1, RED);
    }
    for (let k = Math.ceil((1.5 - middle) / PITCH - 0.5); ; k++) {
      const u = middle + (k + 0.5) * PITCH;
      if (u > f.len - 1.5) {
        break;
      }
      hooded(f, u, 7.75);
      hooded(f, u, 11.1);
      if (isFront && Math.abs(u - c) < 4) {
        continue;
      }
      hooded(f, u, LOW + 0.95);
      // The lowest floor shows only where the ground falls away, and not behind the stairs
      if (!(isFront && Math.abs(u - c) < 11) && ground(f, u, 0.5) < 0.6) {
        f.glass(u - 0.9, u + 0.9, 1, 2.2, 2, 1, 0.05, PANE);
      }
    }
  });

  // The sign on its slats, and the verse on the band to its right
  front.box('cp', c - 4.4, c + 4.4, 0, 0.16, 6.1, 7.6, WOOD);
  for (let u = c - 4.3; u < c + 4.4; u += 0.2) {
    front.box('cp', u, u + 0.06, 0.16, 0.2, 6.1, 7.6, SLAT);
  }
  for (const [text, y, w, h] of [
    ['GHALIB BLOCK', 7.2, 4.3, 0.56],
    ['FACULTY OF LANGUAGES', 6.5, 7.2, 0.6],
  ]) {
    front.box('cp', c - w / 2, c + w / 2, 0.2, 0.25, y - h / 2, y + h / 2, PLATE);
    front.text(text, c, y, h, { color: GOLD, v: 0.28, w: w - 0.2 });
  }
  front.box('cp', c + 6.9, c + 10.7, 0.14, 0.2, 6.5, 7.45, PLATE);
  front.text(['(القرآن ٣٣:٧٠)', 'O Believers! Fear Allah'], c + 8.8, 6.98, 0.42, {
    color: '#f4f1e4',
    v: 0.23,
  });

  // Sliding glass doors with the language tree behind them
  front.glass(c - 3.1, c + 3.1, LOW, 6, 4, 1, 0.05, DOOR);
  front.box('cp', c - 3.1, c + 3.1, 0.05, 0.14, 5.15, 5.35, TEAL);
  front.surround(c - 3.1, c + 3.1, LOW, 6, 0.12, 0.12, WALL);
  front.picture(languageTree(), c + 0.75, LOW + 0.95, 1.5, 1.7, 0.08);

  // The terrace over the institute's doors
  front.box('cp', c - HALF, c + HALF, 0, DEPTH, LOW - 0.3, LOW, FLOOR);
  front.box('cp', c - HALF, c + HALF, DEPTH - 0.15, DEPTH, 2.2, LOW + 0.12, WALL);
  front.glass(c - HALF, c + HALF, 0, 2.95, 6, 1, 0.06, DOOR);
  front.picture(sejongBanner(), c, 1.75, 5.4, 0.7, 0.12);
  front.deck(c - HALF, c + HALF, 0, DEPTH, LOW);

  // Steel rails on posts from [u0, y0] to [u1, y1]
  const rail = (u0, y0, u1, y1) => {
    for (const h of [0.35, 0.65, 0.98]) {
      const t = h > 0.9 ? 0.07 : 0.035;
      front.shape(
        'cp',
        [
          [u0, y0 + h],
          [u1, y1 + h],
          [u1, y1 + h + t],
          [u0, y0 + h + t],
        ],
        DEPTH - 0.12,
        DEPTH - 0.05,
        STEEL,
      );
    }
    const n = Math.round(Math.abs(u1 - u0) / 1.3);
    for (let i = 0; i <= n; i++) {
      const [u, y] = [u0 + ((u1 - u0) * i) / n, y0 + ((y1 - y0) * i) / n];
      front.box('cp', u - 0.03, u + 0.03, DEPTH - 0.12, DEPTH - 0.05, y - 0.15, y + 1, STEEL);
    }
  };
  rail(c - HALF, LOW + 0.05, c + HALF, LOW + 0.05);

  // A flight down to the ground at each end
  const ends = [-1, 1].map(s => {
    const foot = ground(front, c + s * (HALF + 5.5), DEPTH / 2);
    const n = Math.round((LOW - foot) / 0.165);
    const at = i => c + s * (HALF + i * 0.32);
    const rise = (LOW - foot) / n;
    const steps = [];
    for (let i = 0; i < n; i++) {
      steps.push([at(i), LOW - i * rise - (i ? 0 : 0.001)], [at(i), LOW - (i + 1) * rise]);
      steps.push([at(i + 1), LOW - (i + 1) * rise]);
    }
    front.shape('cp', [[at(0), -1.5], ...steps, [at(n), -1.5]], 0.02, DEPTH, WALL);
    rail(at(0), LOW + 0.05, at(n), foot + 0.05);
    front.deck(at(0), at(n), 0, DEPTH, LOW, foot);
    return at(n);
  });
  addBarrier(front.at(ends[0], DEPTH), front.at(ends[1], DEPTH), floor + LOW + 1);
}
