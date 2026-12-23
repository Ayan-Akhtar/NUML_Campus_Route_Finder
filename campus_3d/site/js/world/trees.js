// Trees and seasons
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOBILE, status, tick } from '../core/dom.js';
import { pointInPolygon, rng, segmentDistance, toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { state } from '../core/state.js';
import { campus } from './data.js';
import { WATER, groundHeight } from './heights.js';
import { InstancePool } from '../core/instances.js';
import { asColor, camera, repeat, requestDraw } from '../core/renderer.js';
import { detailTex, makeCanvas } from './textures.js';
import { groundUniforms } from './ground.js';
import { roofFlatMat, roofSlopeMat } from './materials.js';
import { PAVED_LANE } from './painting.js';
import { cellKey, inBuilding, nearRoad } from './collision.js';

status(0.72);
await tick();

export const trees = [];

{
  const a = new Int16Array(Uint8Array.from(atob(campus.TL), c => c.charCodeAt(0)).buffer);
  const have = new Set();
  const cell = (x, z) => cellKey(Math.floor(x / 5), Math.floor(z / 5));
  const r = rng(77); // [x*10, z*10, height*10 (+1000 if evergreen, +2000 if a tall bare-trunked tree)]
  const wet = (x, z) =>
    WATER.some(w => pointInPolygon(x, z, w.p) && !w.holes.some(h => pointInPolygon(x, z, h)));
  const shore = (x, z) =>
    [
      [8, 0],
      [-8, 0],
      [0, 8],
      [0, -8],
      [14, 14],
      [-14, -14],
    ].some(([a, c]) => wet(x + a, z + c));
  const ok = (x, z) => !wet(x, z) && inBuilding(x, z, 0.6) < 0 && !nearRoad(x, z, 0.1);
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i] / 10;
    const z = a[i + 1] / 10;
    const kind = Math.floor(a[i + 2] / 1000);
    const h = (a[i + 2] - kind * 1000) / 10;
    have.add(cell(x, z));
    if (!ok(x, z) || (MOBILE && i % 2)) {
      continue;
    }
    trees.push([x, z, kind === 1 && shore(x, z) ? 0 : kind, 1, h]);
  }
  for (const t of campus.T) {
    let near = false;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (have.has(cell(t[0] + i * 5, t[1] + j * 5))) {
          near = true;
        }
      }
    }
    if (!near && ok(t[0], t[1])) {
      trees.push([t[0], t[1], t[2] ? 1 : 0, 1, 5 + r() * 3.5]);
    }
  }
}

const SEASON_COLORS = {
  spring: ['#75914a', '#68853f', '#839b54', '#5c7a3c'],
  summer: ['#5d813f', '#52763a', '#698b47', '#496c35'],
  fall: ['#d1502b', '#e57f2a', '#efa83a', '#c43e2e', '#a93036', '#f0bf4b', '#dc6a2a', '#8fa048'],
  // Most trees on the campus keep their leaves; a few planes turn
  winter: ['#66793f', '#5a7139', '#717f46', '#52693a', '#607540', '#93803f'],
};
const leafMap = (() => {
  const N = 256;
  const [c, g] = makeCanvas(N);
  const r = rng(22);
  g.clearRect(0, 0, N, N);
  g.lineCap = 'round';
  // Leaves in the shade first, then those that catch the light
  const LEAVES = 330;
  for (let k = 0; k < LEAVES; k++) {
    const a = r() * 6.283;
    const q = Math.sqrt(r()) * 92;
    const x = N / 2 + Math.cos(a) * q;
    const y = N / 2 + Math.sin(a) * q * 0.96;
    const v = Math.round(150 + (105 * k) / LEAVES - r() * 22);
    g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.93)})`;
    g.save();
    g.translate(x, y);
    g.rotate(a + (r() - 0.5) * 1.2);
    g.beginPath();
    g.ellipse(0, 0, 9 + r() * 5, 4.4 + r() * 2.2, 0, 0, 7);
    g.fill();
    g.restore();
  }
  const d = g.getImageData(0, 0, N, N);
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i + 3] < 8) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 245;
      d.data[i + 3] = 1;
    }
  }
  g.putImageData(d, 0, 0);
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 0, 18, 18);
  const t = asColor(new THREE.CanvasTexture(c));
  t.anisotropy = 1;
  return t;
})();
export const windUniform = { value: 0 };
const leafy = (map, cut) => {
  const m = new THREE.MeshLambertMaterial({
    map,
    alphaTest: cut,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.uWind = windUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17; transformed.x += sin(uWind * 1.1 + ph + position.y * 3.0) * 0.016 * position.y; transformed.z += cos(uWind * 0.9 + ph * 1.3 + position.x * 4.0) * 0.012 * position.y; }
      #endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      // Keeps far leaves from thinning out, and drops those seen edge on, which would smear
      { vec2 tx = dFdx(vMapUv) * 256.0, ty = dFdy(vMapUv) * 256.0; float big = max(dot(tx, tx), dot(ty, ty)); diffuseColor.a *= (1.0 + 0.14 * log2(max(big, 1.0))) * smoothstep(0.16, 0.42, abs(tx.x * ty.y - tx.y * ty.x) / big); }`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      );
  };
  return m;
};
const leafMat = leafy(leafMap, 0.42);
const farLeafMat = new THREE.MeshLambertMaterial({ vertexColors: true });
// Clumps of leaves, as light and dark patches on the plain shapes
farLeafMat.onBeforeCompile = sh => {
  sh.uniforms.tClumps = { value: detailTex };
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vClump;')
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvec4 stands = modelMatrix * instanceMatrix * vec4(transformed, 1.0); vClump = vec2(stands.x + stands.z * 0.8, stands.y * 1.1) * 0.075;',
    );
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vClump; uniform sampler2D tClumps;')
    .replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb *= 0.24 + 1.1 * smoothstep(0.25, 0.75, texture2D(tClumps, vClump * 0.6).g);',
    );
};
const coniferMat = leafy(
  (() => {
    const N = 256;
    const [c, g] = makeCanvas(N);
    const r = rng(14);
    for (let k = 0; k < 900; k++) {
      const x = r() * N;
      const y = r() * N;
      const v = (120 + r() * 120) | 0;
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 1.6;
      const a = 1.57 + (r() - 0.5) * 1.7;
      const l = 10 + r() * 16;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    const t = repeat(asColor(new THREE.CanvasTexture(c)));
    t.anisotropy = 1;
    return t;
  })(),
  0.3,
);
const trunkMat = new Toon({ color: 0x6f5744 });

function noiseDisp(g, amp, sd) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const f = 1 + amp * Math.sin(x * 9.1 + sd) * Math.cos(y * 7.3 + z * 8.7 + sd * 1.7);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  return g;
}

function shade(g, y0, y1) {
  const P = g.attributes.position;
  const C = [];
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    const rr = Math.hypot(P.getX(i), P.getZ(i));
    const v = Math.min(1.05, 0.5 + 0.42 * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) + 0.24 * rr);
    C.push(v, v, v * 0.95);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

// Each crown's radius, the height of its middle and half its depth, for a tree 1 m tall
const crownSize = {
  round: [0.44, 0.66, 0.35],
  tall: [0.36, 0.62, 0.42],
  wide: [0.5, 0.66, 0.3],
  small: [0.44, 0.66, 0.35],
  lofty: [0.36, 0.7, 0.3],
};

// `n` leaf cards of about `spread` times the usual size round a solid middle
function crownGeo(kind, seed, n = MOBILE ? 40 : 64, spread = 1, detail = 1) {
  const r = rng(seed);
  const P = [];
  const N = [];
  const U = [];
  const C = [];
  const [rad, cy, ry] = crownSize[kind];
  const size = (kind === 'tall' ? 0.3 : 0.36) * spread;
  // The solid middle comes first, so that the leaves behind it are not drawn
  const core = noiseDisp(new THREE.IcosahedronGeometry(1, detail), 0.12, seed);
  const kp = core.attributes.position;
  for (let i = 0; i < kp.count; i++) {
    const x = kp.getX(i);
    const y = kp.getY(i);
    const z = kp.getZ(i);
    const l = Math.hypot(x, y + 0.25, z) || 1;
    P.push(x * rad * 0.74, cy + y * ry * 0.8, z * rad * 0.74);
    N.push(x / l, (y + 0.25) / l, z / l);
    U.push(0.03, 0.97);
    const v = 0.5 + 0.12 * y;
    C.push(v, v, v);
  }
  for (let k = 0; k < n; k++) {
    const u = 1 - (2 * (k + 0.5)) / n;
    const th = k * 2.39996;
    const s = Math.sqrt(1 - u * u);
    const q = k % 3 ? 0.74 + r() * 0.2 : 0.25 + r() * 0.4;
    const lump = 1 + 0.16 * Math.sin(th * 1.7 + seed) * Math.cos(u * 4 + seed);
    const c = [Math.cos(th) * s * rad * q * lump, cy + u * ry * q * lump, Math.sin(th) * s * rad * q * lump];
    const a = r() * 6.283;
    const b = (r() - 0.5) * 1.6;
    const ax = [Math.cos(a), 0, Math.sin(a)];
    const up = [-Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)];
    const z = (size * (0.85 + r() * 0.45)) / 2;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [
      c[0] + ax[0] * i * z + up[0] * j * z,
      c[1] + (ax[1] * i + up[1] * j) * z * 0.9,
      c[2] + ax[2] * i * z + up[2] * j * z,
    ]);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = corners[i];
      P.push(...v);
      const nx = v[0] / rad;
      const ny = (v[1] - cy) / ry + 0.35;
      const nz = v[2] / rad;
      const l = Math.hypot(nx, ny, nz) || 1;
      N.push(nx / l, ny / l, nz / l);
      U.push(i === 1 || i === 2 ? 0.92 : 0.08, i >= 2 ? 0.92 : 0.08);
      // Darker towards the underside and the middle of the crown
      const height = Math.min(1, Math.max(0, 0.5 + (v[1] - cy) / (2 * ry)));
      const ao = (0.62 + 0.5 * height) * (0.72 + 0.32 * q);
      C.push(ao, ao, ao);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}

const coniferGeo = (() => {
  const P = [];
  const N = [];
  const U = [];
  const C = [];
  const r = rng(77);
  // Tiers of flat drooping branches with gaps between them, as on the Norfolk pines round the campus
  const TIERS = 11;
  for (let k = 0; k < TIERS; k++) {
    const t = k / (TIERS - 1);
    const y = 0.16 + 0.8 * t ** 0.92;
    const R = 0.46 * (1 - t) ** 0.8 + 0.05;
    const n = k < 8 ? 9 : 6;
    const rot = r() * 6;
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * 6.283;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const l = R * (0.85 + r() * 0.3);
      const at = (along, side, h) => [c * along * l - s * side * l, y + h * l, s * along * l + c * side * l];
      const A = [at(0, 0, 0.12), 0.5, 0, 0.45];
      const M = [at(0.6, 0, 0.02), 0.5, 0.6, 0.85];
      const T = [at(1, 0, 0.06), 0.5, 1, 1.05];
      const S = [-1, 1].map(q => [at(0.62, q * 0.3, -0.13), 0.5 + q * 0.4, 0.62, 0.9]);
      for (const [v, u, w, ao] of [A, S[0], M, A, M, S[1], M, S[0], T, M, T, S[1]]) {
        P.push(...v);
        N.push(c * 0.45, 0.85, s * 0.45);
        U.push(u + k * 0.3, w);
        const shadeOf = ao * (0.72 + 0.3 * t);
        C.push(shadeOf, shadeOf, shadeOf);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
})();
const trunkGeo = (() => {
  const t = new THREE.CylinderGeometry(0.018, 0.042, 1, 6, 1, true);
  t.translate(0, 0.5, 0);
  const parts = [t.toNonIndexed()];
  for (let k = 0; k < 7; k++) {
    const l = 0.34 + 0.1 * ((k * 7) % 3);
    const b = new THREE.CylinderGeometry(0.005, 0.017, l, 3, 1, true);
    b.translate(0, l / 2, 0);
    b.rotateZ(0.55 + 0.12 * (k % 3));
    b.rotateY(k * 2.4);
    b.translate(0, 0.42 + k * 0.06, 0);
    parts.push(b.toNonIndexed());
  }
  return mergeGeometries(parts);
})();
// The white limewash on the trunks beside the block-paved paths, and on those marked for it
const limeGeo = new THREE.CylinderGeometry(0.041, 0.0445, 1, 9).translate(0, 0.5, 0);
const limeMat = new Toon({ color: 0xeeeae0 });
const PAVED = campus.R.filter(rd => rd.k === 'paver' && rd.w < PAVED_LANE).map(rd => toPoints(rd.p));
const limed = (x, z) => PAVED.some(p => p.some((a, i) => i && segmentDistance(x, z, p[i - 1], a) < 5.5));
// A thin trunk under a crown of fewer, larger leaf cards, for trees too far off to show single leaves
const outlineGeo = kind => {
  const cy = crownSize[kind][1];
  const t = new THREE.CylinderGeometry(0.016, 0.03, cy, 3, 1, true).translate(0, cy / 2, 0).toNonIndexed();
  const n = t.attributes.position.count;
  t.setAttribute('uv', new THREE.Float32BufferAttribute(Array(n).fill([0.03, 0.97]).flat(), 2));
  t.setAttribute('color', new THREE.Float32BufferAttribute(Array(n * 3).fill(0.34), 3));
  return mergeGeometries([crownGeo(kind, 7, 22, 1.5, 0), t]);
};
// The plain shape of a crown, for trees in the distance
const solidGeo = kind => {
  const [rad, cy, ry] = crownSize[kind];
  const ball = new THREE.IcosahedronGeometry(1, 0);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const g = noiseDisp(mergeVertices(ball), 0.14, rad * 40 + cy * 9);
  const n = g.attributes.position.clone();
  for (let i = 0; i < n.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(n, i);
    v.y += 0.35;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('normal', n);
  g.scale(rad * 0.93, ry * 0.97, rad * 0.93).translate(0, cy, 0);
  const color = Array.from({ length: n.count }, (_, i) => 0.6 + 0.26 * n.getY(i)).flatMap(v => [v, v, v]);
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return g;
};
const farCone = shade(
  new THREE.ConeGeometry(0.4, 1, 6, 1, true).translate(0, 0.55, 0).toNonIndexed(),
  0.1,
  1,
);
const treeGeo = {
  round: crownGeo('round', 11),
  tall: crownGeo('tall', 23),
  wide: crownGeo('wide', 37),
  small: crownGeo('small', 41),
  lofty: crownGeo('lofty', 61),
  con: coniferGeo,
};
const girth = q => q.h * (q.kind === 'lofty' ? 0.42 : 0.72);
const planted = [];

{
  const r = rng(5);
  const byTile = new Map();
  for (const t of trees) {
    const k = Math.floor(t[0] / 200) + '_' + Math.floor(t[1] / 200);
    if (!byTile.has(k)) {
      byTile.set(k, []);
    }
    byTile.get(k).push(t);
  }
  for (const list of byTile.values()) {
    for (const [x, z, k, sc, t5] of list) {
      const kind =
        k === 1
          ? 'con'
          : k === 2 || k === 4
            ? 'lofty'
            : ['round', 'round', 'tall', 'wide', 'wide', 'small'][(r() * 6) | 0];
      const h = t5 ? t5 : (kind === 'con' ? 9 + r() * 9 : kind === 'small' ? 5 + r() * 3 : 9 + r() * 8) * sc;
      const w =
        kind === 'con'
          ? h * 0.46
          : kind === 'lofty'
            ? h * 0.5
            : kind === 'tall'
              ? h * 0.74
              : h * (h > 17 ? 0.7 : 0.86) * (0.9 + r() * 0.25);
      const c = {};
      const v = 0.85 + r() * 0.3;
      const turn = r();
      const q = r();
      const q2 = r();
      const mk = hex => new THREE.Color(hex).multiplyScalar(v);
      if (kind === 'con') {
        const g = mk(['#3f6b45', '#4a7848', '#376040'][(q * 3) | 0]);
        c.spring = c.summer = c.fall = c.winter = g;
      } else if (kind === 'lofty') {
        const g = mk(['#5d8a3c', '#52803a', '#6a9644'][(q * 3) | 0]);
        c.spring = c.summer = c.fall = g;
        c.winter = g.clone().lerp(mk('#7d7a3f'), 0.3);
      } else {
        const pick = s => SEASON_COLORS[s][(q * SEASON_COLORS[s].length) | 0];
        c.summer = mk(pick('summer'));
        c.spring = mk(pick('spring'));
        c.fall = turn < 0.78 ? mk(pick('fall')) : mk(pick('summer')).lerp(mk('#8f8a3c'), q2 * 0.6);
        c.winter = mk(pick('winter'));
      }
      const lime = k === 4 || limed(x, z);
      planted.push({ x, z, lime, y: groundHeight(x, z) - 0.15, kind, h, w, rot: r() * 6.28, c });
    }
  }
}

// Every tree's placing, ready to copy: its crown, its trunk and the limewash on it
const N_TREES = planted.length;
const placing = scale => {
  const d = new THREE.Object3D();
  const out = new Float32Array(N_TREES * 16);
  planted.forEach((q, i) => {
    d.position.set(q.x, q.y, q.z);
    d.rotation.set(0, q.rot, 0);
    d.scale.set(...scale(q));
    d.updateMatrix();
    d.matrix.toArray(out, i * 16);
  });
  return out;
};
const crowns = placing(q => [q.w, q.h, q.w]);
const trunks = placing(q => [girth(q), q.kind === 'con' ? q.h * 0.4 : q.h * 0.82, girth(q)]);
const limes = placing(q => [girth(q), 1.5, girth(q)]);
const tints = new Float32Array(N_TREES * 3);

// Full trees near the camera, their outlines further off and plain shapes in the distance. The last two are only kept
// where the camera looks.
const FULL = MOBILE ? 60 : 105;
const OUTLINE = MOBILE ? 160 : 330;
const count = kind => planted.filter(q => q.kind === kind).length;
const full = {};
const outline = {};
for (const kind of Object.keys(treeGeo)) {
  const cone = kind === 'con';
  full[kind] = new InstancePool(treeGeo[kind], cone ? coniferMat : leafMat, count(kind), true);
  full[kind].mesh.castShadow = true;
  outline[kind] = new InstancePool(
    cone ? farCone : outlineGeo(kind),
    cone ? farLeafMat : leafMat,
    count(kind),
    true,
  );
}
const distant = {
  con: new InstancePool(farCone, farLeafMat, count('con'), true),
  leafy: new InstancePool(solidGeo('round'), farLeafMat, N_TREES, true),
};
const trunkPool = new InstancePool(trunkGeo, trunkMat, N_TREES);
const limePool = new InstancePool(limeGeo, limeMat, planted.filter(q => q.lime).length);
for (const { mesh } of [trunkPool, limePool]) {
  mesh.castShadow = mesh.receiveShadow = true;
}
const farPools = [...Object.values(outline), ...Object.values(distant)];
const pools = [...Object.values(full), trunkPool, limePool, ...farPools];

export let season = 'spring';

export function setSeason(sn, snow = 0) {
  season = sn;
  planted.forEach((q, i) => q.c[sn].toArray(tints, i * 3));
  state.treeAt = null;
  groundUniforms.uGrassTint.value.setRGB(
    ...{
      spring: [0.97, 1.0, 0.82],
      summer: [0.95, 0.98, 0.85],
      fall: [1.04, 0.99, 0.92],
      winter: [1.2, 1.0, 1.0],
    }[sn],
  );
  tuftTint.setRGB(
    ...{
      spring: [0.21, 0.36, 0.13],
      summer: [0.19, 0.33, 0.13],
      fall: [0.22, 0.39, 0.11],
      winter: [0.3, 0.36, 0.16],
    }[sn],
  );
  state.tuftAt = null;
  groundUniforms.uForest.value.set(
    { spring: 0x5f7d40, summer: 0x4d7038, fall: 0x7f7f45, winter: 0x66713f }[sn],
  );
  groundUniforms.uSnow.value = snow;
  for (const m of [roofFlatMat, roofSlopeMat]) {
    m.color.setScalar(1).lerp(new THREE.Color(2.1, 2.15, 2.2), snow * 0.75);
  }
  state.shadowDirty = true;
  requestDraw();
}

export const tuftTint = new THREE.Color(0.46, 0.52, 0.22);

const ahead = new THREE.Vector3();

// `low` when the player is near the ground, where only the full trees are close enough to cast shadows in view
export function updateTrees(low) {
  const at = camera.position;
  camera.getWorldDirection(ahead);
  const was = state.treeAt;
  const moved = !was || was.low !== low || at.distanceToSquared(was.at) > 36;
  if (!moved && ahead.dot(was.ahead) > 0.975) {
    return;
  }
  state.treeAt = { at: at.clone(), ahead: ahead.clone(), low };
  const reach = state.highQuality ? 1.7 : 1;
  const r0 = (FULL * reach) ** 2;
  const r1 = (OUTLINE * reach) ** 2;
  // Half the angle across the view, with room for a crown at the edge and for turning before the next update
  const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(1, camera.aspect));
  const edge = Math.cos(Math.min(Math.PI, half + 0.32));
  for (const p of pools) {
    p.clear();
  }
  const closest = [];
  for (let i = 0; i < N_TREES; i++) {
    const q = planted[i];
    const dx = q.x - at.x;
    const dy = q.y + q.h / 2 - at.y;
    const dz = q.z - at.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < r0) {
      closest.push([d2, i]);
    } else if (low && d2 > 250000 && (i % 2 || d2 > 1.4e6)) {
      // Thinned out where they merge into a line of green along the skyline
    } else if (dx * ahead.x + dy * ahead.y + dz * ahead.z > edge * Math.sqrt(d2)) {
      const p = d2 < r1 ? outline[q.kind] : q.kind === 'con' ? distant.con : distant.leafy;
      p.add(crowns, i, tints);
    }
  }
  // Nearest first, so that the leaves behind them are hidden before they are coloured in
  closest.sort((a, b) => a[0] - b[0]);
  for (const [, i] of closest) {
    const q = planted[i];
    full[q.kind].add(crowns, i, tints);
    trunkPool.add(trunks, i);
    if (q.lime) {
      limePool.add(limes, i);
    }
  }
  for (const p of pools) {
    p.done();
  }
  for (const { mesh } of farPools) {
    mesh.castShadow = !low;
  }
  if (moved && !low) {
    state.shadowDirty = true;
  }
  requestDraw();
}
