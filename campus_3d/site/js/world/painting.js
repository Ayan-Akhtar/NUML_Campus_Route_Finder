// Paints roads, paths and fields
import { MOBILE, status, tick } from '../core/dom.js';
import { boundsOf, orientedBox, rng, toPoints } from '../core/math.js';
import { campus } from './data.js';
import { elevation, terrainCols, terrainRows } from './heights.js';
import { MAX_TEXTURE } from '../core/renderer.js';
import { makeCanvas } from './textures.js';

status(0.4);
await tick();

export const INNER = { x: -1175, z: -1000, s: 2400 };
export const OUTER = {
  x: elevation.x0,
  z: elevation.z0,
  s: Math.max((terrainCols - 1) * elevation.step, (terrainRows - 1) * elevation.step),
};
export const INNER_SIZE = Math.min(MAX_TEXTURE, MOBILE ? 2048 : 4096);
export const OUTER_SIZE = 2048;
export const ROAD_COLORS = {
  motorway: '#5d5d5e',
  trunk: '#5d5d5e',
  primary: '#5d5d5e',
  secondary: '#5d5d5e',
  tertiary: '#5d5d5e',
  unclassified: '#5d5d5e',
  residential: '#5d5d5e',
  living_street: '#5d5d5e',
  service: '#5d5d5e',
  busway: '#5d5d5e',
  road: '#5d5d5e',
  motorway_link: '#5d5d5e',
  trunk_link: '#5d5d5e',
  primary_link: '#5d5d5e',
  secondary_link: '#5d5d5e',
  tertiary_link: '#5d5d5e',
};
export const PATH_COLORS = {
  footway: '#dccdaf',
  pedestrian: '#d8c8a8',
  steps: '#cfc1a6',
  cycleway: '#a9a4a0',
  path: '#d2c19c',
  track: '#b89c6c',
  bridleway: '#b89c6c',
  platform: '#d3c7b2',
  concrete: '#b7b3a9',
  brick: '#a9563f',
  paver: '#b2aea4',
};
// Block paving this wide is a lane, without the red edges and limewashed trees of a footpath
export const PAVED_LANE = 5;
const PAVER_EDGE = '#a4604f';

const CROSS_LINES = {
  steps: ['#9d907a', [0.12, 0.33]],
  concrete: ['#a39f95', [0.08, 3.9]],
};

export function tracePolygon(g, a, holes) {
  g.beginPath();
  for (const ring of [a, ...(holes || [])]) {
    g.moveTo(ring[0], ring[1]);
    for (let i = 2; i < ring.length; i += 2) {
      g.lineTo(ring[i], ring[i + 1]);
    }
    g.closePath();
  }
}

export function traceLine(g, a) {
  g.beginPath();
  g.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) {
    g.lineTo(a[i], a[i + 1]);
  }
}

function offsetLine(a, d) {
  const o = [];
  const n = a.length / 2;
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(n - 1, i + 1);
    const dx = a[i1 * 2] - a[i0 * 2];
    const dz = a[i1 * 2 + 1] - a[i0 * 2 + 1];
    const l = Math.hypot(dx, dz) || 1;
    o.push(a[i * 2] - (dz / l) * d, a[i * 2 + 1] + (dx / l) * d);
  }
  return o;
}

function paintField(g, x, kind, sport, hp) {
  if (kind === 'diamond' && hp) {
    const [hx, hz, dir] = hp;
    const B = /soft/.test(sport || '') ? 18.3 : 27.4;
    g.fillStyle = '#6cab4c';
    g.fillRect(x[0] - x[2], x[1] - x[2], x[2] * 2, x[2] * 2);
    g.save();
    g.translate(hx, hz);
    g.rotate(dir);
    g.translate(6, 0);
    g.fillStyle = '#c08552';
    g.beginPath();
    g.moveTo(-4, 0);
    g.arc(B * 0.62, 0, B * 1.05, -2.2, 2.2);
    g.fill();
    g.beginPath();
    g.arc(0, 0, 4.5, 0, 7);
    g.fill();
    g.save();
    g.rotate(Math.PI / 4);
    g.fillStyle = '#6cab4c';
    g.fillRect(2.2, 2.2 - B - 0.0, B - 4.4, B - 4.4);
    g.restore();
    g.save();
    g.rotate(-Math.PI / 4);
    g.fillStyle = '#6cab4c';
    g.fillRect(2.4, 2.4, B - 4.8, B - 4.8);
    g.restore();
    g.fillStyle = '#c08552';
    g.beginPath();
    g.arc(B * 0.71, 0, 2.6, 0, 7);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 0.25;
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos((q * Math.PI) / 4) * x[2], Math.sin((q * Math.PI) / 4) * x[2]);
      g.stroke();
    }
    g.fillStyle = '#fff';
    for (const [a, b] of [
      [0, 0],
      [B * 0.707, B * 0.707],
      [B * 1.414, 0],
      [B * 0.707, -B * 0.707],
    ]) {
      g.fillRect(a - 0.4, b - 0.4, 0.8, 0.8);
    }
    g.restore();
    return;
  }
  const [cx, cz, L, W, an] = x;
  g.save();
  g.translate(cx, cz);
  g.rotate(an);
  if (kind === 'court' && sport === 'basketball') {
    // Concrete slab with a 28 x 15 m court marked out in the middle
    g.fillStyle = '#b7b2a8';
    g.fillRect(-L / 2, -W / 2, L, W);
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.lineWidth = 0.08;
    const cl = Math.min(28, L - 2) / 2;
    const cw = Math.min(15, W - 2) / 2;
    g.strokeRect(-cl, -cw, cl * 2, cw * 2);
    g.beginPath();
    g.moveTo(0, -cw);
    g.lineTo(0, cw);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 1.8, 0, Math.PI * 2);
    g.stroke();
    for (const q of [-1, 1]) {
      const bx = q * cl;
      g.strokeRect(Math.min(bx, bx - q * 5.8), -2.45, 5.8, 4.9);
      g.beginPath();
      g.arc(bx - q * 5.8, 0, 1.8, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      const a0 = q > 0 ? Math.PI / 2 + 0.25 : -Math.PI / 2 + 0.25;
      g.arc(bx - q * 1.575, 0, 6.75, a0, a0 + Math.PI - 0.5);
      g.stroke();
    }
  } else if (kind === 'court' && sport === 'padel') {
    // Orange padel court: net across the middle, service lines 6.95 m either side and the centre line between
    g.fillStyle = '#d2683f';
    g.fillRect(-L / 2, -W / 2, L, W);
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.lineWidth = 0.08;
    g.strokeRect(-L / 2 + 0.05, -W / 2 + 0.05, L - 0.1, W - 0.1);
    g.beginPath();
    for (const q of [-1, 1]) {
      g.moveTo(q * 6.95, -W / 2);
      g.lineTo(q * 6.95, W / 2);
    }
    g.moveTo(-6.95, 0);
    g.lineTo(6.95, 0);
    g.stroke();
  } else if (kind === 'court') {
    g.fillStyle = '#3f7fae';
    g.fillRect(-L / 2, -W / 2, L, W);
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 0.12;
    g.strokeRect(-L / 2 + 1, -W / 2 + 1, L - 2, W - 2);
    g.beginPath();
    g.moveTo(0, -W / 2 + 1);
    g.lineTo(0, W / 2 - 1);
    g.stroke();
  } else if (kind === 'diamond') {
    g.fillStyle = '#54783c';
    g.fillRect(-L / 2, -W / 2, L, W);
    g.fillStyle = '#a8774c';
    g.beginPath();
    g.arc(-L / 2 + 8, 0, Math.min(L, W) * 0.45, -0.8, 0.8);
    g.lineTo(-L / 2 + 8, 0);
    g.fill();
  } else if (sport === 'cricket') {
    // Oval outfield, the 30-yard circle and the pitch strip in the middle
    g.fillStyle = '#6aa94a';
    g.beginPath();
    g.ellipse(0, 0, L / 2, W / 2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#74b452';
    for (let i = -6; i < 6; i += 2) {
      g.fillRect((i * L) / 12, -W / 2, L / 12, W);
    }
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = 0.25;
    g.beginPath();
    g.ellipse(0, 0, L / 2 - 2.5, W / 2 - 2.5, 0, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([1.2, 1.2]);
    g.beginPath();
    g.arc(0, 0, Math.min(27.4, W / 2 - 6), 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#c9b07a';
    g.fillRect(-10.06 - 1.2, -1.52, 20.12 + 2.4, 3.05);
    g.strokeStyle = 'rgba(255,255,255,.95)';
    g.lineWidth = 0.08;
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(q * 8.84, -1.32);
      g.lineTo(q * 8.84, 1.32);
      g.stroke();
    }
  } else if (sport === 'mown') {
    // Grass with the stripes the mower leaves
    const n = Math.max(6, Math.round(L / 4));
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#7fb956' : '#74ad4d';
      g.fillRect(-L / 2 + (i * L) / n, -W / 2, L / n + 0.05, W);
    }
  } else {
    const fb = kind === 'football' || /american_football/.test(sport || '');
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#74b452' : '#68a648';
      g.fillRect(-L / 2 + (i * L) / 12, -W / 2, L / 12, W);
    }
    g.strokeStyle = 'rgba(255,255,255,.92)';
    g.lineWidth = 0.15;
    g.strokeRect(-L / 2 + 1, -W / 2 + 1, L - 2, W - 2);
    if (fb) {
      const ez = Math.min(9.1, L * 0.083);
      g.fillStyle = '#0b2545';
      g.fillRect(-L / 2 + 1, -W / 2 + 1, ez, W - 2);
      g.fillRect(L / 2 - 1 - ez, -W / 2 + 1, ez, W - 2);
      for (let k = 0; k <= 20; k++) {
        const xx = -L / 2 + 1 + ez + (k * (L - 2 - 2 * ez)) / 20;
        g.beginPath();
        g.moveTo(xx, -W / 2 + 1);
        g.lineTo(xx, W / 2 - 1);
        g.stroke();
        if (k % 2 === 0 && k > 1 && k < 19) {
          g.fillStyle = 'rgba(255,255,255,.92)';
          g.font = '700 3.2px "Barlow Semi Condensed", sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const num = String(50 - Math.abs(10 - k) * 5);
          for (const q of [1, -1]) {
            g.save();
            g.translate(xx, q * W * 0.32);
            if (q < 0) {
              g.rotate(Math.PI);
            }
            g.fillText(num, 0, 0);
            g.restore();
          }
        }
      }
    } else {
      g.beginPath();
      g.moveTo(0, -W / 2 + 1);
      g.lineTo(0, W / 2 - 1);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, Math.min(9.15, W * 0.15), 0, Math.PI * 2);
      g.stroke();
      g.strokeRect(-L / 2 + 1, -W * 0.3, Math.min(16.5, L * 0.15), W * 0.6);
      g.strokeRect(L / 2 - 1 - Math.min(16.5, L * 0.15), -W * 0.3, Math.min(16.5, L * 0.15), W * 0.6);
    }
  }
  g.restore();
}

const mapData = campus;

for (const l of [campus.R, campus.A, campus.L, campus.B]) {
  for (const o of l) {
    o._q = boundsOf(o.p, (o.w || 0) + 6);
  }
}

const crosswalks = [];

{
  const C = 40;
  const cell = new Map();
  const put = (k, v) => {
    if (!cell.has(k)) {
      cell.set(k, []);
    }
    cell.get(k).push(v);
  };
  for (const rd of campus.R) {
    if (['primary', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(rd.k)) {
      for (let i = 0; i < rd.p.length - 2; i += 2) {
        const [x0, z0, x1, z1] = boundsOf(rd.p.slice(i, i + 4));
        for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) {
          for (let c = Math.floor(z0 / C); c <= Math.floor(z1 / C); c++) {
            put(a + ',' + c, [rd, i]);
          }
        }
      }
    }
  }
  for (const rd of campus.R) {
    if (rd.k === 'footway' || rd.k === 'cycleway') {
      for (let i = 0; i < rd.p.length - 2; i += 2) {
        const ax = rd.p[i];
        const az = rd.p[i + 1];
        const bx = rd.p[i + 2];
        const bz = rd.p[i + 3];
        for (const [q, j] of cell.get(Math.floor((ax + bx) / 2 / C) + ',' + Math.floor((az + bz) / 2 / C)) ||
          []) {
          const cx = q.p[j];
          const cz = q.p[j + 1];
          const dx = q.p[j + 2] - cx;
          const dz = q.p[j + 3] - cz;
          const ex = bx - ax;
          const ez = bz - az;
          const den = ex * dz - ez * dx;
          if (Math.abs(den) < 1e-6) {
            continue;
          }
          const t = ((cx - ax) * dz - (cz - az) * dx) / den;
          const v = ((cx - ax) * ez - (cz - az) * ex) / den;
          if (t < -0.02 || t > 1.02 || v < -0.02 || v > 1.02) {
            continue;
          }
          const L = Math.hypot(ex, ez);
          const M = Math.hypot(dx, dz);
          if (L < 1 || Math.abs(ex * dx + ez * dz) / (L * M) > 0.8) {
            continue;
          }
          const x = ax + ex * t;
          const z = az + ez * t;
          if (crosswalks.some(w => Math.hypot(w[0] - x, w[1] - z) < 5)) {
            continue;
          }
          crosswalks.push([x, z, Math.atan2(dz, dx), q.w]);
        }
      }
    }
  }
}

// Faint patches of darker and lighter grass over a square
const patches = new Map();
function grassPatches(base, fine) {
  const key = [base.x, base.z, base.s, fine].join();
  if (!patches.has(key)) {
    const r = rng(fine ? 3 : 4);
    const list = Array.from({ length: fine ? 9000 : 5000 }, () => {
      const color = [
        'rgba(90,110,55,.10)',
        'rgba(120,140,70,.10)',
        'rgba(140,130,80,.07)',
        'rgba(70,95,50,.09)',
      ][(r() * 4) | 0];
      const x = base.x + r() * base.s;
      const z = base.z + r() * base.s;
      return [x, z, 4 + r() * (fine ? 30 : 70), color];
    });
    patches.set(key, list);
  }
  return patches.get(key);
}

export function paintGround(N, rect, fine, into) {
  const [c, g] = into || makeCanvas(N);
  const s = N / rect.s;
  g.setTransform(s, 0, 0, s, -rect.x * s, -rect.z * s);
  g.setLineDash([]);
  g.lineCap = g.lineJoin = 'round';
  const vis = o =>
    o._q[0] < rect.x + rect.s && o._q[2] > rect.x && o._q[1] < rect.z + rect.s && o._q[3] > rect.z;
  const D = {
    R: mapData.R.filter(vis),
    A: mapData.A.filter(vis),
    L: mapData.L.filter(vis),
    B: mapData.B.filter(vis),
  };
  const base = into ? INNER : rect;
  g.fillStyle = '#74a35a';
  g.fillRect(rect.x, rect.z, rect.s, rect.s);
  for (const [ax, az, ar, color] of grassPatches(base, fine)) {
    if (ax + ar < rect.x || ax - ar > rect.x + rect.s || az + ar < rect.z || az - ar > rect.z + rect.s) {
      continue;
    }
    g.fillStyle = color;
    g.beginPath();
    g.arc(ax, az, ar, 0, 7);
    g.fill();
  }
  const AC = {
    farm: '#a8ab62',
    rough: '#739c56',
    grass: '#7aab5c',
    wood: '#5f8440',
    scrub: '#719248',
    fairway: '#8fc05c',
    green: '#9ccc66',
    sand: '#ecd9a6',
    parking: '#676768',
    water: '#4d93a6',
    track: '#b8533c',
    pitch: '#6cab4c',
    bowl: '#a09a92',
    aggregate: '#c7ad86',
    plaza: '#d3c4a8',
    playground: '#c98d55',
    pool: '#58b9d8',
    garden: '#6f9a4a',
    apron: PATH_COLORS.concrete,
    paving: PATH_COLORS.brick,
    blocks: PATH_COLORS.paver,
    bed: '#5d4632',
    soil: '#8a7a55',
    gravel: '#a5a39b',
  };
  for (const k of [
    'farm',
    'rough',
    'grass',
    'wood',
    'scrub',
    'fairway',
    'green',
    'garden',
    'apron',
    'paving',
    'blocks',
    'bed',
    'soil',
    'gravel',
    'sand',
    'parking',
    'bowl',
    'playground',
    'plaza',
    'track',
    'water',
    'pool',
  ]) {
    g.fillStyle = AC[k];
    for (const a of D.A) {
      if (a.k === k) {
        tracePolygon(g, a.p, a.o);
        g.fill('evenodd');
      }
    }
  }
  for (const a of D.A) {
    if (a.k === 'track' && a.o) {
      g.fillStyle = '#6cab4c';
      tracePolygon(g, a.o[0]);
      g.fill();
    }
  }
  for (const a of D.A) {
    if ((a.k === 'pitch' || a.k === 'court' || a.k === 'diamond' || a.k === 'football') && a.x) {
      g.save();
      tracePolygon(g, a.p);
      g.clip();
      paintField(g, a.x, a.k, a.s, a.hp);
      g.restore();
    }
  }

  g.strokeStyle = '#4d93a6';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const l of D.L) {
    if (l.k === 'stream') {
      g.lineWidth = l.w || 2.6;
      traceLine(g, l.p);
      g.stroke();
    }
  }

  for (const k of [
    'track',
    'bridleway',
    'path',
    'cycleway',
    'footway',
    'pedestrian',
    'steps',
    'platform',
    'concrete',
    'brick',
  ]) {
    g.strokeStyle = PATH_COLORS[k];
    for (const rd of D.R) {
      if (rd.k === k) {
        g.strokeStyle = PATH_COLORS[k];
        g.lineWidth = rd.w;
        traceLine(g, rd.p);
        g.stroke();
        // Step edges and slab joints: a dashed line as wide as the path draws one dark band each
        const [line, dash] = CROSS_LINES[k] || [];
        if (line) {
          g.strokeStyle = line;
          g.setLineDash(dash);
          g.lineCap = 'butt';
          g.stroke();
          g.lineCap = 'round';
          g.setLineDash([]);
        }
      }
    }
  }

  // Grey block paving between red brick edges; edges first so that they open where two of these paths meet
  const paved = D.R.filter(rd => rd.k === 'paver');
  for (const [color, less] of [
    [PAVER_EDGE, 0],
    [PATH_COLORS.paver, 0.7],
  ]) {
    g.strokeStyle = color;
    for (const rd of paved) {
      g.lineWidth = rd.w - (rd.w < PAVED_LANE ? less : 0);
      traceLine(g, rd.p);
      g.stroke();
    }
  }
  if (fine) {
    g.strokeStyle = 'rgba(96,90,80,.4)';
    g.lineCap = 'butt';
    // The joints of blocks laid along the line p, over a width w
    const joints = (p, w) => {
      g.lineWidth = w;
      g.setLineDash([0.05, 0.35]);
      traceLine(g, p);
      g.stroke();
      g.setLineDash([]);
      g.lineWidth = 0.05;
      for (let d = 0.4; d < w / 2; d += 0.4) {
        for (const q of [-d, d]) {
          traceLine(g, offsetLine(p, q));
          g.stroke();
        }
      }
    };
    for (const rd of paved) {
      joints(rd.p, rd.w - 0.7);
    }
    for (const a of D.A.filter(a => a.k === 'blocks')) {
      const o = orientedBox(toPoints(a.p));
      const [dx, dz] = [(Math.cos(o.a) * o.L) / 2, (Math.sin(o.a) * o.L) / 2];
      g.save();
      tracePolygon(g, a.p, a.o);
      g.clip('evenodd');
      joints([o.cx - dx, o.cz - dz, o.cx + dx, o.cz + dz], o.W);
      g.restore();
    }
    g.lineCap = 'round';
  }

  const ORDER = [
    'service',
    'track',
    'living_street',
    'residential',
    'unclassified',
    'road',
    'busway',
    'tertiary_link',
    'tertiary',
    'secondary_link',
    'secondary',
    'primary_link',
    'primary',
    'trunk_link',
    'trunk',
    'motorway_link',
    'motorway',
  ];
  for (const k of ORDER) {
    if (!ROAD_COLORS[k]) {
      continue;
    }
    const curb = !['service', 'track'].includes(k);
    for (const rd of D.R) {
      if (rd.k === k && !rd.br) {
        if (curb) {
          g.strokeStyle = '#d2c8b6';
          g.lineWidth = rd.w + 1.1;
          traceLine(g, rd.p);
          g.stroke();
        }
      }
    }
    for (const rd of D.R) {
      if (rd.k === k && !rd.br) {
        g.strokeStyle = ROAD_COLORS[k];
        g.lineWidth = rd.w;
        traceLine(g, rd.p);
        g.stroke();
      }
    }
  }

  g.lineCap = 'butt';
  g.strokeStyle = 'rgba(240,240,236,.9)';
  for (const l of D.L) {
    if (l.k === 'dash' || l.k === 'chalk') {
      g.setLineDash(l.k === 'dash' ? [2, 3] : []);
      g.lineWidth = l.w;
      traceLine(g, l.p);
      g.stroke();
    }
  }
  g.setLineDash([]);
  if (fine) {
    for (const rd of D.R) {
      if (rd.br) {
        continue;
      }
      const k = rd.k;
      if (
        ['primary', 'secondary', 'tertiary', 'unclassified', 'primary_link', 'secondary_link'].includes(k) &&
        !rd.o
      ) {
        g.strokeStyle = '#e7c24a';
        g.lineWidth = 0.13;
        g.setLineDash([]);
        traceLine(g, offsetLine(rd.p, 0.14));
        g.stroke();
        traceLine(g, offsetLine(rd.p, -0.14));
        g.stroke();
      }
      if (['primary', 'secondary', 'motorway', 'trunk'].includes(k)) {
        g.strokeStyle = 'rgba(240,240,236,.9)';
        g.lineWidth = 0.13;
        traceLine(g, offsetLine(rd.p, rd.w / 2 - 0.45));
        g.stroke();
        traceLine(g, offsetLine(rd.p, -rd.w / 2 + 0.45));
        g.stroke();
      }
      if (rd.o && ['primary', 'secondary', 'tertiary', 'motorway', 'trunk'].includes(k) && rd.w > 7) {
        g.strokeStyle = 'rgba(240,240,236,.85)';
        g.lineWidth = 0.13;
        g.setLineDash([3, 9]);
        traceLine(g, rd.p);
        g.stroke();
        g.setLineDash([]);
      }
      if (rd.x) {
        g.strokeStyle = 'rgba(245,245,240,.92)';
        g.lineWidth = 3.2;
        g.setLineDash([0.5, 0.55]);
        traceLine(g, rd.p);
        g.stroke();
        g.setLineDash([]);
      }
    }
  }
  g.fillStyle = AC.aggregate;
  for (const a of D.A) {
    if (a.k === 'aggregate') {
      tracePolygon(g, a.p);
      g.fill();
    }
  }
  for (const [x, z, an, w] of crosswalks) {
    if (x < rect.x - 9 || x > rect.x + rect.s + 9 || z < rect.z - 9 || z > rect.z + rect.s + 9) {
      continue;
    }
    g.save();
    g.translate(x, z);
    g.rotate(an);
    g.fillStyle = 'rgba(236,236,230,.9)';
    for (let q = -w / 2 + 0.4; q < w / 2 - 0.4; q += 1.15) {
      g.fillRect(-1.5, q, 3, 0.6);
    }
    g.restore();
  }

  // Soft shade on the ground round the foot of every building
  g.strokeStyle = 'rgba(28,30,38,.09)';
  g.lineJoin = 'round';
  for (const b of D.B) {
    if ((b.m || 0) > 2.5 || b.c === 'canopy') {
      continue;
    }
    tracePolygon(g, b.p);
    for (const w of [4.4, 3, 1.8, 0.8]) {
      g.lineWidth = w;
      g.stroke();
    }
  }
  g.fillStyle = '#5b5955';
  for (const b of D.B) {
    if ((b.m || 0) > 2.5 || b.c === 'canopy') {
      continue;
    }
    tracePolygon(g, b.p);
    g.fill();
  }
  return [c, g];
}

// Where the ground is laid with concrete blocks: white on black over the campus, for the ground shader to draw the
// joints between the blocks close up
export const PAVING = { x: -320, z: -340, s: 680 };
export function paintPaving(N) {
  const [c, g] = makeCanvas(N);
  const s = N / PAVING.s;
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.setTransform(s, 0, 0, s, -PAVING.x * s, -PAVING.z * s);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = '#fff';
  for (const rd of mapData.R) {
    if (rd.k === 'paver' && !rd.br) {
      g.lineWidth = rd.w;
      traceLine(g, rd.p);
      g.stroke();
    }
  }
  for (const a of mapData.A) {
    if (a.k === 'blocks') {
      tracePolygon(g, a.p, a.o);
      g.fill('evenodd');
    }
  }
  return c;
}
