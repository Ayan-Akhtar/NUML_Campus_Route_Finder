// The wall round the campus: open at the three gates, with shut steel gates where other lanes meet it
import { toPoints } from '../../core/math.js';
import { addBarrier } from '../barriers.js';
import { campus } from '../data.js';
import { CAMPUS_OUTLINE, addBox, toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { PATH_COLORS } from '../painting.js';
import { GATES } from '../../site.js';
import { OPENINGS } from './gates.js';
import { Face } from './kit.js';
import { frame } from './shared.js';

const CAP = toRgb('#cfccc4');
const STEEL = toRgb('#3d4a52');
const GREY = toRgb('#b9b6ad');
const SIGN = toRgb('#1763b0');
const HEIGHT = 2.4;
const PANEL = 5;
// The stretch of wall by the Ghazali Block road is thick with ivy
const IVY = ['#3f6b2e', '#4b7a35', '#35602a', '#568540'].map(toRgb);
const ivied = (x, z) => x > -24 && x < 72 && z > 10 && z < 158;

const lanes = campus.R.filter(rd => !PATH_COLORS[rd.k]);

// Distance along a -> b at which it meets c -> d, or null
function meets(a, b, c, d, L) {
  const ux = (b[0] - a[0]) / L;
  const uz = (b[1] - a[1]) / L;
  const vx = d[0] - c[0];
  const vz = d[1] - c[1];
  const den = ux * vz - uz * vx;
  const s = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / den;
  const t = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / den;
  return s >= 0 && s <= L && t >= 0 && t <= 1 ? s : null;
}

const a0 = at => at(0, 0)[0];

// A stretch of wall, or a shut steel gate, from s0 to s1 along the frame `at`
function run(at, s0, s1, steel) {
  if (s1 - s0 < 0.1) {
    return;
  }
  const n = steel ? 1 : Math.ceil((s1 - s0) / PANEL);
  for (let k = 0; k < n; k++) {
    const u0 = s0 + ((s1 - s0) * k) / n;
    const u1 = s0 + ((s1 - s0) * (k + 1)) / n;
    const g0 = groundHeight(...at(u0, 0));
    const g1 = groundHeight(...at(u1, 0));
    const foot = Math.min(g0, g1) - 0.4;
    const top = Math.max(g0, g1) + HEIGHT;
    if (steel) {
      addBox('cp|campus', at, u0, u1, -0.05, 0.05, foot + 0.5, top - 0.2, STEEL, -1);
    } else {
      addBox('cp|campus', at, u0, u1, -0.12, 0.12, foot, top, GREY, -1);
      addBox('cp|campus', at, u0, u1, -0.2, 0.2, top, top + 0.1, CAP, -1);
    }
    if (!steel && ivied(...at(u0, 0))) {
      for (let u = u0, i = 0; u < u1; u += 1, i++) {
        const r = Math.abs(Math.sin(u * 12.9 + a0(at) * 7.1));
        const h = top + 0.15 + r * 0.7;
        addBox(
          'cp|campus',
          at,
          u,
          u + 1,
          -0.3 - r * 0.15,
          0.3 + r * 0.15,
          foot + 0.4,
          h,
          IVY[((r * 40) % 4) | 0],
          -1,
        );
      }
    }
    for (const u of k === n - 1 ? [u0, u1] : [u0]) {
      addBox('cp|campus', at, u - 0.22, u + 0.22, -0.22, 0.22, foot, top + 0.2, GREY, -1);
      addBox('cp|campus', at, u - 0.28, u + 0.28, -0.28, 0.28, top + 0.2, top + 0.3, CAP, -1);
    }
    addBarrier(at(u0, 0), at(u1, 0), Infinity, top);
  }
}

// The line through the middle of a -> b at right angles to it
function across([a, b]) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const d = [b[1] - a[1], a[0] - b[0]];
  return [
    [m[0] - d[0], m[1] - d[1]],
    [m[0] + d[0], m[1] + d[1]],
  ];
}

CAMPUS_OUTLINE.forEach((a, i) => {
  const b = CAMPUS_OUTLINE[(i + 1) % CAMPUS_OUTLINE.length];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const at = frame(a[0], a[1], angle);
  const gaps = [];
  for (const [name, [gx, gz]] of Object.entries(GATES)) {
    const s = (gx - a[0]) * Math.cos(angle) + (gz - a[1]) * Math.sin(angle);
    const off = Math.abs((gz - a[1]) * Math.cos(angle) - (gx - a[0]) * Math.sin(angle));
    if (off < 1.5 && s > 0 && s < L) {
      const [left, right] = OPENINGS[name];
      gaps.push({ s0: s + left, s1: s + right });
    }
  }
  for (const { p, w } of lanes) {
    for (let j = 0; j < p.length - 2; j += 2) {
      const s = meets(a, b, [p[j], p[j + 1]], [p[j + 2], p[j + 3]], L);
      if (s !== null && !gaps.some(g => s > g.s0 && s < g.s1)) {
        gaps.push({ s0: Math.max(0, s - w / 2 - 0.6), s1: Math.min(L, s + w / 2 + 0.6), steel: true });
      }
    }
  }
  gaps.sort((g, h) => g.s0 - h.s0);

  let s = 0;
  for (const g of gaps) {
    run(at, s, g.s0, false);
    if (g.steel) {
      run(at, g.s0, g.s1, true);
    }
    s = g.s1;
  }
  run(at, s, L, false);
});

// The closed wall round the girls hostel, with its shut gate and a name board over it
const [gate] = campus.L.filter(l => l.k === 'shutgate').map(l => toPoints(l.p));
for (const l of campus.L) {
  if (l.k !== 'innerwall') {
    continue;
  }
  const p = toPoints(l.p);
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const at = frame(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    const s = meets(a, b, ...across(gate), L);
    if (s === null) {
      run(at, 0, L, false);
      continue;
    }
    const half = Math.hypot(gate[1][0] - gate[0][0], gate[1][1] - gate[0][1]) / 2;
    run(at, 0, s - half, false);
    run(at, s - half, s + half, true);
    run(at, s + half, L, false);
    const f = new Face(at(s - half, 0), at(s + half, 0), groundHeight(...at(s, 0)));
    f.box('cp', 0, half * 2, -0.12, 0.12, HEIGHT + 0.5, HEIGHT + 1.3, SIGN);
    for (const u of [0.1, half * 2 - 0.1]) {
      f.box('cp', u - 0.07, u + 0.07, -0.07, 0.07, 0, HEIGHT + 1.3, STEEL);
    }
    f.text('NUML Girls Hostel', half, HEIGHT + 0.9, 0.5, { color: '#ffffff', v: 0.15 });
  }
}
