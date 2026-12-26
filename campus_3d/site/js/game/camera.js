// Camera views and moves
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MOBILE } from '../core/dom.js';
import { state } from '../core/state.js';
import { groundHeight } from '../world/heights.js';
import { camera, canvas } from '../core/renderer.js';
import { VIEWS } from '../site.js';

export const controls = new OrbitControls(camera, canvas);

controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = 1.52;
controls.minDistance = 8;
controls.maxDistance = 5200;
controls.screenSpacePanning = false;

controls.enabled = MOBILE;

if (!MOBILE) {
  controls.maxPolarAngle = Math.PI;
  controls.minDistance = 1;
}

export const groundPoint = (x, z, dy = 0) =>
  new THREE.Vector3(
    x,
    groundHeight(x, z) + dy,
    z
  );

export { VIEWS };

// Optional zoom parameter:
// 1 = original view
// 0.55 = closer view
export const viewPoints = (k, zoom = 1) => {
  const [p, t] = VIEWS[k];

  const position = groundPoint(p[0], p[2], p[1]);
  const target = groundPoint(t[0], t[2], t[1]);

  position.sub(target).multiplyScalar(zoom).add(target);

  return [position, target];
};

export function flyTo(p, t, ms = 1800) {
  state.cameraMove = {
    p0: camera.position.clone(),
    t0: controls.target.clone(),
    p1: p.clone(),
    t1: t.clone(),
    s: performance.now(),
    ms,
  };
}