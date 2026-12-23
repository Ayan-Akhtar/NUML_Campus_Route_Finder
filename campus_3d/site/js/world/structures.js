// Bridges, walls, hedges, flower beds and stairs
import * as THREE from 'three';
import { boundsOf, pointInPolygon, rng, toPoints } from '../core/math.js';
import { Toon, grounded } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { showNear } from '../core/instances.js';
import { scene } from '../core/renderer.js';
import { PATH_COLORS } from './painting.js';
import { MeshBuilder, insetPolygon, toRgb } from './geometry.js';

// Line features raised off the ground: height, default width, colour
const LINE_STYLES = {
  seatwall: { h: 0.45, w: 0.5, c: '#b9b4a8' },
  hedge: { h: 1.4, w: 1.1, c: '#3f5a2e' },
  rosebed: { h: 0.4, w: 1.5, c: '#5a3a28' },
  flowerbed: { h: 0.6, w: 1.2, c: '#5a3a28' },
};

{
  const acc = new MeshBuilder();
  const con = [0.78, 0.76, 0.72];
  for (const rd of campus.R) {
    if (rd.br) {
      const p = toPoints(rd.p);
      const h0 = groundHeight(...p[0]) + 0.4;
      const h1 = groundHeight(...p[p.length - 1]) + 0.4;
      let L = 0;
      let tot = 0;
      for (let i = 1; i < p.length; i++) {
        tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      }
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.1) {
          continue;
        }
        const ya = h0 + ((h1 - h0) * L) / tot;
        L += l;
        const yb = h0 + ((h1 - h0) * L) / tot;
        const nx = ((-(b[1] - a[1]) / l) * rd.w) / 2;
        const nz = (((b[0] - a[0]) / l) * rd.w) / 2;
        const A0 = [a[0] + nx, ya, a[1] + nz];
        const A1 = [a[0] - nx, ya, a[1] - nz];
        const B0 = [b[0] + nx, yb, b[1] + nz];
        const B1 = [b[0] - nx, yb, b[1] - nz];
        const tc = PATH_COLORS[rd.k] ? toRgb(PATH_COLORS[rd.k]) : toRgb('#45474a');
        acc.tri(A0, B0, A1, [0, 0], [1, 0], [0, 1], tc, -1);
        acc.tri(A1, B0, B1, [0, 1], [1, 0], [1, 1], tc, -1);
        for (const s of [1, -1]) {
          const a2 = [a[0] + nx * s, ya, a[1] + nz * s];
          const b2 = [b[0] + nx * s, yb, b[1] + nz * s];
          acc.tri(a2, [a2[0], ya + 1.1, a2[2]], b2, [0, 0], [0, 1], [1, 0], con, -1);
          acc.tri(b2, [a2[0], ya + 1.1, a2[2]], [b2[0], yb + 1.1, b2[2]], [1, 0], [0, 1], [1, 1], con, -1);
          acc.tri(a2, b2, [a2[0], ya - 1.2, a2[2]], [0, 0], [1, 0], [0, 1], con, -1);
          acc.tri(b2, [b2[0], yb - 1.2, b2[2]], [a2[0], ya - 1.2, a2[2]], [1, 0], [1, 1], [0, 1], con, -1);
        }
      }
    }
  }
  for (const l of campus.L) {
    const style = LINE_STYLES[l.k];
    if (style) {
      const p = toPoints(l.p);
      const w = l.w || style.w;
      // Narrow hedges are low clipped edgings: none stands much taller than it is wide
      const hgt = l.k === 'hedge' ? Math.min(style.h, w * 1.3) : style.h;
      const c = toRgb(style.c);
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.2) {
          continue;
        }
        const nx = ((-(b[1] - a[1]) / L) * w) / 2;
        const nz = (((b[0] - a[0]) / L) * w) / 2;
        const ya = groundHeight(...a) - 0.3;
        const yb = groundHeight(...b) - 0.3;
        // Closed ends
        for (const [q, y, end] of [
          [a, ya, i === 1],
          [b, yb, i === p.length - 1],
        ]) {
          if (end) {
            const c0 = [q[0] + nx, y, q[1] + nz];
            const c1 = [q[0] - nx, y, q[1] - nz];
            const t0 = [c0[0], y + hgt, c0[2]];
            const t1 = [c1[0], y + hgt, c1[2]];
            acc.tri(c0, c1, t0, [0, 0], [1, 0], [0, 1], c, -1);
            acc.tri(c1, t1, t0, [1, 0], [1, 1], [0, 1], c, -1);
          }
        }
        for (const s of [1, -1]) {
          const a2 = [a[0] + nx * s, ya, a[1] + nz * s];
          const b2 = [b[0] + nx * s, yb, b[1] + nz * s];
          if (s > 0) {
            acc.tri(a2, b2, [a2[0], ya + hgt, a2[2]], [0, 0], [1, 0], [0, 1], c, -1);
            acc.tri(b2, [b2[0], yb + hgt, b2[2]], [a2[0], ya + hgt, a2[2]], [1, 0], [1, 1], [0, 1], c, -1);
          } else {
            acc.tri(a2, [a2[0], ya + hgt, a2[2]], b2, [0, 0], [0, 1], [1, 0], c, -1);
            acc.tri(b2, [a2[0], ya + hgt, a2[2]], [b2[0], yb + hgt, b2[2]], [1, 0], [0, 1], [1, 1], c, -1);
          }
        }
        acc.tri(
          [a[0] + nx, ya + hgt, a[1] + nz],
          [b[0] + nx, yb + hgt, b[1] + nz],
          [a[0] - nx, ya + hgt, a[1] - nz],
          [0, 0],
          [1, 0],
          [0, 1],
          c,
          -1,
        );
        acc.tri(
          [a[0] - nx, ya + hgt, a[1] - nz],
          [b[0] + nx, yb + hgt, b[1] + nz],
          [b[0] - nx, yb + hgt, b[1] - nz],
          [0, 1],
          [1, 0],
          [1, 1],
          c,
          -1,
        );
      }
    }
  }
  if (acc.p.length) {
    const mat = grounded(new Toon({ vertexColors: true, side: THREE.DoubleSide }));
    for (const { geo } of acc.tiles(250)) {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }
}
{
  const T = [];
  for (const rd of campus.R) {
    if (rd.k === 'steps') {
      const p = toPoints(rd.p);
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1];
        const b = p[i];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.6) {
          continue;
        }
        const n = Math.min(60, Math.max(2, Math.round(L / 0.42)));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const x = a[0] + (b[0] - a[0]) * t;
          const z = a[1] + (b[1] - a[1]) * t;
          T.push([x, groundHeight(x, z) + 0.09, z, Math.atan2(b[1] - a[1], b[0] - a[0]), L / n + 0.05, rd.w]);
        }
      }
    }
  }
  const g = new THREE.BoxGeometry(1, 0.5, 1);
  g.translate(0, -0.25, 0);
  const im = new THREE.InstancedMesh(g, new Toon({ color: 0xb7b1a4 }), T.length);
  const d = new THREE.Object3D();
  T.forEach(([x, y, z, a, l, w], k) => {
    d.position.set(x, y, z);
    d.rotation.set(0, -a, 0);
    d.scale.set(l * 0.86, 1, w);
    d.updateMatrix();
    im.setMatrixAt(k, d.matrix);
  });
  im.receiveShadow = true;
  im.castShadow = true;
  scene.add(im);
}

// Marigolds: bushy plants with a few blooms each, planted along the flower beds (kiyari) and over the planted ones
{
  const leaves = [];
  const blooms = [];
  const r = rng(27);
  const COLORS = ['#f5c531', '#f2b630', '#f07a2a', '#e8641c'];
  const ROSES = ['#f7f3ec', '#f7f3ec', '#e98fa4'];
  // A plant flowers in one colour
  const plant = (x, y, z, s, color) => {
    leaves.push([x, y, z, s, r() < 0.5 ? '#4f7f35' : '#3f6d2c']);
    for (let k = 0; k < 5; k++) {
      const q = r() * Math.PI * 2;
      const out = s * (0.3 + r() * 0.6);
      blooms.push([
        x + Math.cos(q) * out,
        y + s * (0.75 + r() * 0.4),
        z + Math.sin(q) * out,
        0.045 + r() * 0.025,
        color,
      ]);
    }
  };
  for (const a of campus.A) {
    if (a.k !== 'bed') {
      continue;
    }
    const p = toPoints(a.p);
    const inner = insetPolygon(p, 0.3);
    const [x0, z0, x1, z1] = boundsOf(a.p);
    for (let x = x0; x < x1; x += 0.3) {
      for (let z = z0; z < z1; z += 0.3) {
        const X = x + (r() - 0.5) * 0.2;
        const Z = z + (r() - 0.5) * 0.2;
        if (pointInPolygon(X, Z, inner)) {
          const s = 0.2 + r() * 0.08;
          plant(X, groundHeight(X, Z) + 0.25 + s * 0.6, Z, s, COLORS[r() < 0.8 ? 0 : 1]);
        }
      }
    }
  }
  for (const l of campus.L) {
    const roses = l.k === 'rosebed';
    if (l.k !== 'flowerbed' && !roses) {
      continue;
    }
    const p = toPoints(l.p);
    const w = (l.w || LINE_STYLES.flowerbed.w) - 0.4;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1];
      const b = p[i];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ux = (b[0] - a[0]) / L;
      const uz = (b[1] - a[1]) / L;
      const ya = groundHeight(...a) + 0.3;
      const yb = groundHeight(...b) + 0.3;
      for (let t = 0.3; t < L - 0.2; t += 0.22) {
        const o = (r() - 0.5) * w;
        const s = (0.15 + r() * 0.08) * (roses ? 1.7 : 1);
        const x = a[0] + ux * t - uz * o;
        const z = a[1] + uz * t + ux * o;
        const y = ya + ((yb - ya) * t) / L + s * 0.6;
        plant(x, y, z, s, roses ? ROSES[(r() * ROSES.length) | 0] : COLORS[(r() * COLORS.length) | 0]);
      }
    }
  }
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  for (const [list, reach] of [
    [leaves, 130],
    [blooms, 75],
  ]) {
    if (!list.length) {
      continue;
    }
    const im = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new Toon({ color: 0xffffff }),
      list.length,
    );
    list.forEach(([x, y, z, s, color], k) => {
      d.position.set(x, y, z);
      d.rotation.set(0, k, 0);
      d.scale.setScalar(s);
      d.updateMatrix();
      im.setMatrixAt(k, d.matrix);
      im.setColorAt(k, c.set(color));
    });
    im.receiveShadow = true;
    showNear(im, reach);
  }
}
