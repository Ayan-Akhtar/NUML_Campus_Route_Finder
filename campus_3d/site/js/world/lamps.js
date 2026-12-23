// Street lamps
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPolygon, rng, toPoints } from '../core/math.js';
import { Toon } from '../core/toon.js';
import { campus } from './data.js';
import { groundHeight } from './heights.js';
import { showNear } from '../core/instances.js';
import { INNER } from './painting.js';
import { lampCanvas, lampTexture } from './ground.js';
import { inBuilding, nearRoad } from './collision.js';

export const lampHead = new Toon({ color: 0xcfcabd, emissive: 0xffd39a, emissiveIntensity: 0 });

{
  const L = [];
  const r = rng(12);
  // No lamp stands on a paved forecourt
  const forecourts = campus.A.filter(a => a.k === 'blocks').map(a => toPoints(a.p));
  const onForecourt = (x, z) => forecourts.some(p => pointInPolygon(x, z, p));
  for (const rd of campus.R) {
    const veh = ['primary', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(rd.k);
    const ped =
      ['footway', 'paver'].includes(rd.k) &&
      rd.w >= 2.3 &&
      rd.p[0] > INNER.x &&
      rd.p[0] < INNER.x + INNER.s &&
      rd.p[1] > INNER.z &&
      rd.p[1] < INNER.z + INNER.s;
    if (!veh && !ped) {
      continue;
    }
    const p = rd.p;
    const sp = veh ? 34 : 30;
    const off = rd.w / 2 + (veh ? 1.2 : 0.4);
    let carry = r() * sp;
    for (let i = 0; i < p.length - 2; i += 2) {
      const x1 = p[i];
      const z1 = p[i + 1];
      const x2 = p[i + 2];
      const z2 = p[i + 3];
      const Ls = Math.hypot(x2 - x1, z2 - z1);
      for (let t = carry; t < Ls; t += sp) {
        const x = x1 + ((x2 - x1) * t) / Ls - ((z2 - z1) / Ls) * off;
        const z = z1 + ((z2 - z1) * t) / Ls + ((x2 - x1) / Ls) * off;
        if (
          inBuilding(x, z, 1) < 0 &&
          !nearRoad(x, z, 0.2) &&
          !onForecourt(x, z) &&
          !(Math.hypot(x - 108, z + 133) < 14)
        ) {
          // The arm reaches back over the road
          L.push([x, z, veh, Math.atan2(-(x2 - x1), z2 - z1)]);
        }
      }
      carry = carry >= Ls ? carry - Ls : sp - ((Ls - carry) % sp);
      if (L.length > 4200) {
        break;
      }
    }
  }
  {
    const g = lampCanvas[1];
    const k = 2048 / INNER.s;
    g.globalCompositeOperation = 'lighter';
    for (const [x, z, veh] of L) {
      const u = (x - INNER.x) * k;
      const v = (z - INNER.z) * k;
      const rad = (veh ? 15 : 10) * k;
      if (u < -9 || v < -9 || u > 2057 || v > 2057) {
        continue;
      }
      const gr = g.createRadialGradient(u, v, 0, u, v, rad);
      gr.addColorStop(0, 'rgba(255,255,255,.85)');
      gr.addColorStop(0.35, 'rgba(255,255,255,.32)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(u - rad, v - rad, rad * 2, rad * 2);
    }
    lampTexture.needsUpdate = true;
  }
  const pole = new THREE.CylinderGeometry(0.05, 0.09, 1, 7);
  pole.translate(0, 0.5, 0);
  const head = mergeGeometries([
    new THREE.BoxGeometry(0.75, 0.07, 0.3).translate(1.35, 0.1, 0),
    new THREE.BoxGeometry(1, 0.05, 0.06).rotateZ(0.08).translate(0.5, 0.06, 0),
  ]);
  const pm = new THREE.InstancedMesh(pole, new Toon({ color: 0x8d9396 }), L.length);
  const hm = new THREE.InstancedMesh(head, lampHead, L.length);
  const d = new THREE.Object3D();
  L.forEach(([x, z, veh, turn], k) => {
    const y = groundHeight(x, z);
    const h = veh ? 8 : 6;
    d.position.set(x, y, z);
    d.scale.set(1, h, 1);
    d.rotation.set(0, 0, 0);
    d.updateMatrix();
    pm.setMatrixAt(k, d.matrix);
    d.position.set(x, y + h, z);
    d.rotation.set(0, -turn, 0);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    hm.setMatrixAt(k, d.matrix);
  });
  pm.castShadow = true;
  showNear(pm, 320);
  showNear(hm, 500);
}
