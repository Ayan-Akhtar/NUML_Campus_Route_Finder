
// Building card and labels
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { toLatLon } from '../world/data.js';
import { groundHeight } from '../world/heights.js';
import { camera, canvas, requestDraw, scene } from '../core/renderer.js';
import { MATERIAL_NAMES, TYPE_NAMES, buildings } from '../world/buildings.js';
import { LANDMARKS } from '../site.js';
import { buildingMeshes } from '../world/campus.js';
import { inBuilding } from '../world/collision.js';
import { walk } from '../game/player-state.js';
import { setMode } from '../game/modes.js';

export const INFO = {
  'Sir Syed Library': 'The main library of the National University of Modern Languages.',
};

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

export let selectedId = -1;

// Route Finder Selection
export let startBuildingId = -1;
export let destinationBuildingId = -1;
export let routeSelectionStep = 0;

export function resetRouteSelection() {
  startBuildingId = -1;
  destinationBuildingId = -1;
  routeSelectionStep = 0;
}

let selectedOutline = null;

export function pick(e) {
  const r = canvas.getBoundingClientRect();

  pointer.set(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    (-(e.clientY - r.top) / r.height) * 2 + 1
  );

  raycaster.setFromCamera(pointer, camera);

  const h = raycaster.intersectObjects(
    buildingMeshes.filter(m => m.visible),
    false,
  )[0];

  if (!h) {
    resetRouteSelection();
    return select(-1);
  }

  const id = h.object.geometry.attributes.bid.getX(h.face.a);

  if (id < 0) {
    return select(-1);
  }

  // First click: starting location
  if (routeSelectionStep === 0) {
    startBuildingId = id;
    destinationBuildingId = -1;
    routeSelectionStep = 1;

    console.log("START:", buildings[id].n);

    // Tell the route panel that a fresh route search has started.
    window.dispatchEvent(
      new CustomEvent("numl-route-started", {
        detail: { start: buildings[id].n }
      })
    );
  }

  // Second click: destination
  else if (routeSelectionStep === 1) {
    if (id === startBuildingId) return;

    destinationBuildingId = id;
    routeSelectionStep = 2;

    console.log("DESTINATION:", buildings[id].n);

    // Send selected locations to the application
    const startName = buildings[startBuildingId].n;
    const destinationName = buildings[destinationBuildingId].n;

    window.dispatchEvent(
      new CustomEvent("numl-route-selection", {
        detail: { start: startName, destination: destinationName }
      })
    );

    // The next building click begins another A-to-B search.
    // Keep the current result panel visible until that next click.
    resetRouteSelection();
  }

  // Select and highlight building without moving camera
  select(id, false);
}

export function select(id, move) {
  selectedId = id;

  if (selectedOutline) {
    scene.remove(selectedOutline);
    selectedOutline.geometry.dispose();
    selectedOutline = null;
  }

  if (selectedTag) {
    selectedTag.el.remove();
    tags.splice(tags.indexOf(selectedTag), 1);
    selectedTag = null;
  }

  requestDraw();

  if (id < 0) {
    $('card').classList.remove('show');
    return;
  }

  const b = buildings[id];
  const p = b._p;
  const lp = [];

  for (const [x, z] of p) {
    lp.push(x, (b._top || b.b + b.h) + 0.3, z);
  }

  lp.push(p[0][0], (b._top || b.b + b.h) + 0.3, p[0][1]);

  const g = new THREE.BufferGeometry();

  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(lp, 3)
  );

  selectedOutline = new THREE.Line(
    g,
    new THREE.LineBasicMaterial({
      color: 0xd4a017,
      depthTest: false,
      transparent: true
    }),
  );

  selectedOutline.renderOrder = 10;
  scene.add(selectedOutline);

  $('cN').textContent = b.n || TYPE_NAMES[b.t] || 'Building';
  $('cM').textContent = b.n ? TYPE_NAMES[b.t] || 'Building' : '';
  $('cI').textContent = INFO[b.n] || '';
  $('cI').style.display = INFO[b.n] ? '' : 'none';
  $('cH').textContent = `${Math.round(b._h0)} m`;

  for (const [id, v] of [
    ['cF', b.l],
    ['cE', b.mt && MATERIAL_NAMES[b.c]],
  ]) {
    $(id).textContent = v || '';
    $(id).style.display =
      $(id).previousElementSibling.style.display = v ? '' : 'none';
  }

  const [lat, lon] = toLatLon(...b._c);

  $('cMap').href =
    `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`;

  $('card').classList.add('show');
  $('cWalk').onclick = () => walkTo(id);

  if (b.n) {
    const tp = b._tag || b._c;

    selectedTag = addTag(
      b.n,
      tp[0],
      (b._top || b.b + b.h) + 4,
      tp[1],
      id
    );

    selectedTag.el.classList.add('sel');
  }

  // Automatic camera movement intentionally removed.
}

export function walkTo(id) {
  const b = buildings[id];
  let best = null;

  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;

    for (let d = 4; d < 160; d += 3) {
      const x = b._c[0] + Math.cos(ang) * d;
      const z = b._c[1] + Math.sin(ang) * d;

      if (inBuilding(x, z, 0.6) < 0) {
        if (!best || d < best[2]) {
          best = [x, z, d, ang];
        }
        break;
      }
    }
  }

  if (!best) {
    return;
  }

  walk.x = best[0] + Math.cos(best[3]) * 8;
  walk.z = best[1] + Math.sin(best[3]) * 8;

  if (inBuilding(walk.x, walk.z, 0.6) >= 0) {
    walk.x = best[0];
    walk.z = best[1];
  }

  walk.yaw = Math.atan2(
    b._c[0] - walk.x,
    -(b._c[1] - walk.z)
  );

  walk.pitch = 0.12;
  walk.placed = true;

  setMode(true);
}

$('x').onclick = () => select(-1);

const tagLayer = $('tags');
export const tags = [];
export let selectedTag = null;

function addTag(text, x, y, z, id) {
  const el = document.createElement('div');

  el.className = 'tg';
  el.textContent = text;

  tagLayer.appendChild(el);

  const t = {
    el,
    p: new THREE.Vector3(x, y, z),
    id
  };

  el.addEventListener('click', () => select(id, !walk.on));

  tags.push(t);

  return t;
}

buildings.forEach((b, id) => {
  if (b.n && b._g === 'campus') {
    const tp = b._tag || b._c;

    addTag(
      b.n,
      tp[0],
      (b._top || b.b + b.h) + 4,
      tp[1],
      id
    );
  }
});

for (const [n, spot] of LANDMARKS) {
  if (typeof spot === 'object') {
    addTag(
      n,
      spot.x,
      groundHeight(spot.x, spot.z) + 6,
      spot.z,
      -1
    ).el.style.pointerEvents = 'none';
  }
}
