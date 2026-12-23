// Guided tour
import * as THREE from 'three';
import { $, esc } from '../core/dom.js';
import { ease } from '../core/math.js';
import { state } from '../core/state.js';
import { groundHeight } from '../world/heights.js';
import { camera, requestDraw } from '../core/renderer.js';
import { buildings } from '../world/buildings.js';
import { walk } from './player-state.js';
import { controls, flyTo, groundPoint, viewPoints } from './camera.js';
import { unlockMouse } from './flight.js';
import { setMode } from './modes.js';
import { select } from '../ui/card.js';
import { TOUR } from '../site.js';

export function stopTour() {
  if (!state.tour) {
    return;
  }
  state.tour = null;
  $('cap').classList.remove('show');
  requestDraw();
}

export function startTour() {
  unlockMouse();
  if (walk.on) {
    setMode(false);
  }
  select(-1);
  state.tour = { i: -1, t0: 0 };
  nextStop();
}

function nextStop() {
  state.tour.i++;
  if (state.tour.i >= TOUR.length) {
    stopTour();
    flyTo(...viewPoints('NUML Campus'), 3000);
    return;
  }
  const s = TOUR[state.tour.i];
  let [n, c, x, dy, z, r, h, a] = s;
  if (s[8]) {
    const b = buildings.find(b => b.n === s[8]);
    if (b) {
      [x, z] = b._c;
      dy = b.h * 0.4;
    }
  }
  $('cap').innerHTML = `<b>${esc(n)}</b><span>${esc(c)}</span><i>${state.tour.i + 1} of ${TOUR.length}</i>`;
  $('cap').classList.add('show');
  Object.assign(state.tour, {
    c: groundPoint(x, z, dy),
    r,
    h,
    a,
    fly: true,
    p0: camera.position.clone(),
    t0v: controls.target.clone(),
    t0: performance.now(),
    ms: state.tour.i ? 4200 : 2600,
  });
}

export function stepTour(now) {
  const T = state.tour;
  const e = now - T.t0;
  const ang = T.a + Math.max(0, e - T.ms * 0.5) * 0.000035;
  const goal = new THREE.Vector3(T.c.x + Math.sin(ang) * T.r, T.c.y + T.h, T.c.z + Math.cos(ang) * T.r);
  goal.y = Math.max(goal.y, groundHeight(goal.x, goal.z) + 4);
  const k = Math.min(1, e / T.ms);
  const q = ease(k);
  camera.position.lerpVectors(T.p0, goal, q);
  camera.position.y += Math.sin(q * Math.PI) * Math.min(120, T.p0.distanceTo(goal) * 0.14);
  controls.target.lerpVectors(T.t0v, T.c, q);
  if (e > T.ms + 7500) {
    nextStop();
  }
}
