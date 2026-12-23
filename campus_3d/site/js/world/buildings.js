// Walls and roofs for every building
import * as THREE from 'three';
import { status, tick } from '../core/dom.js';
import { orientedBox, rng, toPoints } from '../core/math.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { FACADES } from './facades.js';
import {
  addBox,
  addQuad,
  addTriangle,
  bucket,
  cross3,
  groupOf,
  insetPolygon,
  sub3,
  toRgb,
} from './geometry.js';

status(0.55);
await tick();

const SIDING = [
  '#f4f1ea',
  '#ece3cf',
  '#e9dfbf',
  '#d9d7d0',
  '#c2cbb0',
  '#bccad6',
  '#cdb894',
  '#a9b2b8',
  '#efe6d6',
  '#d4c3a6',
  '#e8e2d6',
  '#b7a58a',
];
const PLASTER = [
  '#f3ede0',
  '#efe3c8',
  '#e9d9b4',
  '#f4f1ea',
  '#e6d2b8',
  '#dfe0da',
  '#ecd2c0',
  '#d9c9a8',
  '#f0e6cf',
  '#e2dccd',
];
const SHINGLE = ['#4a4a4c', '#55493f', '#3a3a3c', '#5e5650', '#4a5059', '#6b5b4e', '#3f3f3f'];
const METAL_COLORS = ['#e2e4e5', '#c9cdd0', '#b8bfc4', '#8f3b33', '#5d7a5a', '#d6d2c8'];
export const TYPE_NAMES = {
  university: 'University building',
  dormitory: 'Residence hall',
  house: 'House',
  detached: 'House',
  semidetached_house: 'Duplex',
  apartments: 'Apartments',
  retail: 'Shop',
  commercial: 'Commercial',
  church: 'Church',
  mosque: 'Mosque',
  garage: 'Garage',
  shed: 'Shed',
  stadium: 'Stadium',
  parking: 'Parking structure',
  yes: 'Building',
  industrial: 'Industrial',
  school: 'School',
  hotel: 'Hotel',
  office: 'Office',
  farm_auxiliary: 'Farm building',
  barn: 'Barn',
  greenhouse: 'Greenhouse',
  residential: 'Residential',
  roof: 'Canopy',
  part: 'Building section',
};
export const MATERIAL_NAMES = {
  stone: 'Stone',
  brick: 'Brick',
  siding: 'Painted siding',
  plaster: 'Painted plaster',
  numl: 'Render with terracotta trim',
  glass: 'Glass and stone',
  concrete: 'Concrete',
  metal: 'Metal panels',
  deck: 'Concrete deck',
  stand: 'Concrete stands',
  canopy: 'Canopy',
};
export const landmarkQueue = [];
export const buildings = campus.B;
const buildQueue = [];

for (let id = 0; id < buildings.length; id++) {
  const b = buildings[id];
  const p = toPoints(b.p);
  b._p = p;
  let sx = 0;
  let sz = 0;
  for (const [x, z] of p) {
    sx += x;
    sz += z;
  }
  b._c = [sx / p.length, sz / p.length];
  b._h0 = b.h;
  if (b.custom) {
    b._g = 'campus';
    b._top = b.b + b.h;
    b._y0 = b.b;
    landmarkQueue.push({ type: b.custom, b, id });
    continue;
  }
  if (b.v) {
    b._g = groupOf(b);
    b._top = b.b + b.h;
    b._y0 = b.b - 3;
    for (const q of b.v) {
      buildQueue.push([Object.assign(Object.create(b), { p: q.p, h: q.h, o: q.o || [], v: null }), id]);
    }
  } else {
    buildQueue.push([b, id]);
  }
}

for (const [b, id] of buildQueue) {
  const p = toPoints(b.p);
  // Base height is the lowest corner, so raise roofs on slopes
  if (!b.ms && !b.abs && !b.m) {
    let mx = -1e9;
    for (const [x, z] of p) {
      mx = Math.max(mx, groundHeight(x, z));
    }
    const drop = mx - b.b;
    if (drop > 1.5) {
      b.h += b.c === 'canopy' ? drop : drop * 0.6;
    }
  }
  const cls = b.c;
  const grp = groupOf(b);
  b._g = grp;
  const A = bucket('w|' + cls + '|' + grp);
  const F = FACADES[cls] || FACADES.concrete;
  const r = rng(id * 7 + 3);
  let wc;
  if (b.k) {
    wc = toRgb(b.k);
  } else if (cls === 'numl') {
    wc = [1, 1, 1];
  } else if (cls === 'siding') {
    wc = toRgb(SIDING[(r() * SIDING.length) | 0]);
  } else if (cls === 'plaster') {
    wc = toRgb(PLASTER[(r() * PLASTER.length) | 0]);
  } else if (cls === 'metal') {
    wc = toRgb(METAL_COLORS[(r() * METAL_COLORS.length) | 0]);
  } else {
    const v = 0.9 + r() * 0.2;
    wc = [v, v * (0.98 + r() * 0.04), v * (0.96 + r() * 0.06)];
  }
  const y0 = b.m ? b.b + b.m : b.b - 3;
  const yTop = b.b + b.h;
  const yb = cls === 'canopy' ? yTop - 0.5 : y0;
  b._top = yTop + (b.xs ? Math.max(...b.xs.map(q => q[5])) : b.x ? b.x[5] : 0);
  b._y0 = y0;

  const windowed = cls !== 'canopy';
  const nf = Math.max(1, Math.round((b.h - (b.m || 0)) / F.fl));
  const vb = b.m ? y0 : b.b;
  const vs = nf / 4 / (yTop - vb);
  for (const ring of [p, ...(b.o || []).map(toPoints)]) {
    let run = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 0.05) {
        continue;
      }
      const ta = yTop;
      const tc = yTop;
      const nx = (c[1] - a[1]) / L;
      const nz = -(c[0] - a[0]) / L;
      const n = [nx, 0, nz];
      let u0;
      let u1;
      let v;
      if (windowed) {
        const nb = L < F.bay * 0.55 ? 0 : Math.max(1, Math.round(L / F.bay));
        u0 = nb ? ((r() * 4) | 0) / 4 : 0.002;
        u1 = nb ? u0 + nb / 4 : Math.min(0.044, u0 + L / (F.bay * 4));
        v = y => (y - vb) * vs;
      } else {
        u0 = run / (F.bay * 4);
        u1 = (run + L) / (F.bay * 4);
        v = y => (y - b.b) / (F.fl * 4);
      }
      run += L;
      const lo = windowed && !b.m ? Math.max(yb, b.b) : yb;
      const A0 = [a[0], lo, a[1]];
      const A1 = [a[0], ta, a[1]];
      const C0 = [c[0], lo, c[1]];
      const C1 = [c[0], tc, c[1]];
      A.tri(A0, A1, C0, [u0, v(lo)], [u0, v(ta)], [u1, v(lo)], wc, id, n);
      A.tri(C0, A1, C1, [u1, v(lo)], [u0, v(ta)], [u1, v(tc)], wc, id, n);
      if (lo > yb) {
        addQuad(
          (cls === 'stone' || cls === 'glass' ? 'hk|' : 'cp|') + grp,
          [a[0], yb, a[1]],
          [c[0], yb, c[1]],
          [c[0], lo, c[1]],
          [a[0], lo, a[1]],
          n,
          cls === 'stone' || cls === 'glass' ? [1, 1, 1] : toRgb('#8d877e'),
          id,
        );
      }
    }
  }

  const rc =
    cls === 'canopy' && b.k
      ? toRgb(b.k)
      : cls === 'siding'
        ? toRgb(SHINGLE[(r() * SHINGLE.length) | 0])
        : cls === 'metal'
          ? toRgb(METAL_COLORS[(r() * METAL_COLORS.length) | 0])
          : cls === 'numl'
            ? toRgb(['#c9c5bd', '#bfbbb3', '#d1cdc4'][(r() * 3) | 0])
            : cls === 'stone'
              ? toRgb(['#8d97a6', '#828c9c', '#98a0ab'][(r() * 3) | 0])
              : toRgb(['#b0806a', '#8f8c94', '#a98b72'][(r() * 3) | 0]);
  if (b.r && (b.x || b.xs)) {
    if (b.xs) {
      const ct = p.map(([x, z]) => new THREE.Vector2(x, z));
      try {
        for (const t of THREE.ShapeUtils.triangulateShape(
          ct,
          (b.o || []).map(h => toPoints(h).map(([x, z]) => new THREE.Vector2(x, z))),
        )) {
          const al = [
            ...ct,
            ...(b.o || []).flatMap(h => toPoints(h).map(([x, z]) => new THREE.Vector2(x, z))),
          ];
          addTriangle('rs|' + grp, ...t.map(i => [al[i].x, yTop + 0.03, al[i].y]), [0, 1, 0], rc, id);
        }
      } catch (e) {}
    }
    for (const RX of b.xs || [b.x]) {
      const [cx, cz, L, W, an, rh] = RX;
      const ca = Math.cos(an);
      const sa = Math.sin(an);
      const ov = cls === 'stone' ? 0.3 : 0.45;
      const P = (u, v, y) => [cx + u * ca - v * sa, y, cz + u * sa + v * ca];
      const hl = L / 2 + ov;
      const hw = W / 2 + ov;
      const y = yTop - ((ov * rh) / (W / 2)) * 0.5;
      const yr = yTop + rh;
      const rl = b.r === 2 ? Math.max(0, L / 2 - W / 2) : hl;
      const e1 = P(-hl, -hw, y);
      const e2 = P(hl, -hw, y);
      const e3 = P(hl, hw, y);
      const e4 = P(-hl, hw, y);
      const r1 = P(-rl, 0, yr);
      const r2 = P(rl, 0, yr);
      const ruv = q => [(q[0] * ca + q[2] * sa) / 6, ((q[1] - y) * 1.6) / 6 + (-q[0] * sa + q[2] * ca) / 6];
      const face = (a, b2, c2) => {
        const ux = b2[0] - a[0];
        const uz = b2[2] - a[2];
        const vx = c2[0] - a[0];
        const vz = c2[2] - a[2];
        const ny = uz * vx - ux * vz;
        return ny >= 0 ? [a, b2, c2] : [a, c2, b2];
      };
      for (const t of [
        [e1, e2, r2],
        [e1, r2, r1],
        [e3, e4, r1],
        [e3, r1, r2],
      ]) {
        const [a, b2, c2] = face(...t);
        bucket('rs|' + grp).tri(a, b2, c2, ruv(a), ruv(b2), ruv(c2), rc, id);
      }
      if (b.r === 2) {
        for (const t of [
          [e2, e3, r2],
          [e4, e1, r1],
        ]) {
          const [a, b2, c2] = face(...t);
          bucket('rs|' + grp).tri(a, b2, c2, ruv(a), ruv(b2), ruv(c2), rc, id);
        }
      } else {
        for (const s of [-1, 1]) {
          const g1 = P((s * L) / 2, -W / 2, yTop);
          const g2 = P((s * L) / 2, W / 2, yTop);
          const q1 = P((s * L) / 2, 0, yr);
          const n = [s * ca, 0, s * sa];
          if (cls === 'stone' || cls === 'brick') {
            addTriangle((cls === 'stone' ? 'hk|' : 'bk|') + grp, g1, g2, q1, n, wc, id);
          } else {
            const c = cross3(sub3(g2, g1), sub3(q1, g1));
            const f = c[0] * n[0] + c[2] * n[2] >= 0;
            const uu = q => [0.01, (q[1] - vb) * vs];
            if (f) {
              A.tri(g1, g2, q1, uu(g1), uu(g2), uu(q1), wc, id, n);
            } else {
              A.tri(g1, q1, g2, uu(g1), uu(q1), uu(g2), wc, id, n);
            }
          }
        }
      }
      const fc = cls === 'siding' ? [0.9, 0.9, 0.88] : [0.62, 0.6, 0.56];
      for (const [q, w, s] of [
        [e1, e2, -1],
        [e3, e4, 1],
      ]) {
        addQuad(
          'cp|' + grp,
          [q[0], y - 0.28, q[2]],
          [w[0], y - 0.28, w[2]],
          [w[0], y + 0.02, w[2]],
          [q[0], y + 0.02, q[2]],
          [-sa * s, 0, ca * s],
          fc,
          id,
        );
      }
    }
  } else {
    const contour = p.map(([x, z]) => new THREE.Vector2(x, z));
    const holes = (b.o || []).map(h => toPoints(h).map(([x, z]) => new THREE.Vector2(x, z)));
    let tris;
    try {
      tris = THREE.ShapeUtils.triangulateShape(contour, holes);
    } catch (e) {
      tris = [];
    }
    const all = [...contour, ...holes.flat()];
    const tgt = bucket('rf|' + grp);
    {
      const rcol =
        cls === 'stone' || cls === 'brick'
          ? toRgb('#d6d1c5')
          : cls === 'glass'
            ? toRgb('#d9d8d4')
            : rc.map(v => Math.min(1, v * 1.6));
      for (const [i0, i1, i2] of tris) {
        const P3 = (i, yy) => {
          const v = all[i];
          return [v.x, yy, v.y];
        };
        const a = P3(i0, yTop + 0.02);
        let b2 = P3(i1, yTop + 0.02);
        let c2 = P3(i2, yTop + 0.02);
        if (cross3(sub3(b2, a), sub3(c2, a))[1] < 0) {
          [b2, c2] = [c2, b2];
        }
        const uv = q => [q[0] / 14, q[2] / 14];
        tgt.tri(a, b2, c2, uv(a), uv(b2), uv(c2), rcol, id);
        if (b.m || cls === 'canopy') {
          const d = q => [q[0], yb, q[2]];
          bucket('cp|' + grp).tri(
            d(a),
            d(c2),
            d(b2),
            [0, 0],
            [1, 0],
            [0, 1],
            [0.5, 0.5, 0.5],
            id,
            [0, -1, 0],
          );
        }
      }
      if (cls === 'canopy') {
        const o = orientedBox(p);
        // Posts down both long sides, about every 6 m
        const n = Math.max(1, Math.round((o.L * 0.84) / 6));
        for (let k = 0; k <= n; k++) {
          const u = -0.42 + (0.84 * k) / n;
          for (const w of [-0.4, 0.4]) {
            const x = o.cx + u * o.L * Math.cos(o.a) - w * o.W * Math.sin(o.a);
            const z = o.cz + u * o.L * Math.sin(o.a) + w * o.W * Math.cos(o.a);
            addBox(
              'cp|' + grp,
              (a, c) => [x + a, z + c],
              -0.15,
              0.15,
              -0.15,
              0.15,
              groundHeight(x, z) - 0.3,
              yb,
              [0.6, 0.6, 0.6],
              id,
            );
          }
        }
      }

      if (
        ['stone', 'brick', 'numl', 'concrete', 'glass', 'metal', 'siding'].includes(cls) &&
        b.h > 3.5 &&
        !b.m
      ) {
        const hp = cls === 'stone' || cls === 'brick' || cls === 'numl' ? 0.8 : 0.45;
        const cc =
          cls === 'stone'
            ? toRgb('#c9c0ae')
            : cls === 'brick'
              ? toRgb('#cfc6b6')
              : cls === 'numl'
                ? b.k
                  ? toRgb(b.k)
                  : toRgb('#f1eee7')
                : cls === 'glass'
                  ? toRgb('#8d9296')
                  : toRgb('#b9b5ad');
        for (const ring of [p, ...(b.o || []).map(toPoints)]) {
          const hole = ring !== p;
          const ou = insetPolygon(ring, hole ? 0.12 : -0.12);
          const inn = insetPolygon(ring, hole ? -0.42 : 0.42);
          const m = ring.length;
          for (let i = 0; i < m; i++) {
            const j = (i + 1) % m;
            const L = Math.hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1]);
            if (L < 0.05) {
              continue;
            }
            const n = [(ring[j][1] - ring[i][1]) / L, 0, -(ring[j][0] - ring[i][0]) / L];
            const k = 'cp|' + grp;
            const a = ou[i];
            const c = ou[j];
            const ia = inn[i];
            const ic = inn[j];
            const yt = yTop + hp;
            addQuad(
              k,
              [a[0], yTop - 0.3, a[1]],
              [c[0], yTop - 0.3, c[1]],
              [c[0], yt, c[1]],
              [a[0], yt, a[1]],
              n,
              cc,
              id,
            );
            addQuad(
              k,
              [a[0], yt, a[1]],
              [c[0], yt, c[1]],
              [ic[0], yt, ic[1]],
              [ia[0], yt, ia[1]],
              [0, 1, 0],
              cc.map(v => v * 0.95),
              id,
            );
            addQuad(
              k,
              [ia[0], yTop, ia[1]],
              [ic[0], yTop, ic[1]],
              [ic[0], yt, ic[1]],
              [ia[0], yt, ia[1]],
              [-n[0], 0, -n[2]],
              cc.map(v => v * 0.8),
              id,
            );
          }
        }
      }
    }
  }
}
