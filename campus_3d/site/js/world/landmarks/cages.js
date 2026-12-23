// Netting round the courts: a tall net on all four sides of the futsal ground, glass and mesh round the padel courts
import * as THREE from 'three';
import { pointInPolygon } from '../../core/math.js';
import { Toon } from '../../core/toon.js';
import { addBarrier } from '../barriers.js';
import { campus } from '../data.js';
import { CAMPUS_OUTLINE, addBox, toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { WHITE, frame, landmarkMeshes } from './shared.js';

const POST = toRgb('#4b5358');

// One square metre of netting, tiled
function netting(color, cells) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.strokeStyle = color;
  g.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    const t = (i * 128) / cells;
    g.beginPath();
    g.moveTo(t, 0);
    g.lineTo(t, 128);
    g.moveTo(0, t);
    g.lineTo(128, t);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new Toon({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false });
}
const futsalNet = netting('#1f5b3a', 6);
const goalNet = netting('#e9ece8', 7);
const meshNet = netting('#2b2f33', 8);
const glass = new Toon({
  color: 0xbfd6dc,
  transparent: true,
  opacity: 0.35,
  side: THREE.DoubleSide,
  depthWrite: false,
});

// An upright sheet from a to b between heights y0 and y1
function sheet(a, b, y0, y1, mat) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const p = new THREE.PlaneGeometry(len, y1 - y0);
  const uv = p.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * len, uv.getY(i) * (y1 - y0));
  }
  p.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  p.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
  landmarkMeshes.push([p, mat]);
}

const post = (fr, u, v, r, y0, y1) => addBox('cp|campus', fr, u - r, u + r, v - r, v + r, y0, y1, POST, -1);

// Lowest and highest ground under an L x W court
function ground(fr, L, W) {
  const h = [-1, 0, 1].flatMap(p => [-1, 0, 1].map(q => groundHeight(...fr((p * L) / 2, (q * W) / 2))));
  return [Math.min(...h), Math.max(...h)];
}

const DOOR = 0.9;
const DOOR_HEIGHT = 2.3;

function futsalCage([cx, cz, L, W, an]) {
  const fr = frame(cx, cz, an);
  const [lo, hi] = ground(fr, L, W);
  const top = hi + 6;
  const l = L / 2;
  const w = W / 2;
  const corners = [
    [-l, -w],
    [l, -w],
    [l, w],
    [-l, w],
  ];
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % 4];
    const along = i % 2 === 0;
    const len = along ? L : W;
    const at = t => [p[0] + ((q[0] - p[0]) * t) / len, p[1] + ((q[1] - p[1]) * t) / len];
    // A doorway half way along each long side
    const runs = along
      ? [
          [0, len / 2 - DOOR],
          [len / 2 + DOOR, len],
        ]
      : [[0, len]];
    for (const [t0, t1] of runs) {
      const a = fr(...at(t0));
      const b = fr(...at(t1));
      sheet(a, b, lo, top, futsalNet);
      addBarrier(a, b, top);
      const n = Math.round((t1 - t0) / 5);
      for (let k = 0; k <= n; k++) {
        post(fr, ...at(t0 + ((t1 - t0) * k) / n), 0.06, lo - 0.3, top);
      }
    }
    const rail = (t0, t1, y) => {
      const [u0, v0] = at(t0);
      const [u1, v1] = at(t1);
      addBox(
        'cp|campus',
        fr,
        Math.min(u0, u1) - 0.04,
        Math.max(u0, u1) + 0.04,
        Math.min(v0, v1) - 0.04,
        Math.max(v0, v1) + 0.04,
        y - 0.04,
        y + 0.04,
        POST,
        -1,
      );
    };
    rail(0, len, top);
    if (along) {
      const a = len / 2 - DOOR;
      const b = len / 2 + DOOR;
      sheet(fr(...at(a)), fr(...at(b)), hi + DOOR_HEIGHT, top, futsalNet);
      rail(a, b, hi + DOOR_HEIGHT);
    }
  });
}

// White goals at both ends of the futsal ground
function goals([cx, cz, L, W, an]) {
  const fr = frame(cx, cz, an);
  const y = groundHeight(cx, cz);
  const bar = (u0, u1, v0, v1, y0, y1) =>
    addBox('cp|campus', fr, Math.min(u0, u1), Math.max(u0, u1), v0, v1, y + y0, y + y1, WHITE, -1);
  for (const q of [-1, 1]) {
    const u = q * (L / 2 - 1.1);
    const back = u + q * 0.9;
    for (const v of [-1.5, 1.5]) {
      bar(u - 0.05, u + 0.05, v - 0.05, v + 0.05, -0.2, 2.05);
      bar(back - 0.03, back + 0.03, v - 0.03, v + 0.03, -0.2, 2.05);
      bar(u, back, v - 0.03, v + 0.03, 1.97, 2.03);
      sheet(fr(u, v), fr(back, v), y, y + 2, goalNet);
    }
    bar(u - 0.05, u + 0.05, -1.55, 1.55, 1.95, 2.05);
    bar(back - 0.03, back + 0.03, -1.5, 1.5, 1.97, 2.03);
    sheet(fr(back, -1.5), fr(back, 1.5), y, y + 2, goalNet);
  }
}

function padelCage([cx, cz, L, W, an]) {
  const fr = frame(cx, cz, an);
  const [lo, hi] = ground(fr, L, W);
  const top = hi + 3;
  const l = L / 2;
  const w = W / 2;
  const wall = (u0, v0, u1, v1, mat) => {
    const a = fr(u0, v0);
    const b = fr(u1, v1);
    sheet(a, b, lo, top, mat);
    addBarrier(a, b, top);
    post(fr, u0, v0, 0.05, lo - 0.3, top);
    post(fr, u1, v1, 0.05, lo - 0.3, top);
  };
  for (const q of [-1, 1]) {
    // Glass across each end and round the corners, then mesh up to the opening beside the net
    wall(q * l, -w, q * l, w, glass);
    for (const e of [-1, 1]) {
      wall(e * l, q * w, e * (l - 4), q * w, glass);
      wall(e * (l - 4), q * w, e * 1.1, q * w, meshNet);
    }
    post(fr, 0, q * (w - 0.15), 0.04, lo - 0.3, hi + 0.95);
  }
  const a = fr(0, -w + 0.15);
  const b = fr(0, w - 0.15);
  sheet(a, b, lo, hi + 0.88, meshNet);
  addBox('cp|campus', fr, -0.02, 0.02, -w + 0.15, w - 0.15, hi + 0.86, hi + 0.92, WHITE, -1);
  addBarrier(a, b, hi + 0.9);
}

for (const { k, s, x } of campus.A) {
  if (!x) {
    continue;
  }
  if (k === 'court' && s === 'padel') {
    padelCage(x);
  } else if (k === 'pitch' && s === 'soccer' && x[2] < 60 && pointInPolygon(x[0], x[1], CAMPUS_OUTLINE)) {
    // The only small pitch on campus is the futsal ground
    futsalCage(x);
    goals(x);
  }
}
