// Terrain mesh and ground material
import * as THREE from 'three';
import { MOBILE, tick } from '../core/dom.js';
import { Toon } from '../core/toon.js';
import { elevation, heights, terrainCols, terrainRows } from './heights.js';
import { MAX_TEXTURE, asColor, renderer, requestDraw, scene } from '../core/renderer.js';
import { asphaltDetail, detailTex, grassDetail, makeCanvas } from './textures.js';
import { INNER, INNER_SIZE, OUTER, OUTER_SIZE, PAVING, paintGround, paintPaving } from './painting.js';

export const [innerCanvas] = paintGround(INNER_SIZE, INNER, true);

await tick();

const [outerCanvas] = paintGround(OUTER_SIZE, OUTER, false);

await tick();

const innerTexture = asColor(new THREE.CanvasTexture(innerCanvas));
const pavingTexture = new THREE.CanvasTexture(paintPaving(MOBILE ? 1024 : 2048));
const outerTexture = asColor(new THREE.CanvasTexture(outerCanvas));

innerTexture.generateMipmaps = outerTexture.generateMipmaps = true;

// A sharper painting of the ground around the player. Painting it whole would stop the game for a moment, so a spare
// sheet is filled a tile at a time over many frames and swapped in once it is complete.
const NEAR_SIZE = Math.min(MAX_TEXTURE, MOBILE ? 1024 : 2048);
const TILES = 8;
const TILE = NEAR_SIZE / TILES;
const blank = makeCanvas(NEAR_SIZE)[0];
const newSheet = () => asColor(new THREE.CanvasTexture(blank));
const nearSheet = { value: newSheet() };
let spareSheet = newSheet();
const brush = makeCanvas(TILE, TILE, { willReadFrequently: true });
const brushTexture = new THREE.CanvasTexture(brush[0]);
const corner = new THREE.Vector2();
const nearBounds = { value: new THREE.Vector4(0, 0, 1, 0) };
let nearRect = null;
let painting = null;

const offCentre = (r, x, z) => Math.hypot(r.x + r.s / 2 - x, r.z + r.s / 2 - z) / r.s;

function paintTile() {
  const { rect, next } = painting;
  const i = next % TILES;
  const j = Math.floor(next / TILES);
  const s = rect.s / TILES;
  paintGround(TILE, { x: rect.x + i * s, z: rect.z + j * s, s }, true, brush);
  const last = ++painting.next === TILES * TILES;
  // The first copy allocates the sheet with its mipmaps and the last one fills them
  spareSheet.generateMipmaps = last || !spareSheet.userData.ready;
  if (!spareSheet.userData.ready) {
    renderer.initTexture(spareSheet);
    spareSheet.userData.ready = true;
    spareSheet.generateMipmaps = last;
  }
  renderer.copyTextureToTexture(corner.set(i * TILE, NEAR_SIZE - (j + 1) * TILE), brushTexture, spareSheet);
  if (last) {
    [nearSheet.value, spareSheet] = [spareSheet, nearSheet.value];
    nearRect = rect;
    nearBounds.value.set(rect.x, rect.z, rect.s, 1);
    painting = null;
    requestDraw();
  }
}

export function updateNear(x, z, size) {
  const fits = r => r && r.s === size && offCentre(r, x, z) < 0.2;
  if (painting ? painting.rect.s !== size || offCentre(painting.rect, x, z) > 0.4 : !fits(nearRect)) {
    painting = { rect: { x: x - size / 2, z: z - size / 2, s: size }, next: 0 };
  }
  // Quicker when the player is already off the sharp part, as after a jump across the map
  const budget = nearRect && offCentre(nearRect, x, z) < 0.45 ? 2.5 : 10;
  const t0 = performance.now();
  while (painting && performance.now() - t0 < budget) {
    paintTile();
  }
  if (painting) {
    requestDraw();
  }
}

export const lampCanvas = makeCanvas(2048);
export const lampTexture = new THREE.CanvasTexture(lampCanvas[0]);

lampCanvas[1].fillStyle = '#000';
lampCanvas[1].fillRect(0, 0, 2048, 2048);

export const groundUniforms = {
  uLampI: { value: 0 },
  uSnow: { value: 0 },
  uGrassTint: { value: new THREE.Color(1, 1, 1) },
  uForest: { value: new THREE.Color(0.1, 0.2, 0.06) },
};
const groundMat = new Toon({ color: 0xffffff });

groundMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, groundUniforms, {
    tNear: nearSheet,
    rNear: nearBounds,
    tLamp: { value: lampTexture },
    tPave: { value: pavingTexture },
    rPave: { value: new THREE.Vector3(PAVING.x, PAVING.z, PAVING.s) },
    tIn: { value: innerTexture },
    tOut: { value: outerTexture },
    tDet: { value: detailTex },
    tGrass: { value: grassDetail },
    tAsph: { value: asphaltDetail },
    rIn: { value: new THREE.Vector4(INNER.x, INNER.z, INNER.s, INNER.s) },
    rOut: { value: new THREE.Vector4(OUTER.x, OUTER.z, OUTER.s, OUTER.s) },
  });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vW; varying float vWy;')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvec4 gwp = modelMatrix * vec4(position,1.0); vW = gwp.xz; vWy = gwp.y;',
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nvarying vec2 vW; varying float vWy; uniform sampler2D tIn, tOut, tDet, tGrass, tAsph, tNear, tLamp, tPave; uniform vec4 rIn, rOut, rNear; uniform vec3 rPave; uniform float uLampI, uSnow; uniform vec3 uGrassTint, uForest;',
    )
    .replace(
      '#include <map_fragment>',
      `
    vec2 ui = (vW - rIn.xy) / rIn.zw, uo = (vW - rOut.xy) / rOut.zw, un = (vW - rNear.xy) / rNear.z;
    vec2 gx = dFdx(vW), gy = dFdy(vW);
    float e = smoothstep(0.0, 0.02, min(min(ui.x, ui.y), min(1.0 - ui.x, 1.0 - ui.y)));
    float eo = smoothstep(0.0, 0.02, min(min(uo.x, uo.y), min(1.0 - uo.x, 1.0 - uo.y)));
    float en = rNear.w * smoothstep(0.0, 0.05, min(min(un.x, un.y), min(1.0 - un.x, 1.0 - un.y)));
    #define PAINTED(t, u, s) textureGrad(t, vec2(u.x, 1.0 - u.y), vec2(gx.x, -gx.y) / s, vec2(gy.x, -gy.y) / s).rgb
    vec3 gc = vec3(0.212, 0.381, 0.076);
    if (e < 1.0 && eo > 0.0) gc = mix(gc, PAINTED(tOut, uo, rOut.z), eo);
    if (e > 0.0 && en < 1.0) gc = mix(gc, PAINTED(tIn, ui, rIn.z), e);
    if (en > 0.0) gc = mix(gc, PAINTED(tNear, un, rNear.z), en);
    if (eo < 1.0) { float f1 = texture2D(tDet, vW * 0.00022).r, f2 = texture2D(tDet, vW * 0.0011 + 0.3).r;
      float wood = clamp(smoothstep(0.46, 0.50, f1 * 0.6 + f2 * 0.4) + smoothstep(640.0, 680.0, vWy), 0.0, 1.0);
      vec3 cty = mix(gc * mix(vec3(0.9), vec3(1.18, 1.08, 0.95), f2), mix(uForest, uForest * vec3(1.14, 0.97, 0.84), smoothstep(0.47, 0.55, texture2D(tDet, vW * 0.0052).r)) * (0.86 + 0.26 * smoothstep(0.46, 0.54, texture2D(tDet, vW * 0.0017 + 0.2).r)), wood); gc = mix(cty, gc, eo); }
    float lum = dot(gc, vec3(0.2126, 0.7152, 0.0722));
    float mx = max(gc.r, max(gc.g, gc.b)), mn = min(gc.r, min(gc.g, gc.b)), sat = (mx - mn) / (mx + 1e-4);
    float grassW = smoothstep(0.02, 0.07, gc.g - max(gc.r, gc.b));
    float flatW = (1.0 - grassW) * (1.0 - smoothstep(0.18, 0.35, sat));
    float asphW = flatW * (1.0 - smoothstep(0.11, 0.17, lum));
    float concW = flatW * smoothstep(0.22, 0.34, lum);
    float close = 1.0 - smoothstep(10.0, 90.0, distance(vW, cameraPosition.xz));
    #define DETAIL(t, s) textureGrad(t, vW * s, gx * s, gy * s)
    if (grassW > 0.0) {
      float p1 = DETAIL(tDet, 0.0093).r, p2 = DETAIL(tDet, 0.021).r;
      gc *= mix(1.0, 0.91, grassW * smoothstep(0.47, 0.56, p1 * 0.65 + p2 * 0.35));
      gc = mix(gc, gc * vec3(1.12, 1.04, 0.88), grassW * smoothstep(0.50, 0.62, p2));
      gc *= mix(1.0, 0.5 + DETAIL(tGrass, 0.31).g * 0.62 + DETAIL(tGrass, 0.083).g * 0.38, grassW * (0.25 + 0.6 * close));
    }
    // Block paving: 20 cm squares of two blocks each, laid alternately across and along, with dark joints
    vec2 up = (vW - rPave.xy) / rPave.z;
    float pm = close * (1.0 - grassW) * texture2D(tPave, vec2(up.x, 1.0 - up.y)).r;
    if (pm > 0.01) {
      vec2 q = vW * 5.0, cq = floor(q), fq = fract(q);
      float fl = mod(cq.x + cq.y, 2.0), a = mix(fq.x, fq.y, fl);
      float w = max(fwidth(q.x), fwidth(q.y));
      float d = min(min(min(fq.x, 1.0 - fq.x), min(fq.y, 1.0 - fq.y)), abs(a - 0.5));
      float joint = 1.0 - smoothstep(0.025, 0.025 + 1.2 * w, d);
      float shade = fract(sin(dot(cq * 2.0 + step(0.5, a), vec2(12.9898, 78.233))) * 43758.5453);
      gc *= mix(1.0, (0.93 + 0.12 * shade) * (1.0 - 0.3 * joint), pm * (1.0 - smoothstep(0.12, 0.35, w)));
      asphW *= 1.0 - pm; concW *= 1.0 - pm;
    }
    if (flatW * close > 0.0) gc *= mix(1.0, 0.7 + 0.6 * DETAIL(tAsph, 0.42).r, (asphW + concW * 0.6) * close);
    gc = mix(gc, mix(vec3(dot(gc, vec3(0.2126, 0.7152, 0.0722))), gc, 0.8) * uGrassTint, grassW);
    if (uSnow > 0.0) { float dn = DETAIL(tDet, 0.021).r; float sn = uSnow * smoothstep(0.15, 0.45, grassW * 0.75 + 0.35 * dn + concW * 0.10 - asphW * 0.35); gc = mix(gc, vec3(0.80, 0.83, 0.88) * (0.92 + 0.12 * dn), sn); }
    diffuseColor.rgb *= gc;`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
    if (uLampI > 0.001) { vec2 ul = (vW - rIn.xy) / rIn.zw; if (ul.x > 0.0 && ul.y > 0.0 && ul.x < 1.0 && ul.y < 1.0) totalEmissiveRadiance += diffuseColor.rgb * texture2D(tLamp, vec2(ul.x, 1.0 - ul.y)).r * uLampI * vec3(1.0, 0.74, 0.44); }`,
    );
};

// Draws some of the triangles of `geometry` as a mesh of their own, which is skipped when out of view
function addPart(geometry, index, renderOrder) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geometry.attributes.position);
  g.setAttribute('normal', geometry.attributes.normal);
  g.setIndex(index);
  const v = new THREE.Vector3();
  const box = new THREE.Box3();
  for (const i of index) {
    box.expandByPoint(v.fromBufferAttribute(geometry.attributes.position, i));
  }
  g.boundingBox = box;
  g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(g, groundMat);
  m.renderOrder = renderOrder;
  scene.add(m);
  return m;
}

{
  const g = new THREE.BufferGeometry();
  const P = new Float32Array(terrainCols * terrainRows * 3);
  for (let j = 0; j < terrainRows; j++) {
    for (let i = 0; i < terrainCols; i++) {
      const k = (j * terrainCols + i) * 3;
      P[k] = elevation.x0 + i * elevation.step;
      P[k + 1] = heights[j * terrainCols + i];
      P[k + 2] = elevation.z0 + j * elevation.step;
    }
  }
  const index = (i, j) => j * terrainCols + i;
  // Squares of `step` cells from i0, j0 to i1, j1. Along the edges every height is kept, to meet a finer neighbour.
  const patch = (i0, j0, i1, j1, step) => {
    const I = [];
    for (let j = j0; j < j1; j += step) {
      for (let i = i0; i < i1; i += step) {
        const [a, b] = [Math.min(i + step, i1), Math.min(j + step, j1)];
        const ring = [];
        const side = (p, q, r, s, edge) => {
          const n = edge ? Math.max(Math.abs(r - p), Math.abs(s - q)) : 1;
          for (let k = 0; k < n; k++) {
            ring.push(index(p + ((r - p) * k) / n, q + ((s - q) * k) / n));
          }
        };
        side(i, j, i, b, i === i0);
        side(i, b, a, b, b === j1);
        side(a, b, a, j, a === i1);
        side(a, j, i, j, j === j0);
        // A fan from the corner away from any edge
        const from = ring.indexOf(index(i === i0 ? a : i, j === j0 ? b : j));
        for (let k = 1; k < ring.length - 1; k++) {
          I.push(ring[from], ring[(from + k) % ring.length], ring[(from + k + 1) % ring.length]);
        }
      }
    }
    return I;
  };
  const [endI, endJ] = [terrainCols - 1, terrainRows - 1];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(patch(0, 0, endI, endJ, 1));
  g.computeVertexNormals();
  // Finest on the campus
  const CELLS = 50;
  for (let j = 0; j < endJ; j += CELLS) {
    for (let i = 0; i < endI; i += CELLS) {
      const away = Math.hypot(
        elevation.x0 + (i + CELLS / 2) * elevation.step,
        elevation.z0 + (j + CELLS / 2) * elevation.step,
      );
      const step = away < 480 ? 1 : away < 1000 ? 2 : 5;
      const part = patch(i, j, Math.min(i + CELLS, endI), Math.min(j + CELLS, endJ), step);
      addPart(g, part, 1).receiveShadow = true;
    }
  }

  const cx0 = elevation.x0 + ((terrainCols - 1) * elevation.step) / 2;
  const cz0 = elevation.z0 + ((terrainRows - 1) * elevation.step) / 2;
  // The hills: rings of points out from the border, the first one tucked under the edge of the terrain
  const rimP = [];
  const along = 5;
  for (let i = 0; i < endI; i += along) {
    rimP.push([i, 0]);
  }
  for (let j = 0; j < endJ; j += along) {
    rimP.push([endI, j]);
  }
  for (let i = endI; i > 0; i -= along) {
    rimP.push([i, endJ]);
  }
  for (let j = endJ; j > 0; j -= along) {
    rimP.push([0, j]);
  }
  const outs = [-20];
  for (let k = 1; k <= 30; k++) {
    outs.push(8 * Math.pow(1.316, k));
  }
  const fP = [];
  const fI = [];
  const nr = rimP.length;
  const nrm = [-0.64, -0.77];
  const alg = [0.77, -0.64];
  const wob = (a, f, p) =>
    Math.sin(a * f + p) + 0.5 * Math.sin(a * f * 2.3 + p * 1.7) + 0.25 * Math.sin(a * f * 5.1 + p * 0.6);
  const ridge = (x, z) => {
    const d = x * nrm[0] + z * nrm[1];
    const a = x * alg[0] + z * alg[1];
    const g = (c, w, h, f, p) => {
      const dd = (d - c - 260 * wob(a, f * 0.6, p)) / w;
      return h * Math.exp(-dd * dd) * (0.82 + 0.13 * wob(a, f, p + 2));
    };
    // Islamabad lies flat towards the south; only the Margalla Hills stand up, along the north
    return (
      516 +
      4 * wob(x, 0.0021, 1) +
      4 * wob(z, 0.0027, 2) +
      g(5600, 900, 270, 0.0007, 0.4) +
      g(9800, 1300, 360, 0.0005, 2.1) +
      g(15000, 1700, 430, 0.0004, 4)
    );
  };
  for (let k = 0; k < outs.length; k++) {
    for (const [i, j] of rimP) {
      const x = elevation.x0 + i * elevation.step;
      const z = elevation.z0 + j * elevation.step;
      const h = heights[j * terrainCols + i];
      const dx = x - cx0;
      const dz = z - cz0;
      const l = Math.hypot(dx, dz);
      const X = x + (dx / l) * outs[k];
      const Z = z + (dz / l) * outs[k];
      const t = Math.min(1, Math.max(0, outs[k] / 1100));
      const e = t * t * (3 - 2 * t);
      fP.push(X, h * (1 - e) + ridge(X, Z) * e - (k ? 0 : 4), Z);
    }
  }
  for (let k = 0; k < outs.length - 1; k++) {
    for (let i = 0; i < nr; i++) {
      const a = k * nr + i;
      const b = k * nr + ((i + 1) % nr);
      const c = a + nr;
      const d = b + nr;
      fI.push(a, b, c, b, d, c);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
  fg.setIndex(fI);
  fg.computeVertexNormals();
  {
    const n = fg.attributes.normal;
    let up = 0;
    for (let i = 0; i < n.count; i += 97) {
      up += n.getY(i);
    }
    if (up < 0) {
      const ix = fg.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t;
      }
      fg.computeVertexNormals();
    }
  }
  // Twelve sectors of the hills
  const sector = Math.ceil(nr / 12);
  for (let s = 0; s < nr; s += sector) {
    addPart(
      fg,
      [...fg.index.array].filter((_, i) => {
        const quad = Math.floor(i / 6) % nr;
        return quad >= s && quad < s + sector;
      }),
      0,
    );
  }
}
