// Where the drive forks in front of Rumi Block: the kerb round the marigold bed, its clipped shrubs and the signboard
import { toPoints } from '../../core/math.js';
import { campus } from '../data.js';
import { toRgb } from '../geometry.js';
import { Face, topiary } from './kit.js';
import { groundHeight } from '../heights.js';
import { makeCanvas } from '../textures.js';

const KERB = toRgb('#b06a4c');
const BLUE = toRgb('#1e62a8');
const BOARDS = [
  ['Rumi Block', 0],
  ['Sir Syed Library', 0],
  ['Hostels', 0],
  ['Cafeteria', 0],
  ['Ghazali Block', 0],
  ['Ghalib Block', 1],
  ['Salam Block', 1],
  ['King Sejong Institute', 1],
];

// One blue board: an arrow straight on at the left, or to the right at the right-hand end
function board([name, right]) {
  const [c, g] = makeCanvas(512, 112);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 112);
  g.fillStyle = '#1763b0';
  g.fillRect(6, 6, 500, 100);
  g.fillStyle = '#ffffff';
  g.font = 'bold 54px Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(name, right ? 210 : 300, 59, 380);
  g.translate(right ? 455 : 56, 56);
  g.rotate(right ? Math.PI / 4 : 0);
  g.beginPath();
  for (const [x, y] of [
    [0, -38],
    [26, -6],
    [9, -6],
    [9, 36],
    [-9, 36],
    [-9, -6],
    [-26, -6],
  ]) {
    g.lineTo(x, y);
  }
  g.fill();
  return c;
}

// The first n boards of `list` on two blue posts at x, z; `turn` is the way they run from left to right
export function signboard(x, z, turn, n, list = BOARDS) {
  const at = s => [x + Math.cos(turn) * s, z + Math.sin(turn) * s];
  const f = new Face(at(-0.95), at(0.95), groundHeight(x, z));
  const top = n * 0.43 + 1.3;
  for (const u of [0.25, f.len - 0.25]) {
    f.box('cp', u - 0.05, u + 0.05, -0.12, -0.02, -0.3, top, BLUE);
  }
  list.slice(0, n).forEach((q, i) => {
    const y = top - 0.2 - i * 0.43;
    f.box('cp', 0, f.len, -0.02, 0.02, y - 0.2, y + 0.2, BLUE);
    f.picture(board(q), f.len / 2, y, f.len, 0.4, 0.03);
  });
}

for (const a of campus.A) {
  if (a.k !== 'bed') {
    continue;
  }
  const p = toPoints(a.p);
  p.forEach((q, i) => {
    const s = p[(i + 1) % p.length];
    const f = new Face(q, s, groundHeight((q[0] + s[0]) / 2, (q[1] + s[1]) / 2));
    f.box('cp', -0.09, f.len + 0.09, -0.09, 0.09, -0.4, 0.34, KERB);
  });
  // The signboard stands at the bed's south edge and faces the drive
  const south = p.map(q => q[1]);
  const z = Math.max(...south);
  const ends = p.filter(q => z - q[1] < 0.5).map(q => q[0]);
  const x = (Math.min(...ends) + Math.max(...ends)) / 2;
  signboard(x, z - 0.35, Math.atan2(-0.375, 0.927), BOARDS.length);
  topiary(x - 1, z - 3.2, [
    [1.1, 0.9],
    [1, 1.8],
    [0.7, 2.6],
  ]);
  topiary(x - 2, z - 7.6, [
    [1, 0.8],
    [0.7, 1.6],
  ]);
}
