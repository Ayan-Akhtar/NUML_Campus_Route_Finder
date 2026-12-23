// Curbs: plain concrete in town, painted yellow and black along the lanes inside the campus
import * as THREE from 'three';
import { boundsOf, pointInPolygon, toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { hideBeyond } from '../core/instances.js';
import { scene } from '../core/renderer.js';
import { CAMPUS_OUTLINE, MeshBuilder, toRgb } from './geometry.js';
import { PATH_COLORS, PAVED_LANE } from './painting.js';
import { CELL_SIZE, cellKey, inBuilding } from './collision.js';

{
  const accC = new MeshBuilder();
  const PLAIN = toRgb('#c4beb3');
  const YELLOW = toRgb('#e8b923');
  const BLACK = toRgb('#1f1f21');
  const VEHK = new Set([
    'primary',
    'secondary',
    'tertiary',
    'residential',
    'unclassified',
    'primary_link',
    'secondary_link',
    'tertiary_link',
    'living_street',
  ]);
  // Lanes with painted kerbs; every path opens them
  const onCampus = rd =>
    (rd.k === 'service' || (rd.k === 'paver' && rd.w >= PAVED_LANE)) &&
    pointInPolygon(...[0, 1].map(k => (rd.p[k] + rd.p[rd.p.length - 2 + k]) / 2), CAMPUS_OUTLINE);
  const seg2 = new Map();
  campus.R.forEach((rd, ri) => {
    if (!VEHK.has(rd.k) && !PATH_COLORS[rd.k] && rd.k !== 'service') {
      return;
    }
    const p = rd.p;
    for (let i = 0; i < p.length - 2; i += 2) {
      const i0 = Math.floor(Math.min(p[i], p[i + 2]) / CELL_SIZE);
      const i1 = Math.floor(Math.max(p[i], p[i + 2]) / CELL_SIZE);
      const j0 = Math.floor(Math.min(p[i + 1], p[i + 3]) / CELL_SIZE);
      const j1 = Math.floor(Math.max(p[i + 1], p[i + 3]) / CELL_SIZE);
      for (let a = i0; a <= i1; a++) {
        for (let c = j0; c <= j1; c++) {
          const k = cellKey(a, c);
          if (!seg2.has(k)) {
            seg2.set(k, []);
          }
          seg2.get(k).push([p[i], p[i + 1], p[i + 2], p[i + 3], rd.w / 2, ri, !!PATH_COLORS[rd.k]]);
        }
      }
    }
  });
  const onOther = (x, z, ri, painted) => {
    const l = seg2.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)));
    if (!l) {
      return false;
    }
    for (const [ax, az, bx, bz, hw, r2, path] of l) {
      if (r2 === ri || (path && !painted)) {
        continue;
      }
      const dx = bx - ax;
      const dz = bz - az;
      const L = dx * dx + dz * dz || 1;
      let t = ((x - ax) * dx + (z - az) * dz) / L;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + 0.6) {
        return true;
      }
    }
    return false;
  };
  // No curbs across paved lots: OSM lanes running through a plaza (Gate 1 bus stand) are not kerbed.
  const lots = campus.A.filter(a => a.k === 'parking').map(a => [boundsOf(a.p), toPoints(a.p)]);
  const inLot = (x, z) =>
    lots.some(([b, p]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && pointInPolygon(x, z, p));
  const quad = (A, B, C, Q, n, cc) => {
    const ux = B[0] - A[0];
    const uy = B[1] - A[1];
    const uz = B[2] - A[2];
    const vx = C[0] - A[0];
    const vy = C[1] - A[1];
    const vz = C[2] - A[2];
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) {
      accC.tri(A, C, B, [0, 0], [1, 1], [1, 0], cc, -1, n);
      accC.tri(A, Q, C, [0, 0], [0, 1], [1, 1], cc, -1, n);
    } else {
      accC.tri(A, B, C, [0, 0], [1, 0], [1, 1], cc, -1, n);
      accC.tri(A, C, Q, [0, 0], [1, 1], [0, 1], cc, -1, n);
    }
  };
  campus.R.forEach((rd, ri) => {
    const painted = onCampus(rd);
    if ((!VEHK.has(rd.k) && !painted) || rd.br || rd.nk) {
      return;
    }
    const p = toPoints(rd.p);
    for (const s of [1, -1]) {
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i];
        const b = p[i + 1];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.2) {
          continue;
        }
        const nx = (-(b[1] - a[1]) / L) * s;
        const nz = ((b[0] - a[0]) / L) * s;
        const off = rd.w / 2;
        const n = Math.max(1, Math.ceil(L / (painted ? 0.8 : 5)));
        for (let k = 0; k < n; k++) {
          const t0 = k / n;
          const t1 = (k + 1) / n;
          const x0 = a[0] + (b[0] - a[0]) * t0 + nx * off;
          const z0 = a[1] + (b[1] - a[1]) * t0 + nz * off;
          const x1 = a[0] + (b[0] - a[0]) * t1 + nx * off;
          const z1 = a[1] + (b[1] - a[1]) * t1 + nz * off;
          const mxp = (x0 + x1) / 2;
          const mzp = (z0 + z1) / 2;
          if (onOther(mxp, mzp, ri, painted) || inBuilding(mxp, mzp) >= 0 || inLot(mxp, mzp)) {
            continue;
          }
          const y0 = groundHeight(x0, z0);
          const y1 = groundHeight(x1, z1);
          const h = 0.16;
          const w = painted ? 0.2 : 0.3;
          const color = !painted ? PLAIN : k % 2 ? YELLOW : BLACK;
          const I0 = [x0, y0 + h, z0];
          const I1 = [x1, y1 + h, z1];
          const O0 = [x0 + nx * w, y0 + h, z0 + nz * w];
          const O1 = [x1 + nx * w, y1 + h, z1 + nz * w];
          quad([x0, y0 - 0.1, z0], [x1, y1 - 0.1, z1], I1, I0, [-nx, 0, -nz], color);
          quad(I0, I1, O1, O0, [0, 1, 0], color);
          quad([O0[0], y0 - 0.1, O0[2]], [O1[0], y1 - 0.1, O1[2]], O1, O0, [nx, 0, nz], color);
        }
      }
    }
  });
  if (accC.p.length) {
    const mat = new Toon({ color: 0xffffff, vertexColors: true });
    for (const { geo } of accC.tiles(350)) {
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      scene.add(m);
      hideBeyond(m, 400);
    }
  }
}
