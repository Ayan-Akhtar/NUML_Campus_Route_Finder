// Iqbal Block: weathered white walls under pitched metal roofs. A gabled tower faces the Ibn-e-Khaldun Block across a
// court between two wings, whose rooms open onto galleries. The court lies a little below the road, four steps down.
import { addBarrier } from '../barriers.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { Face, faceOf, palm, pot, shell, stand } from './kit.js';
import { WHITE } from './shared.js';

const WALL = toRgb('#efece3');
const SHADE = toRgb('#d8d4c8');
const TAN = toRgb('#cdb48c');
const ROOF = toRgb('#b3b1ab');
const RUST = toRgb('#c4532c');
const PANE = toRgb('#2b3034');
const DARK = toRgb('#4d4c49');
const STEEL = toRgb('#9aa19f');
const PAVING = toRgb('#b7b3a9');
const EARTH = toRgb('#a08f7b');
const YELLOW = toRgb('#e8b923');
const BLACK = toRgb('#1f1f21');
const AWNING = toRgb('#d8b45a');
const STOREY = 3.2;
const H = STOREY * 4;
const TOWER = 16.2;
const GALLERY = 2.1;
// The road's edge and the top of the steps, in metres out from the tower; the steps' half width
const ROAD = 23.4;
const EDGE = 17.2;
const STAIR = 3.3;
const COURT = 17;

// A pitched roof with its ridge running straight back from the facade f, between u0 and u1 and from v0 out to v1
function pitched(f, u0, u1, v0, v1, y, rise) {
  const c = (u0 + u1) / 2;
  const over = 0.5;
  const low = y - (over * rise) / (c - u0);
  f.shape(
    'cp',
    [
      [u0, y],
      [u1, y],
      [c, y + rise],
    ],
    v0,
    v1,
    WALL,
  );
  f.shape(
    'cp',
    [
      [u0 - over, low],
      [c, y + rise],
      [u1 + over, low],
      [u1 + over, low + 0.16],
      [c, y + rise + 0.18],
      [u0 - over, low + 0.16],
    ],
    v0,
    v1 + 0.5,
    ROOF,
  );
}

function window(f, u, y, w = 1.3) {
  f.glass(u - w / 2, u + w / 2, y, y + 1.5, 2, 1, 0.05, PANE);
  f.box('cp', u - w / 2 - 0.1, u + w / 2 + 0.1, 0, 0.35, y + 1.55, y + 1.63, DARK);
  f.box('cp', u - w / 2 - 0.08, u + w / 2 + 0.08, 0, 0.12, y - 0.1, y, WHITE);
}

// Rows of windows on every floor, evenly spaced about the middle
function windows(f) {
  const n = Math.max(1, Math.floor((f.len - 1) / 3.4));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      window(f, f.len / 2 + (i - (n - 1) / 2) * 3.4, k * STOREY + 1);
    }
  }
}

// The open side of a wing: columns, slabs and railings in front of the doors and windows of its rooms
function galleries(f) {
  const n = Math.round(f.len / 3.3);
  const step = f.len / n;
  const V = GALLERY;
  f.box('cp', 0, f.len, 0, V, -1, 0.08, PAVING);
  f.box('cp', 0, f.len, 0, 0.03, 0.08, 1.1, TAN);
  for (let k = 0; k < 4; k++) {
    const y = k * STOREY;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * step;
      if (i % 2) {
        f.glass(u - 1.1, u + 1.1, y + 1, y + 2.4, 3, 1, 0.06, PANE);
      } else {
        f.box('cp', u - 0.55, u + 0.55, 0, 0.06, y + 0.08, y + 2.3, DARK);
      }
    }
    if (k) {
      f.box('cp', 0, f.len, 0, V, y - 0.5, y, WHITE);
    }
  }
  for (let i = 0; i <= n; i++) {
    const u = Math.min(Math.max(i * step, 0.18), f.len - 0.18);
    f.box('cp', u - 0.18, u + 0.18, V - 0.36, V, -0.6, STOREY * 3 - 0.5, WHITE);
    f.box('cp', u - 0.04, u + 0.04, V - 0.12, V - 0.04, STOREY * 3, H, STEEL);
    f.solid(u - 0.18, u + 0.18, V - 0.36, V);
  }
  for (const y of [STOREY, STOREY * 2]) {
    for (const h of [0.12, 0.9]) {
      f.box('cp', 0, f.len, V - 0.2, V - 0.15, y + h, y + h + 0.06, RUST);
    }
    for (let u = 0.4; u < f.len; u += 0.36) {
      f.box('cp', u - 0.015, u + 0.015, V - 0.19, V - 0.16, y + 0.12, y + 0.9, RUST);
    }
  }
  f.box('cp', 0, f.len, V - 0.15, V, STOREY * 3, STOREY * 3 + 1.1, WHITE);
}

// The tower's front: windows down each side of an open bay between two piers. `f` has u = 0 in the middle.
function tower(f) {
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      window(f, s * 4.4, k * STOREY + 1, 1);
    }
    f.box('cp', s * 3.1 - 0.2, s * 3.1 + 0.2, 0, 0.8, -0.5, TOWER + 0.55, WALL);
    f.box('cp', s * 5.55 - 0.15, s * 5.55 + 0.15, 0, 0.2, -0.5, TOWER, WALL);
    f.box('cp', s * 1.6 - 0.15, s * 1.6 + 0.15, 1.3, 1.6, -0.5, 3.1, WHITE);
    f.solid(s * 1.6 - 0.15, s * 1.6 + 0.15, 1.3, 1.6);
    for (const u of [3.8, 5]) {
      pot(...f.at(s * u, 1), f.floor, 1.2);
    }
  }
  f.box('cp', -5.1, -3.7, 0, 0.8, STOREY * 3 + 2.6, STOREY * 3 + 2.75, AWNING);
  const W = 2.9;
  // Doors under a canopy that carries the faculty's name
  f.glass(-W, W, 0, 3, 5, 1, 0.08, PANE);
  f.box('cp', -3.3, 3.3, 0, 1.7, 3.1, 3.35, WALL);
  f.box('cp', -3.3, 3.3, 0, 0.95, 3.35, 4.25, WALL);
  f.text('Faculty of English Studies', 0, 3.8, 0.56, { v: 0.99 });
  // Pierced blocks, then two balconies
  f.box('cp', -W, W, 0, 0.6, 4.25, 6.1, WALL);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) {
      const [u, y] = [(i - 2) * 0.72, 4.6 + j * 0.4];
      f.box('cp', u - 0.22, u + 0.22, 0.6, 0.66, y - 0.09, y + 0.12, SHADE);
    }
  }
  f.box('cp', -W, W, 0, 0.04, 6.1, 7.4, DARK);
  f.box('cp', -W, W, 0, 0.75, 7.4, 8.2, WALL);
  f.box('cp', -W, W, 0, 0.04, 8.2, 9.7, SHADE);
  f.glass(0, 1.3, 8.3, 9.6, 2, 1, 0.08, PANE);
  f.box('cp', -W, W, 0, 0.75, 9.7, 11.5, WALL);
  f.text('Allama Iqbal Block', 0, 11, 0.68, { v: 0.79 });
  f.box('cp', -W, W, 0, 0.04, 11.5, 15.2, SHADE);
  f.box('cp', -W, W, 0, 0.75, 15.2, 15.5, WALL);
}

// The paved edge of the road held up above the court by a low wall, with a painted kerb along it, and the steps down.
// `f` has u along the court and v out from the tower.
function steps(f) {
  const high = u => groundHeight(...f.at(u, ROAD)) + 0.02;
  const low = groundHeight(...f.at(0, EDGE - 2)) + 0.02;
  const top = high(0);
  // Seen from the court, u running the other way
  const wall = new Face(f.at(COURT, EDGE), f.at(-COURT, EDGE), 0, f.id);
  const N = 14;
  const line = Array.from({ length: N + 1 }, (_, i) => {
    const u = (wall.len * i) / N;
    return [u, high(COURT - u)];
  });
  const base = low - 1.2;
  wall.shape('cp', [[0, base], ...line, [wall.len, base]], EDGE - ROAD, 0, PAVING);
  wall.shape('cp', [[0, base], ...line, [wall.len, base]], 0, 0.06, EARTH);
  for (let i = 0; i < N; i++) {
    wall.deck(line[i][0], line[i + 1][0], EDGE - ROAD, 0, line[i][1], line[i + 1][1]);
  }
  const kerb = 0.75;
  for (let i = 0, u = 0; u < wall.len - 0.01; i++, u += kerb) {
    const t = COURT - u - kerb / 2;
    if (Math.abs(t) > STAIR + kerb / 2) {
      const y = high(t);
      wall.box('cp', u, Math.min(u + kerb, wall.len), -0.28, 0.06, y - 0.15, y + 0.2, i % 2 ? BLACK : YELLOW);
    }
  }
  // Nobody steps up over the wall, but anyone may jump down from it
  for (const s of [-1, 1]) {
    addBarrier(
      f.at(s * STAIR, EDGE),
      f.at(s * COURT, EDGE),
      Math.min(high(s * STAIR), high(s * COURT)) - 0.1,
    );
  }

  // Four steps, with a ramp beside them and a railing at each end
  const rise = (top - low) / 4;
  const run = 0.45;
  for (let i = 1; i < 4; i++) {
    f.box('cp', -1.6, STAIR, EDGE - run * i, EDGE, low - f.floor - 0.5, top - rise * i - f.floor, SHADE);
  }
  const foot = run * 4;
  const side = u => new Face(f.at(u, EDGE), f.at(u, EDGE - foot), 0, f.id);
  side(-1.6).shape(
    'cp',
    [
      [0, low - 0.5],
      [0, top],
      [foot, low],
      [foot, low - 0.5],
    ],
    1.6 - STAIR,
    0,
    PAVING,
  );
  side(STAIR).deck(0, foot, -STAIR * 2, 0, top, low);
  for (const s of [-1, 1]) {
    const r = side(s * STAIR);
    const y = u => top + ((low - top) * u) / foot;
    for (const h of [0.15, 0.95]) {
      r.shape(
        'cp',
        [
          [0, y(0) + h],
          [foot, y(foot) + h],
          [foot, y(foot) + h + 0.07],
          [0, y(0) + h + 0.07],
        ],
        -0.035,
        0.035,
        RUST,
      );
    }
    for (let i = 0; i <= 8; i++) {
      const u = (foot * i) / 8;
      const t = i % 8 ? 0.015 : 0.05;
      r.box('cp', u - t, u + t, -t, t, y(u) - 0.2, y(u) + 1, RUST);
    }
    addBarrier(r.at(0), r.at(foot), top + 0.9);
  }
}

export function iqbal(b, id) {
  const floor = stand(b, [-139.7, -16], H);
  shell(b, id, 'cp', WALL, { rim: 0 });
  const front = faceOf(b, id, floor, -141.3, -18.55);
  const c = front.len / 2;
  // u = 0 at the middle of the tower, v out across the court
  const f = new Face(front.at(c), front.at(c + 1), floor, id);
  const wallAt = (u, v) => faceOf(b, id, floor, ...f.at(u, v));

  galleries(wallAt(19.4, 0.4));
  galleries(wallAt(-19.1, 0));
  for (const [u, v] of [
    [12.5, -11.1],
    [-12.4, -11.1],
    [25.1, 12],
    [-24, 11],
    [30.8, -9.6],
    [-29, -10],
    [0.9, -31.3],
    [5.7, -5.5],
    [-5.7, -5.5],
  ]) {
    windows(wallAt(u, v));
  }

  const ridge = 1.7;
  const end = wallAt(30.8, -9.6);
  // The long block at the back, the two wings with their galleries, and the tower
  pitched(new Face(f.at(30.8, -11.1), f.at(30.8, -31.3), floor, id), 0, 20.2, -59.8, 0, H, ridge + 0.4);
  pitched(f, 19.4 - GALLERY, 30.8, -21, 12, H, ridge);
  pitched(f, -29, GALLERY - 19.1, -21, 11, H, ridge);
  f.box('cp', -c, c, -13, 0, H, TOWER, WALL);
  pitched(f, -c, c, -13, 0, TOWER, ridge);
  end.box('cp', 0, end.len, 0, 0.1, H - 0.3, H, ROOF);
  tower(f);
  steps(f);

  // Tall palms on the lawns and cycads at the foot of the steps
  palm(...f.at(-4.6, 11.4), 4.6, 2.9, 0.15);
  palm(...f.at(4.9, 5.6), 5.2, 2.9, 0.15);
  palm(...f.at(4.7, 11.6), 2, 1.9);
  for (const s of [-1, 1]) {
    palm(...f.at(s * 4.8, 15.6), 0.35, 1.4);
  }
}
