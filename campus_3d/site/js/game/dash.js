// Bike race through checkpoints
import * as THREE from 'three';
import { $, store } from '../core/dom.js';
import { RACE } from '../site.js';
import { groundHeight } from '../world/heights.js';
import { asColor, scene } from '../core/renderer.js';
import { makeCanvas } from '../world/textures.js';
import { ride, walk } from './player-state.js';
import { addMesh, avatarMats } from './avatar.js';
import { playSound } from './sound.js';
import { setRide } from './player.js';
import { renderPassport, showStamp } from './passport.js';

export const dash = RACE.cps.length > 2 ? { cps: RACE.cps, on: false, i: 0, t: 0 } : null;
const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.85 });
const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 32), ringMat);

ring.visible = false;
scene.add(ring);

if (dash) {
  const c = dash.cps[0];
  const n = dash.cps[1];
  const a = Math.atan2(n.x - c.x, -(n.z - c.z));
  const g = new THREE.Group();
  g.position.set(c.x, groundHeight(c.x, c.z), c.z);
  g.rotation.y = -a;
  for (const s of [-1, 1]) {
    addMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 5.4, 10), avatarMats.metal, s * 4.6, 2.7, 0);
  }
  const [cc, cg] = makeCanvas(512, 64);
  cg.fillStyle = '#d4a017';
  cg.fillRect(0, 0, 512, 64);
  cg.fillStyle = '#0b2545';
  cg.font = '700 44px "Barlow Semi Condensed", sans-serif';
  cg.textAlign = 'center';
  cg.textBaseline = 'middle';
  cg.fillText(RACE.name.toUpperCase(), 256, 35);
  const tx = asColor(new THREE.CanvasTexture(cc));
  for (const s of [0, Math.PI]) {
    const q = addMesh(
      g,
      new THREE.PlaneGeometry(9.2, 1.15),
      new THREE.MeshBasicMaterial({ map: tx }),
      0,
      4.8,
      s ? -0.02 : 0.02,
    );
    q.rotation.y = s;
  }
  scene.add(g);
}

export function dashStart() {
  dash.on = true;
  dash.i = 1;
  dash.t = performance.now();
  if (!ride.on) {
    setRide(true);
  }
  $('race').classList.add('show');
  playSound('gate');
}

export function dashEnd(ok) {
  dash.on = false;
  ring.visible = false;
  $('race').classList.remove('show');
  if (ok) {
    const t = (performance.now() - dash.t) / 1000;
    const best = store.get('dash', 0);
    if (!best || t < best) {
      store.set('dash', Math.round(t * 10) / 10);
    }
    playSound('stamp');
    showStamp(
      '🏁',
      `${t.toFixed(1)} seconds`,
      !best || t < best ? 'New best time.' : `Best: ${best.toFixed(1)} s`,
    );
    renderPassport();
  }
}

export function stepDash(now) {
  if (!dash || !dash.on) {
    return;
  }
  const c = dash.cps[dash.i % dash.cps.length];
  ring.visible = true;
  ring.position.set(c.x, groundHeight(c.x, c.z) + 2, c.z);
  const nx = dash.cps[(dash.i + 1) % dash.cps.length];
  ring.rotation.y = -Math.atan2(nx.z - c.z, nx.x - c.x) + Math.PI / 2;
  $('race').firstElementChild.textContent = ((now - dash.t) / 1000).toFixed(1);
  $('race').lastElementChild.textContent = `Gate ${dash.i} of ${dash.cps.length}`;
  if (Math.hypot(walk.x - c.x, walk.z - c.z) < 7) {
    dash.i++;
    if (dash.i > dash.cps.length) {
      dashEnd(true);
    } else {
      playSound('gate');
    }
  }
  if (!walk.on) {
    dashEnd(false);
  }
}
