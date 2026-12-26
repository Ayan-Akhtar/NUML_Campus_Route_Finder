
import * as THREE from 'three';
import { camera, scene, requestDraw } from '../core/renderer.js';
import { groundHeight } from '../world/heights.js';

// ==========================================
// MANUAL WALKING PATH EDITOR
// ==========================================

console.log('MANUAL PATH EDITOR FILE LOADED');

const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointer = new THREE.Vector2();

let drawing = false;
let currentPoints = [];

const savedPaths = [];

const preview = new THREE.Group();
scene.add(preview);

const savedGroup = new THREE.Group();
scene.add(savedGroup);

const STORAGE_KEY = 'numl.customPedestrianPaths';

// ==========================================
// STATUS
// ==========================================

function status(message) {
  const element = document.getElementById('walkPathStatus');

  if (element) {
    element.textContent = message;
  } else {
    console.error('Manual editor: walkPathStatus not found!');
  }
}

// ==========================================
// DRAW PATHS
// ==========================================

function drawPath(points, group, color = 0x00e5ff) {
  if (!points.length) return;

  const material = new THREE.LineBasicMaterial({
    color,
    depthTest: false
  });

  if (points.length >= 2) {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map(([x, z]) =>
        new THREE.Vector3(x, groundHeight(x, z) + 1.2, z)
      )
    );

    const line = new THREE.Line(geometry, material);
    line.renderOrder = 10;
    group.add(line);
  }

  for (const [x, z] of points) {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffcc00,
        depthTest: false
      })
    );

    marker.position.set(x, groundHeight(x, z) + 1.5, z);
    marker.renderOrder = 11;
    group.add(marker);
  }
}

function redraw() {
  preview.clear();
  savedGroup.clear();

  drawPath(currentPoints, preview);

  for (const path of savedPaths) {
    drawPath(path.points, savedGroup, 0x22cc77);
  }

  requestDraw();
}

// ==========================================
// CANVAS CLICK HANDLING
// ==========================================

export function isPathDrawing() {
  return drawing;
}

export function handlePathCanvasClick(event) {
  if (!drawing) return false;

  pointer.x = (event.clientX / innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  const intersection = new THREE.Vector3();

  if (!raycaster.ray.intersectPlane(plane, intersection)) {
    status('Could not find a map position. Try another camera angle.');
    return true;
  }

  const x = intersection.x;
  const z = intersection.z;

  const previous = currentPoints[currentPoints.length - 1];

  if (previous && Math.hypot(x - previous[0], z - previous[1]) < 2) {
    status('That point is too close to the previous point.');
    return true;
  }

  currentPoints.push([x, z]);

  redraw();

  status(
    `${currentPoints.length} points added. Continue along the walkway.`
  );

  return true;
}

// ==========================================
// BUTTON HANDLING
// ==========================================

document.addEventListener('click', (event) => {
  const target = event.target;

  if (!target || typeof target.closest !== 'function') return;

  const button = target.closest(
    '#addWalkPath, #undoWalkPoint, #finishWalkPath, #saveWalkPaths'
  );

  if (!button) return;

  console.log('MANUAL EDITOR BUTTON CLICKED:', button.id);

  // ADD WALKING PATH
  if (button.id === 'addWalkPath') {
    drawing = true;
    currentPoints = [];

    redraw();

    status('Drawing mode active. Click along the pedestrian walkway.');
  }

  // UNDO POINT
  else if (button.id === 'undoWalkPoint') {
    if (!drawing || !currentPoints.length) {
      status('There are no points to undo.');
      return;
    }

    currentPoints.pop();

    redraw();

    status(`${currentPoints.length} points remaining.`);
  }

  // FINISH PATH
  else if (button.id === 'finishWalkPath') {
    if (!drawing) {
      status('Click Add Walking Path first.');
      return;
    }

    if (currentPoints.length < 2) {
      status('Add at least two points before finishing.');
      return;
    }

    savedPaths.push({
      id: Date.now(),
      points: [...currentPoints]
    });

    currentPoints = [];
    drawing = false;

    redraw();

    status('Path finished. Click Save Paths to export it.');
  }

  // SAVE PATHS
  else if (button.id === 'saveWalkPaths') {
    if (!savedPaths.length) {
      status('There are no completed paths to save.');
      return;
    }

    const data = {
      version: 1,
      paths: savedPaths
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

      const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: 'application/json' }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = 'custom_pedestrian_paths.json';

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      status(`${savedPaths.length} paths saved and exported.`);
    } catch (error) {
      console.error('Could not save paths:', error);
      status('Could not save paths. Check browser storage permissions.');
    }
  }
}, true);

// ==========================================
// RESTORE SAVED PATHS
// ==========================================

try {
  const stored = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || '{}'
  );

  if (Array.isArray(stored.paths)) {
    for (const path of stored.paths) {
      if (
        Array.isArray(path.points) &&
        path.points.length >= 2 &&
        path.points.every(point =>
          Array.isArray(point) &&
          Number.isFinite(point[0]) &&
          Number.isFinite(point[1])
        )
      ) {
        savedPaths.push(path);
      }
    }
  }
} catch (error) {
  console.warn('Could not restore custom paths:', error);
}

// ==========================================
// INITIALIZE
// ==========================================

redraw();

console.log('MANUAL PATH EDITOR INITIALIZED');
console.log('Editor buttons:', {
  add: !!document.getElementById('addWalkPath'),
  undo: !!document.getElementById('undoWalkPoint'),
  finish: !!document.getElementById('finishWalkPath'),
  save: !!document.getElementById('saveWalkPaths')
});

status('Path editor ready. Click Add Walking Path.');   
