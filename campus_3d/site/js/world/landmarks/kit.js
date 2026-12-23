// Parts shared by the hand-built blocks: the walls and flat roof of an outline, facades measured along one of its edges,
// painted lettering, the university emblem and potted plants
import * as THREE from 'three';
import { signedArea } from '../../core/math.js';
import { asColor } from '../../core/renderer.js';
import { Toon } from '../../core/toon.js';
import { addBarrier } from '../barriers.js';
import { addDeck } from '../decks.js';
import { addBox, addQuad, addTriangle, bucket, insetPolygon, toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { makeCanvas } from '../textures.js';
import { landmarkMeshes, WHITE } from './shared.js';

export const GLASS = toRgb('#33424e');
const DARK_FRAME = toRgb('#23282c');
const RAIL = toRgb('#c3c7cc');
const { PI, cos, sin, hypot, min, max, round } = Math;

// Adds a three.js geometry to a merged bucket in one colour
export function addGeometry(key, g, color, id = -1) {
  const q = g.index ? g.toNonIndexed() : g;
  const a = bucket(key);
  const uv = q.attributes.uv;
  for (let i = 0; i < q.attributes.position.count; i++) {
    a.p.push(...['getX', 'getY', 'getZ'].map(f => q.attributes.position[f](i)));
    a.n.push(...['getX', 'getY', 'getZ'].map(f => q.attributes.normal[f](i)));
    a.u.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    a.c.push(...color);
    a.b.push(id);
  }
}

// A wall seen from outside: u runs left to right from a to c, v outward and y up from the floor
export class Face {
  constructor(a, c, floor, id = -1) {
    this.len = hypot(c[0] - a[0], c[1] - a[1]);
    this.floor = floor;
    this.id = id;
    const U = [(c[0] - a[0]) / this.len, (c[1] - a[1]) / this.len];
    this.U = U;
    this.at = (u, v = 0) => [a[0] + u * U[0] - v * U[1], a[1] + u * U[1] + v * U[0]];
  }
  box(key, u0, u1, v0, v1, y0, y1, color = WHITE) {
    addBox(`${key}|campus`, this.at, u0, u1, v0, v1, this.floor + y0, this.floor + y1, color, this.id);
  }
  // A flat shape of [u, y] points, as thick as v0 to v1
  shape(key, pts, v0, v1, color = WHITE) {
    const k = `${key}|campus`;
    const at = ([u, y], v) => {
      const [x, z] = this.at(u, v);
      return [x, this.floor + y, z];
    };
    const n = [-this.U[1], 0, this.U[0]];
    for (const t of THREE.ShapeUtils.triangulateShape(
      pts.map(p => new THREE.Vector2(...p)),
      [],
    )) {
      addTriangle(k, ...t.map(i => at(pts[i], v1)), n, color, this.id);
    }
    const turn = signedArea(pts) > 0 ? 1 : -1;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const l = hypot(q[0] - p[0], q[1] - p[1]);
      if (l > 0.001) {
        const nu = ((q[1] - p[1]) / l) * turn;
        const ny = (-(q[0] - p[0]) / l) * turn;
        const m = [this.U[0] * nu, ny, this.U[1] * nu];
        addQuad(k, at(p, v0), at(q, v0), at(q, v1), at(p, v1), m, color, this.id);
      }
    });
  }
  // Glass divided into panes
  glass(u0, u1, y0, y1, cols, rows, v = 0.04, color = GLASS) {
    this.box('gl', u0, u1, 0, v, y0, y1, color);
    const bar = (a, b, c, d) => this.box('cp', a, b, v - 0.01, v + 0.04, c, d, DARK_FRAME);
    for (let i = 1; i < cols; i++) {
      const u = u0 + ((u1 - u0) * i) / cols;
      bar(u - 0.03, u + 0.03, y0, y1);
    }
    for (let i = 1; i < rows; i++) {
      const y = y0 + ((y1 - y0) * i) / rows;
      bar(u0, u1, y - 0.03, y + 0.03);
    }
  }
  // Rectangular surround of width w, standing d proud of the wall
  surround(u0, u1, y0, y1, w, d, color) {
    this.box('cp', u0 - w, u0, 0, d, y0 - w, y1 + w, color);
    this.box('cp', u1, u1 + w, 0, d, y0 - w, y1 + w, color);
    this.box('cp', u0, u1, 0, d, y1, y1 + w, color);
    this.box('cp', u0, u1, 0, d, y0 - w, y0, color);
  }
  // A picture on the wall, centred on u, y
  picture(canvas, u, y, w, h, v = 0.05) {
    const g = new THREE.PlaneGeometry(w, h).rotateY(Math.atan2(-this.U[1], this.U[0]));
    const [x, z] = this.at(u, v);
    g.translate(x, this.floor + y, z);
    const map = asColor(new THREE.CanvasTexture(canvas));
    const mat = new Toon({
      map,
      transparent: true,
      alphaTest: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    landmarkMeshes.push([g, mat]);
  }
  // Lines of lettering centred on u, y; `size` is the height of a line in metres
  text(lines, u, y, size, { font = 'bold {}px Arial', color = '#1c1c1e', v, w = 0 } = {}) {
    const list = [].concat(lines);
    const px = min(96, 1400 / list.length);
    const set = g => {
      g.font = font.replace('{}', round(px * 0.8));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
    };
    const probe = makeCanvas(4)[1];
    set(probe);
    const W = max(...list.map(t => probe.measureText(t).width)) + px * 0.3;
    const [c, g] = makeCanvas(Math.ceil(W), Math.ceil(px * list.length));
    set(g);
    g.fillStyle = color;
    list.forEach((t, i) => g.fillText(t, W / 2, px * (i + 0.52)));
    const h = size * list.length;
    this.picture(c, u, y, w || (h * W) / c.height, h, v);
  }
  // The same wall moved v outward
  out(v) {
    return new Face(this.at(0, v), this.at(this.len, v), this.floor, this.id);
  }
  // Lets the player stand on a floor at height y0, sloping to y1 at u1
  deck(u0, u1, v0, v1, y0, y1 = y0) {
    const at = (u, v, y) => {
      const [x, z] = this.at(u, v);
      return [x, this.floor + y, z];
    };
    addDeck(at(u0, v0, y0), at(u1, v0, y1), at(u0, v1, y0));
  }
  // Stops the player at the sides of a solid part standing in front of the wall, and the camera too up to the height `see`
  solid(u0, u1, v0, v1, see = -Infinity) {
    const p = [this.at(u0, v0), this.at(u1, v0), this.at(u1, v1), this.at(u0, v1)];
    p.forEach((a, i) => addBarrier(a, p[(i + 1) % 4], this.floor + 2.5, this.floor + see));
  }
}

// Points of an arched opening centred on c: up the left side, over the curve and down the right
export const arch = (c, w, y0, spring, rise, n = 12) => [
  [c - w / 2, y0],
  ...Array.from({ length: n + 1 }, (_, i) => {
    const t = (PI * i) / n;
    return [c - (w / 2) * cos(t), spring + rise * sin(t)];
  }),
  [c + w / 2, y0],
];

// The outer arch with the inner one cut out of it, `t` wide
export const band = (c, w, t, y0, spring, rise) => [
  ...arch(c, w + t * 2, y0, spring, rise + t),
  ...arch(c, w, y0, spring, rise).reverse(),
];

// A steel railing along f at v, between the heights y0 and y1 of the floor at its ends
export function rail(f, u0, u1, v, y0, y1 = y0) {
  for (const h of [0.4, 0.7, 1]) {
    f.shape(
      'cp',
      [
        [u0, y0 + h],
        [u1, y1 + h],
        [u1, y1 + h + 0.05],
        [u0, y0 + h + 0.05],
      ],
      v - 0.025,
      v + 0.025,
      RAIL,
    );
  }
  const n = Math.max(1, Math.round((u1 - u0) / 1.5));
  for (let i = 0; i <= n; i++) {
    const [u, y] = [u0 + ((u1 - u0) * i) / n, y0 + ((y1 - y0) * i) / n];
    f.box('cp', u - 0.03, u + 0.03, v - 0.03, v + 0.03, y - 0.1, y + 1.05, RAIL);
  }
}

// A round column of radius r and height h on a square base, under a square capital
export function column(f, u, v, r, h, color, capital) {
  const [x, z] = f.at(u, v);
  const g = new THREE.CylinderGeometry(r, r * 1.08, h + 1, 16).translate(x, f.floor + h / 2 - 0.5, z);
  addGeometry('cp|campus', g, color, f.id);
  f.box('cp', u - r * 1.3, u + r * 1.3, v - r * 1.3, v + r * 1.3, h - 0.25, h + 0.05, capital);
  f.box('cp', u - r * 1.4, u + r * 1.4, v - r * 1.4, v + r * 1.4, -0.8, 0.35, color);
  f.solid(u - r, u + r, v - r, v + r);
}

// The roof of a porch standing D out from a facade, w each side of c, with an arched fascia between the heights y0 and
// y1 on its three sides; the one in front springs `pier` in from the corners. Returns its front.
export function porch(f, c, w, D, [y0, y1], rise, { wall, trim, cap, pier = 1 }) {
  const edge = (u0, v0, u1, v1, p = 1) => {
    const side = new Face(f.at(u0, v0), f.at(u1, v1), f.floor, f.id);
    const n = side.len;
    const soffit = [
      [0, y0],
      [p - 0.1, y0],
      ...arch(n / 2, n - p * 2, y0, y0 + 0.05, rise).slice(1, -1),
      [n - p + 0.1, y0],
      [n, y0],
    ];
    side.shape('cp', [...soffit, [n, y1], [0, y1]], -0.35, 0, wall);
    side.shape('cp', [...soffit, ...soffit.map(([u, y]) => [u, y + 0.22]).reverse()], 0, 0.08, trim);
    side.box('cp', -0.12, n + 0.12, -0.4, 0.12, y1 - 0.1, y1 + 0.08, cap);
    return side;
  };
  edge(c - w, 0, c - w, D);
  edge(c + w, D, c + w, 0);
  f.box('cp', c - w, c + w, 0, D, y1 - 0.5, y1 - 0.1, wall);
  return edge(c - w, D, c + w, D, pier);
}

// Stands building b on the ground by its door, at `height` above it, and returns its floor height
export function stand(b, door, height) {
  const floor = groundHeight(...door);
  b.h = floor + height - b.b;
  b._top = floor + height;
  b._y0 = b.b - 1;
  return floor;
}

// The facade along the edge of the outline that is nearest to x, z
export function faceOf(b, id, floor, x, z) {
  let best;
  let d = Infinity;
  b._p.forEach((p, i) => {
    const q = b._p[(i + 1) % b._p.length];
    const e = hypot((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z);
    if (e < d) {
      d = e;
      best = [q, p];
    }
  });
  return new Face(...best, floor, id);
}

// Outer walls, flat roof and a parapet `rim` high in the colour `cap`. A `well` is an outline left open to the sky; the
// player still stands on the roof over it, so nobody drops into a court with no way out.
export function shell(b, id, key, color, { rim = 0.6, cap = color, well = [] } = {}) {
  const k = `${key}|campus`;
  const top = b.b + b.h;
  const p = b._p;
  const inner = insetPolygon(p, 0.3);
  const up = ([x, z], y) => [x, y, z];
  p.forEach((a, i) => {
    const j = (i + 1) % p.length;
    const c = p[j];
    const l = hypot(c[0] - a[0], c[1] - a[1]);
    const n = [(c[1] - a[1]) / l, 0, -(c[0] - a[0]) / l];
    addQuad(k, up(a, b.b - 1), up(c, b.b - 1), up(c, top + rim), up(a, top + rim), n, color, id);
    const back = [-n[0], 0, -n[2]];
    const [e, f] = [inner[i], inner[j]];
    addQuad(k, up(e, top), up(f, top), up(f, top + rim), up(e, top + rim), back, color, id);
    addQuad(
      'cp|campus',
      up(a, top + rim),
      up(c, top + rim),
      up(f, top + rim),
      up(e, top + rim),
      [0, 1, 0],
      cap,
      id,
    );
  });
  b._well = well;
  const turn = signedArea(well) > 0 ? -1 : 1;
  well.forEach((a, i) => {
    const c = well[(i + 1) % well.length];
    const l = hypot(c[0] - a[0], c[1] - a[1]) * turn;
    const n = [(c[1] - a[1]) / l, 0, -(c[0] - a[0]) / l];
    addQuad(k, up(a, b.b - 1), up(c, b.b - 1), up(c, top + rim), up(a, top + rim), n, color, id);
    addQuad(
      k,
      up(a, top),
      up(c, top),
      up(c, top + rim),
      up(a, top + rim),
      n.map(q => -q),
      color,
      id,
    );
  });
  const vectors = q => q.map(a => new THREE.Vector2(...a));
  const corners = [...p, ...well];
  for (const t of THREE.ShapeUtils.triangulateShape(vectors(p), well.length ? [vectors(well)] : [])) {
    addTriangle('rf|campus', ...t.map(i => up(corners[i], top)), [0, 1, 0], toRgb('#cfccc5'), id);
  }
}

// The round university emblem
export function emblem({
  ring = '#16489a',
  ink = '#ffffff',
  field = '#eef3fa',
  disc = '#2f7fd0',
  mark = '#f4d21f',
} = {}) {
  const N = 512;
  const [c, g] = makeCanvas(N);
  const circle = (r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(N / 2, N / 2, r, 0, PI * 2);
    g.fill();
  };
  circle(254, ink);
  circle(246, ring);
  circle(172, field);
  circle(162, disc);
  g.fillStyle = ink;
  g.font = 'bold 50px Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const words = 'NATIONAL UNIVERSITY OF MODERN LANGUAGES ★ ';
  for (let i = 0; i < words.length; i++) {
    g.save();
    g.translate(N / 2, N / 2);
    g.rotate((i / words.length) * PI * 2 - PI * 0.97);
    g.fillText(words[i], 0, -209);
    g.restore();
  }
  // Two figures across an open book, over the letters
  g.fillStyle = mark;
  for (const s of [-1, 1]) {
    const X = u => N / 2 + s * u;
    g.beginPath();
    [
      [0, 178],
      [62, 160],
      [88, 120],
      [104, 128],
      [84, 178],
      [84, 250],
      [64, 250],
      [58, 208],
      [0, 214],
    ].forEach(([u, y], i) => g[i ? 'lineTo' : 'moveTo'](X(u), y));
    g.fill();
  }
  g.fillStyle = ink;
  g.font = 'bold 118px Arial';
  g.fillText('NUML', N / 2, 320, 230);
  return c;
}

const TERRACOTTA = toRgb('#b8623c');
const TRUNK = toRgb('#7b664a');
const FROND = [toRgb('#5d8a3a'), toRgb('#4c7a34')];
const LEAF = [toRgb('#5f8f34'), toRgb('#86a93a')];

// Arching fronds from a point; each is a tapering strip with both sides drawn
function fronds(x, y, z, n, length, seed) {
  for (let i = 0; i < n; i++) {
    const a = seed + (i * PI * 2 * 5) / n + i * 0.21;
    const lift = 0.9 - (1.1 * i) / n;
    const l = length * (0.85 + 0.15 * cos(i * 2.3));
    const at = t => [
      x + cos(a) * l * t * cos(lift * 0.8),
      y + l * (sin(lift) * t - 0.55 * t * t),
      z + sin(a) * l * t * cos(lift * 0.8),
    ];
    const side = t => 0.13 * length * sin(PI * min(1, t * 0.85 + 0.12));
    for (let k = 0; k < 4; k++) {
      const [t0, t1] = [k / 4, (k + 1) / 4];
      const edge = (t, s) => {
        const p = at(t);
        return [
          p[0] - sin(a) * side(t) * s,
          p[1] - side(t) * 0.35 * Math.abs(s),
          p[2] + cos(a) * side(t) * s,
        ];
      };
      for (const s of [-1, 1]) {
        const q = [edge(t0, 0), edge(t1, 0), edge(t1, s), edge(t0, s)];
        for (const up of [1, -1]) {
          addQuad('cp|campus', ...q, [0, up, 0], FROND[i % 2], -1);
        }
      }
    }
  }
}

export function palm(x, z, h = 1.6, length = 1.9, r = 0.13) {
  const y = groundHeight(x, z);
  const g = new THREE.CylinderGeometry(r, r * 1.5, h + 0.4, 8).translate(x, y + h / 2 - 0.2, z);
  addGeometry('cp|campus', g, TRUNK);
  fronds(x, y + h, z, 15, length, x);
}

// A terracotta pot with a small palm in it, standing at height y (on the ground if not given)
export function pot(x, z, y = groundHeight(x, z), s = 1) {
  addGeometry(
    'cp|campus',
    new THREE.CylinderGeometry(0.26 * s, 0.17 * s, 0.45 * s, 12).translate(x, y + 0.225 * s, z),
    TERRACOTTA,
  );
  addGeometry(
    'cp|campus',
    new THREE.CylinderGeometry(0.29 * s, 0.29 * s, 0.07 * s, 12).translate(x, y + 0.45 * s, z),
    TERRACOTTA,
  );
  fronds(x, y + 0.5 * s, z, 10, 0.75 * s, x + z);
}

// A clipped shrub: discs of foliage [radius, height] stacked on a stem
export function topiary(x, z, tiers) {
  const y = groundHeight(x, z);
  const top = max(...tiers.map(t => t[1]));
  addGeometry(
    'cp|campus',
    new THREE.CylinderGeometry(0.07, 0.1, top + 0.3, 6).translate(x, y + top / 2 - 0.15, z),
    TRUNK,
  );
  tiers.forEach(([r, h], i) => {
    const g = new THREE.SphereGeometry(r, 16, 10).scale(1, 0.5, 1).translate(x, y + h, z);
    addGeometry('cp|campus', g, LEAF[i % 2]);
  });
}

// Windows one above another in a single frame, with a panel of wall under each: the tall strips on Rumi Block and the library
export function windowStrip(f, u0, u1, floors, storey, trim, fill) {
  const top = floors * storey - 0.3;
  f.box('cp', u0, u1, 0, 0.03, 0.5, top, fill);
  for (let k = 0; k < floors; k++) {
    const y = k * storey + 1.4;
    f.box('gl', u0, u1, 0, 0.05, y, y + 1.7, GLASS);
    // Louvres
    for (let q = 0.2; q < 1.7; q += 0.21) {
      f.box('cp', u0, u1, 0.05, 0.1, y + q, y + q + 0.05, DARK_FRAME);
    }
    f.box('cp', u0, u1, 0, 0.16, y - 0.14, y, trim);
  }
  f.surround(u0, u1, 0.5, top, 0.32, 0.3, trim);
}
