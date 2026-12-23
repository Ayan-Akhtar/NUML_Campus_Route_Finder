// The food street behind Johar Block and the Anaaj Cafe: a row of stalls under one awning with yellow arrow signs over
// the queues, and the wooden kiosks that stand on their own in front of it
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { asColor } from '../../core/renderer.js';
import { Toon } from '../../core/toon.js';
import { toRgb } from '../geometry.js';
import { groundHeight } from '../heights.js';
import { makeCanvas } from '../textures.js';
import { Face, addGeometry } from './kit.js';
import { WHITE, landmarkMeshes } from './shared.js';

const IRON = toRgb('#2b2826');
const PANEL = toRgb('#70462f');
const WOOD = toRgb('#6b452f');
const SHADOW = toRgb('#3a2c24');
const AWNING = toRgb('#5f4436');
const STEEL = toRgb('#c9cdd0');
const ORANGE = toRgb('#c4732f');
const GOODS = ['#d9a441', '#b5482f', '#e3d7b8', '#6f8f4a'].map(c => toRgb(c));
const BAY = 3.6;
const DEPTH = 2.9;
// What the arrows say, by the bay they hang at, from the cafe towards the gymnasium
const SIGNS = [
  [1, 'PAYMENT COUNTER'],
  [5, 'PIZZA CORNER'],
  [6, 'FAST FOOD'],
  [7, 'CHINESE CUISINE'],
  [8, 'BAR B. Q DECK'],
];
const [SIGN_W, SIGN_H] = [1.7, 0.55];

// A face of its own standing on the ground, along f from u0 to u1 at v
function onGround(f, u0, u1, v) {
  return new Face(f.at(u0, v), f.at(u1, v), groundHeight(...f.at((u0 + u1) / 2, v)));
}

// A sloping sheet from the wall at height y0 out to `out` at y1
export function awning(f, u0, u1, out, y0, y1, color) {
  const side = new Face(f.at(u1, 0), f.at(u1, 1), f.floor, f.id);
  side.shape(
    'cp',
    [
      [0, y0],
      [out, y1],
      [out, y1 + 0.09],
      [0, y0 + 0.09],
    ],
    0,
    u1 - u0,
    color,
  );
}

// Arrows pointing at the stalls, lettered on both sides; all of them share one picture
function arrows(list) {
  const [w, h] = [340, 110];
  const [c, g] = makeCanvas(w * 2, h * list.length);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const parts = [];
  list.forEach(([, words], row) => {
    for (const side of [0, 1]) {
      g.save();
      g.translate(w * side + w / 2, h * row + h / 2);
      g.beginPath();
      for (const [x, y] of [
        [-162, -50],
        [118, -50],
        [165, 0],
        [118, 50],
        [-162, 50],
      ]) {
        g.lineTo(side ? -x : x, y);
      }
      g.closePath();
      g.fillStyle = '#f5b81c';
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = '#1b1a18';
      g.stroke();
      g.fillStyle = '#1b1a18';
      const lines = words.length > 10 ? words.split(/ (?=\S+$)/) : [words];
      g.font = `bold ${lines.length > 1 ? 36 : 42}px Arial`;
      lines.forEach((t, i) => g.fillText(t, side ? 18 : -18, (i - (lines.length - 1) / 2) * 38 + 2, 250));
      g.restore();
    }
  });
  list.forEach(([f], row) => {
    for (const side of [0, 1]) {
      // Seen from the gymnasium the stalls are on the right, from the cafe on the left
      const [a, b] = side ? [0.2, 0.2 + SIGN_W] : [0.2 + SIGN_W, 0.2];
      const s = new Face(f.at(0, DEPTH + a - 0.4), f.at(0, DEPTH + b - 0.4), f.floor);
      const q = new THREE.PlaneGeometry(SIGN_W, SIGN_H);
      const uv = q.attributes.uv;
      for (let i = 0; i < 4; i++) {
        uv.setXY(i, (uv.getX(i) + side) / 2, 1 - (row + 1 - uv.getY(i)) / list.length);
      }
      const [x, z] = s.at(SIGN_W / 2, 0.03);
      q.rotateY(Math.atan2(-s.U[1], s.U[0])).translate(x, s.floor + 3.45, z);
      parts.push(q);
    }
  });
  const map = asColor(new THREE.CanvasTexture(c));
  landmarkMeshes.push([mergeGeometries(parts), new Toon({ map, alphaTest: 0.5 })]);
}

// The row of stalls along a wall, whose left end is by the cafe
export function stalls(wall) {
  const bays = Math.floor((wall.len - 2) / BAY);
  const faces = [];
  for (let i = 0; i < bays; i++) {
    const u = 1.2 + i * BAY;
    const f = onGround(wall, u, u + BAY, DEPTH);
    // From here on v is measured from the wall
    const g = new Face(wall.at(u), wall.at(u + BAY), f.floor);
    faces.push(g);
    g.box('cp', 0, BAY, 0.02, 0.1, -0.2, 3, SHADOW);
    g.box('cp', 0, 0.08, 0, DEPTH, -0.4, 2.9, WOOD);
    g.box('cp', 0.1, BAY, DEPTH - 0.6, DEPTH, -0.4, 1.02, PANEL);
    g.box('cp', 0.05, BAY, DEPTH - 0.7, DEPTH + 0.1, 1.02, 1.08, STEEL);
    for (const x of [0.05, BAY / 2, BAY]) {
      g.box('cp', x - 0.05, x + 0.05, DEPTH, DEPTH + 0.03, -0.4, 1.02, IRON);
    }
    g.box('cp', 0, BAY, DEPTH - 0.05, DEPTH + 0.03, 2.35, 2.85, i % 2 ? PANEL : WOOD);
    g.box('cp', -0.06, 0.06, DEPTH - 0.06, DEPTH + 0.06, -0.4, 2.95, IRON);
    // Shelves at the back and dishes on the counter
    for (let k = 0; k < 4; k++) {
      g.box(
        'cp',
        0.3 + k * 0.8,
        0.95 + k * 0.8,
        0.1,
        0.4,
        1.3,
        1.65 + ((i + k) % 3) * 0.2,
        GOODS[(i + k) % 4],
      );
    }
    g.box('cp', 0.5 + (i % 3) * 0.5, 1.6 + (i % 3) * 0.5, DEPTH - 0.55, DEPTH - 0.1, 1.08, 1.32, STEEL);
    awning(g, 0, BAY, DEPTH + 1, 3.2, 2.85, AWNING);
    g.solid(0, BAY, 0, DEPTH, 3);
  }
  const end = faces[bays - 1];
  end.box('cp', BAY - 0.08, BAY, 0, DEPTH, -0.4, 2.9, WOOD);
  end.box('cp', BAY - 0.06, BAY + 0.06, DEPTH - 0.06, DEPTH + 0.06, -0.4, 2.95, IRON);
  end.text('NOODLES', BAY / 2, 0.75, 0.24, { v: DEPTH + 0.05, color: '#f3efe6' });
  for (const [i] of SIGNS) {
    faces[i].box('cp', -0.03, 0.03, DEPTH - 0.25, DEPTH - 0.15, 2.8, 3.6, IRON);
  }
  arrows(SIGNS.map(([i, words]) => [faces[i], words]));
}

// A counter under a hipped roof on four posts, open all round; u, v is its middle
export function teaKiosk(wall, u, v) {
  const [w, d] = [3.4, 2.4];
  const f = onGround(wall, u - w / 2, u + w / 2, v + d / 2);
  f.box('cp', 0, w, -d, 0, -0.4, 1, PANEL);
  f.box('cp', -0.1, w + 0.1, -d - 0.1, 0.1, 1, 1.07, STEEL);
  f.box('cp', 0.4, w - 0.4, -0.5, -0.1, 1.07, 1.4, WHITE);
  for (const x of [0.06, w - 0.06]) {
    for (const z of [-0.06, 0.06 - d]) {
      f.box('cp', x - 0.06, x + 0.06, z - 0.06, z + 0.06, 1, 2.5, IRON);
    }
  }
  f.box('cp', -0.15, w + 0.15, -d - 0.15, 0.15, 2.4, 2.62, WOOD);
  const [x, z] = f.at(w / 2, -d / 2);
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1.1, 4, 1).rotateY(Math.PI / 4).scale(w + 1, 1, d + 1);
  roof.rotateY(Math.atan2(-f.U[1], f.U[0])).translate(x, f.floor + 3.17, z);
  addGeometry('cp|campus', roof, AWNING);
  f.text('TEA', w * 0.22, 0.55, 0.42, { v: 0.05, color: '#f3efe6' });
  f.text('KARAHI', w * 0.7, 0.55, 0.42, { v: 0.05, color: '#f3efe6' });
  f.solid(0, w, -d, 0);
}

// The small orange hut of the Quetta Cafe, with its board in front
export function quettaKiosk(wall, u, v) {
  const [w, d] = [2.8, 2.2];
  const f = onGround(wall, u - w / 2, u + w / 2, v + d / 2);
  f.box('cp', 0, w, -d, 0, -0.4, 2.1, ORANGE);
  f.box('cp', 0.3, w - 0.3, 0, 0.03, 1.05, 1.95, SHADOW);
  f.box('cp', 0.2, w - 0.2, 0, 0.4, 0.97, 1.05, WOOD);
  f.shape(
    'cp',
    [
      [-0.3, 2],
      [w + 0.3, 2],
      [w / 2, 3],
    ],
    -d - 0.2,
    0.45,
    ORANGE,
  );
  for (const x of [0, 0.7, 1.4, 2.1, w]) {
    f.box('cp', x - 0.03, x + 0.03, 0, 0.03, -0.4, 0.95, WOOD);
  }
  f.box('cp', w + 0.35, w + 1.15, 0.5, 0.56, 0.1, 1.35, WHITE);
  f.text(['Quetta', 'Cafe'], w + 0.75, 0.95, 0.26, { v: 0.58, color: '#a5281f' });
  f.solid(0, w, -d, 0, 2.8);
}
