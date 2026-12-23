// Building materials
import { Toon, grounded } from '../core/toon.js';
import { facade, plainTex, roofTex } from './facades.js';
import { reflectSky } from './sky.js';

const WALL_CLASSES = [
  'stone',
  'brick',
  'siding',
  'plaster',
  'numl',
  'glass',
  'concrete',
  'metal',
  'deck',
  'stand',
  'canopy',
];
export const wallMats = {};

for (const c of WALL_CLASSES) {
  wallMats[c] = facade(c);
}

wallMats.canopy = new Toon({ color: 0x9a9a96, vertexColors: true });

export const roofSlopeMat = new Toon({ map: roofTex('slope'), vertexColors: true });
export const roofFlatMat = new Toon({ map: roofTex('flat'), vertexColors: true });
export const seatMat = new Toon({ map: roofTex('seats'), vertexColors: true });
export const landmarkMats = {};

for (const k of ['hk', 'bk', 'lm', 'pv', 'wd', 'gw', 'py', 'mb', 'cl', 'tl', 'mr']) {
  landmarkMats[k] = plainTex(k);
}

landmarkMats.cp = new Toon({ vertexColors: true });
// Plain window glass, lit from inside at night
landmarkMats.gl = new Toon({ vertexColors: true, emissive: 0x8a6230, emissiveIntensity: 0 });
landmarkMats.gl.onBeforeCompile = sh => reflectSky(sh, '1.0');

for (const m of [
  ...Object.values(wallMats),
  roofSlopeMat,
  roofFlatMat,
  seatMat,
  ...Object.values(landmarkMats),
]) {
  grounded(m);
}

export const allWallMats = [...Object.values(wallMats), landmarkMats.gw, landmarkMats.gl];
