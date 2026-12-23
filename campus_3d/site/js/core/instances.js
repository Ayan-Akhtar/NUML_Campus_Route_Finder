// Instanced meshes that only hold what is worth drawing from where the camera stands
import * as THREE from 'three';
import { scene } from './renderer.js';

// A mesh refilled with a choice of instances from a larger set: clear(), add() each one, then done()
export class InstancePool {
  constructor(geometry, material, max, tinted = false) {
    const m = new THREE.InstancedMesh(geometry, material, Math.max(1, max));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (tinted) {
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 3), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    // The instances surround the camera
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    this.mesh = m;
  }
  clear() {
    this.mesh.count = 0;
  }
  // Instance i of the 4 x 4 matrices and colours given
  add(matrices, i, colors) {
    const m = this.mesh;
    const k = m.count++;
    const to = m.instanceMatrix.array;
    for (let j = 0, a = k * 16, b = i * 16; j < 16; j++) {
      to[a++] = matrices[b++];
    }
    if (colors) {
      const c = m.instanceColor.array;
      c[k * 3] = colors[i * 3];
      c[k * 3 + 1] = colors[i * 3 + 1];
      c[k * 3 + 2] = colors[i * 3 + 2];
    }
  }
  done() {
    const m = this.mesh;
    m.visible = m.count > 0;
    for (const a of [m.instanceMatrix, m.instanceColor]) {
      if (a) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, m.count * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
}

const nearby = [];
let at = null;

// Draws the instances of a filled InstancedMesh only within `radius` metres of the camera
export function showNear(mesh, radius) {
  const all = mesh.instanceMatrix.array;
  const colors = mesh.instanceColor?.array;
  const pool = new InstancePool(mesh.geometry, mesh.material, mesh.count, !!colors);
  pool.mesh.castShadow = mesh.castShadow;
  pool.mesh.receiveShadow = mesh.receiveShadow;
  nearby.push({ pool, all, colors, n: mesh.count, radius });
  at = null;
  return pool.mesh;
}

const details = [];

// Draws a mesh only within `reach` metres of the camera
export function hideBeyond(mesh, reach) {
  details.push([mesh, reach]);
  at = null;
}

export function updateNearby(cam) {
  if (at && at.distanceToSquared(cam) < 64) {
    return;
  }
  at = cam.clone();
  for (const [mesh, reach] of details) {
    const { center, radius } = mesh.geometry.boundingSphere;
    mesh.visible = center.distanceTo(cam) - radius < reach;
  }
  for (const { pool, all, colors, n, radius } of nearby) {
    pool.clear();
    for (let i = 0; i < n; i++) {
      const dx = all[i * 16 + 12] - cam.x;
      const dy = all[i * 16 + 13] - cam.y;
      const dz = all[i * 16 + 14] - cam.z;
      if (dx * dx + dy * dy + dz * dz < radius * radius) {
        pool.add(all, i, colors);
      }
    }
    pool.done();
  }
}
