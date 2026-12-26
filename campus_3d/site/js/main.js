// Start-up and frame loop
import * as THREE from 'three';
import './world/index.js';
import { $, MOBILE, status } from './core/dom.js';
import { ease } from './core/math.js';
import { state } from './core/state.js';
import { groundHeight } from './world/heights.js';
import { camera, renderer, requestDraw, scene } from './core/renderer.js';
import { skyUniforms, sun } from './world/sky.js';
import { updateNear } from './world/ground.js';
import { updateTown } from './world/campus.js';
import { updateNearby } from './core/instances.js';
import { updateTrees, windUniform } from './world/trees.js';
import { stepLife } from './world/traffic.js';
import { updateTufts } from './world/grass.js';
import { stepDucks } from './world/ducks.js';
import { composer, pacePixels } from './core/post.js';
import { sunDir, weather, weatherUniforms } from './world/environment.js';
import { walk, walkActive } from './game/player-state.js';
import { controls, viewPoints } from './game/camera.js';
import {
  flight,
  flightAltitude,
  flightDir,
  flightFocus,
  flightKeysDown,
  flying,
  stepFlight,
  syncFlight,
} from './game/flight.js';
import { setMode, showModes } from './game/modes.js';
import { bike, blob, hero } from './game/avatar.js';
import { stepWalk } from './game/player.js';
import { landmarks, renderPassport } from './game/passport.js';
import { stepDash } from './game/dash.js';
import { resetRouteSelection, selectedTag, tags } from './ui/card.js';
import {
  routeMesh,
  routeUniforms,
  showPythonRoute,
  clearPythonRoute,
} from './ui/directions.js';
import { stepTour, stopTour } from './game/tour.js';
import './ui/share.js';
import { drawMini } from './ui/minimap.js';
import { updateHud } from './ui/hud.js';
import './ui/map.js';
import { stepTitle } from './ui/title.js';
import './ui/input.js';
import { hashParams } from './ui/settings.js';

// ------------------------------------------
// PYTHON ROUTE ENGINE CONNECTION
// ------------------------------------------

let pythonBridge = null;
let pythonRoutes = [];
let selectedPythonRoute = -1;

// ------------------------------------------
// LOCATION DROPDOWNS
// ------------------------------------------

function populateRouteLocations() {
  const fromSelect = $('rFrom');
  const toSelect = $('rTo');
  const datalist = $('names');

  if (!fromSelect || !toSelect) return;

  const locations = [
    ...new Set(
      tags
        .map(tag => tag.el?.textContent?.trim())
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));

  for (const select of [fromSelect, toSelect]) {
    const previousValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent =
      select === fromSelect
        ? 'Select starting location'
        : 'Select destination';

    select.appendChild(placeholder);

    for (const location of locations) {
      const option = document.createElement('option');
      option.value = location;
      option.textContent = location;
      select.appendChild(option);
    }

    if (locations.includes(previousValue)) {
      select.value = previousValue;
    }
  }

  if (datalist) {
    datalist.replaceChildren();

    for (const location of locations) {
      const option = document.createElement('option');
      option.value = location;
      datalist.appendChild(option);
    }
  }

  const findButton = $('rFind');
  if (findButton) {
    findButton.disabled = locations.length === 0;
  }

  console.log('Route locations loaded:', locations);
}

// ------------------------------------------
// ROUTE MESSAGES
// ------------------------------------------

function showPythonRouteMessage(message, isError = false) {
  clearPythonRoute();

  const panel = $('route');
  const output = $('rOut');

  panel.classList.add('show', 'python-results');
  output.replaceChildren();

  const line = document.createElement('p');
  line.className = isError
    ? 'route-message route-error'
    : 'route-message';

  line.textContent = message;
  output.appendChild(line);
}

// ------------------------------------------
// DISPLAY PYTHON ROUTES
// ------------------------------------------

function renderPythonRoutes(result) {
  const panel = $('route');
  const output = $('rOut');

  pythonRoutes = Array.isArray(result.routes)
    ? result.routes
    : [];

  selectedPythonRoute = Number.isInteger(result.fastest_index)
    ? result.fastest_index
    : 0;

  panel.classList.add('show', 'python-results');
  output.replaceChildren();

  const summaryRow = document.createElement('div');
  summaryRow.className = 'route-summary-row';

  const summary = document.createElement('p');
  summary.className = 'route-summary';
  summary.textContent = `${result.start} → ${result.destination}`;

  summaryRow.appendChild(summary);

  const newRouteButton = document.createElement('button');
  newRouteButton.type = 'button';
  newRouteButton.className = 'python-new-route';
  newRouteButton.textContent = 'New route';

  newRouteButton.addEventListener('click', () => {
    pythonRoutes = [];
    selectedPythonRoute = -1;

    clearPythonRoute();

    output.replaceChildren();

    $('rFrom').value = '';
    $('rTo').value = '';

    resetRouteSelection();

    showPythonRouteMessage(
      'Choose your starting location and destination.'
    );
  });

  summaryRow.appendChild(newRouteButton);

  const googleMapsLink = document.createElement('a');

  googleMapsLink.className = 'google-maps-route-link';

  googleMapsLink.href =
    `https://www.google.com/maps/dir/?api=1` +
    `&origin=${encodeURIComponent(`${result.start}, NUML Islamabad`)}` +
    `&destination=${encodeURIComponent(`${result.destination}, NUML Islamabad`)}` +
    `&travelmode=walking`;

  googleMapsLink.target = '_blank';
  googleMapsLink.rel = 'noopener noreferrer';
  googleMapsLink.textContent = 'Check walking route on Google Maps ↗';

  summaryRow.appendChild(googleMapsLink);
  output.appendChild(summaryRow);

  const list = document.createElement('div');
  list.className = 'python-route-list';

  output.appendChild(list);

  pythonRoutes.forEach((item, index) => {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'python-route-option';

    button.classList.toggle(
      'selected',
      index === selectedPythonRoute
    );

    button.setAttribute(
      'aria-pressed',
      index === selectedPythonRoute ? 'true' : 'false'
    );

    const heading = document.createElement('span');
    heading.className = 'python-route-heading';

    heading.textContent =
      `Route ${index + 1}` +
      (index === selectedPythonRoute ? ' · Fastest' : '');

    const metrics = document.createElement('span');
    metrics.className = 'python-route-metrics';

    const distance = Number(item.distance);
    const seconds = Number(item.time);

    const distanceText = Number.isFinite(distance)
      ? `${Math.round(distance)} m`
      : 'Distance unavailable';

    const timeText = Number.isFinite(seconds)
      ? `${Math.max(1, Math.round(seconds / 60))} min walk`
      : 'Time unavailable';

    metrics.textContent = `${timeText} · ${distanceText}`;

    const path = document.createElement('span');
    path.className = 'python-route-path';

    path.textContent = Array.isArray(item.path)
      ? item.path.join(' → ')
      : 'Route details unavailable';

    button.append(heading, metrics, path);

    button.addEventListener('click', () => {
      selectedPythonRoute = index;

      showPythonRoute(item.route_points);

      for (const [i, option] of [...list.children].entries()) {
        const active = i === index;

        option.classList.toggle('selected', active);

        option.setAttribute(
          'aria-pressed',
          active ? 'true' : 'false'
        );

        const title = option.querySelector(
          '.python-route-heading'
        );

        title.textContent =
          `Route ${i + 1}` +
          (active ? ' · Selected' : '') +
          (i === Number(result.fastest_index) ? ' · Fastest' : '');
      }
    });

    list.appendChild(button);
  });

  if (pythonRoutes.length) {
    showPythonRoute(
      pythonRoutes[selectedPythonRoute]?.route_points
    );
  } else {
    clearPythonRoute();

    showPythonRouteMessage(
      'Python returned no walking routes.',
      true
    );
  }
}

// ------------------------------------------
// CALCULATE ROUTE FROM DROPDOWNS
// ------------------------------------------

function calculateSelectedRoute() {
  const start = $('rFrom').value;
  const destination = $('rTo').value;

  if (!start) {
    showPythonRouteMessage(
      'Please select your starting location.',
      true
    );
    return;
  }

  if (!destination) {
    showPythonRouteMessage(
      'Please select your destination.',
      true
    );
    return;
  }

  if (start === destination) {
    showPythonRouteMessage(
      'Starting location and destination cannot be the same.',
      true
    );
    return;
  }

  if (!pythonBridge) {
    showPythonRouteMessage(
      'Python route engine is not connected. Open the desktop application.',
      true
    );
    return;
  }

  console.log(
    'Calculating route:',
    start,
    'to',
    destination
  );

  showPythonRouteMessage(
    'Calculating on-campus walking routes…'
  );

  pythonBridge.calculateRoutes(
    start,
    destination,
    12,
    2
  );
}

// ------------------------------------------
// FIND ROUTE BUTTON
// ------------------------------------------

$('rFind').addEventListener(
  'click',
  calculateSelectedRoute
);

// ------------------------------------------
// CONNECT TO PYTHON
// ------------------------------------------

if (window.qt && window.QWebChannel) {
  new QWebChannel(
    qt.webChannelTransport,
    (channel) => {
      pythonBridge = channel.objects.routeBridge;

      console.log('Python Route Engine connected!');

      $('rFind').disabled = false;

      pythonBridge.routesReady.connect((response) => {
        let result;

        try {
          result = JSON.parse(response);
        } catch (error) {
          console.error(
            'Invalid route response:',
            error
          );

          showPythonRouteMessage(
            'The route engine returned an unreadable response.',
            true
          );

          return;
        }

        if (!result.success) {
          console.error(
            'Route error:',
            result.error
          );

          showPythonRouteMessage(
            result.error || 'Could not calculate a route.',
            true
          );

          return;
        }

        console.log(
          'ROUTES RECEIVED:',
          result.routes
        );

        console.log(
          'FASTEST ROUTE:',
          Number(result.fastest_index) + 1
        );

        renderPythonRoutes(result);
      });
    }
  );
} else {
  console.warn(
    'Python bridge unavailable. Open through the desktop application.'
  );
}

// ------------------------------------------
// MAP-CLICK ROUTE SELECTION
// ------------------------------------------

window.addEventListener(
  'numl-route-started',
  (event) => {
    const start =
      event.detail?.start || 'Starting location selected';

    showPythonRouteMessage(
      `Start: ${start}. Now click your destination.`
    );
  }
);

window.addEventListener(
  'numl-route-selection',
  (event) => {
    if (!pythonBridge) {
      console.error(
        'Python bridge is not connected.'
      );

      showPythonRouteMessage(
        'Python route engine is not connected. Open the desktop application.',
        true
      );

      return;
    }

    const { start, destination } = event.detail;

    // Keep the dropdowns synchronized with map selections.
    if ([...$('rFrom').options].some(o => o.value === start)) {
      $('rFrom').value = start;
    }

    if ([...$('rTo').options].some(o => o.value === destination)) {
      $('rTo').value = destination;
    }

    console.log(
      'Sending locations to Python:',
      start,
      destination
    );

    showPythonRouteMessage(
      'Calculating on-campus walking routes…'
    );

    pythonBridge.calculateRoutes(
      start,
      destination,
      12,
      2
    );
  }
);

// ------------------------------------------
// INITIAL SETUP
// ------------------------------------------

renderPassport();

// Populate dropdowns after the building tags have been created.
populateRouteLocations();

// Keep the route menu open on startup.
$('route').classList.add('show');

// ------------------------------------------
// GAME LOOP
// ------------------------------------------

let hudTimer = 0;

function stepGame(dt, now) {
  if (walk.on) {
    stepDash(now);
  } else {
    hero.visible = blob.visible = false;
    bike.visible = false;
  }

  for (const m of landmarks) {
    if (m.g.visible) {
      m.d.rotation.y = now * 0.0016;
      m.d.position.y = Math.sin(now * 0.002 + m.x) * 0.5;

      const away = Math.hypot(
        m.x - camera.position.x,
        m.z - camera.position.z
      );

      m.g.children[1].visible = away > 140;
      m.d.visible = away < 260;
    }
  }

  if (state.life) {
    stepDucks(now);
  }

  if (now - hudTimer > 250) {
    hudTimer = now;
    updateHud();
    showModes();
  }
}

// ------------------------------------------
// INITIAL CAMERA
// ------------------------------------------

// Use a closer version of the original Overview camera.
const initialView = viewPoints('Overview', 0.55);

camera.position.copy(initialView[0]);
controls.target.copy(initialView[1]);

syncFlight();
status(1);

setTimeout(() => {
  document.body.classList.remove('title');

  $('load').style.transition = 'opacity .6s';
  $('load').style.opacity = 0;

  setTimeout(
    () => $('load').remove(),
    700
  );

  const hv = (hashParams.get('v') || '')
    .split(',')
    .map((x, i) => (i ? +x : x));

  if (
    hv[0] === 'f' &&
    hv.length === 7 &&
    hv.slice(1).every(Number.isFinite)
  ) {
    camera.position.set(
      hv[1],
      hv[2],
      hv[3]
    );

    controls.target.set(
      hv[4],
      hv[5],
      hv[6]
    );

    controls.enabled = MOBILE;

    syncFlight();
    requestDraw();

  } else if (
    hv[0] === 'w' &&
    hv.length === 5 &&
    hv.slice(1).every(Number.isFinite)
  ) {
    [, walk.x, walk.z, walk.yaw, walk.pitch] = hv;

    walk.placed = true;

    setMode(true);

  } else {
    document.body.classList.remove('title');

    controls.enabled = MOBILE;

    syncFlight();
  }

  showModes();
}, 250);

const projected = new THREE.Vector3();

let last = performance.now();
let miniTimer = 0;
let lastDraw = 0;
let lastInput = performance.now();
let shadowKey = '';

for (const ev of [
  'pointerdown',
  'pointermove',
  'wheel',
  'keydown',
  'touchmove',
]) {
  addEventListener(
    ev,
    () => {
      lastInput = performance.now();
    },
    { passive: true }
  );
}

controls.addEventListener(
  'change',
  requestDraw
);

addEventListener(
  'resize',
  requestDraw
);

let hudBoxes = [];
let hudBoxesAt = 0;

function frame(now) {
  requestAnimationFrame(frame);

  const titleOn =
    document.body.classList.contains('title');

  const interacting =
    titleOn ||
    !!state.cameraMove ||
    (walk.on && walkActive()) ||
    flightKeysDown() ||
    flight.v.lengthSq() > 0.003 ||
    state.pendingDraws > 0 ||
    now - lastInput < 300;

  const idle =
    now - lastInput > 20000 ||
    document.hidden;

  const budget =
    interacting || state.tour
      ? 0
      : state.life ||
        routeMesh ||
        weather.rain ||
        weather.snow
        ? idle
          ? 62
          : 0
        : 1e9;

  if (now - lastDraw < budget) {
    return;
  }

  const dt = Math.min(
    0.1,
    (now - last) / 1000
  );

  last = now;

  if (budget === 0) {
    pacePixels(now - lastDraw);
  }

  stepGame(dt, now);

  if (walk.on) {
    stepWalk(dt);
  } else {
    if (
      (state.cameraMove || state.tour) &&
      flightKeysDown()
    ) {
      state.cameraMove = null;
      stopTour();
    }

    if (titleOn) {
      stepTitle(now);
    } else if (state.tour) {
      stepTour(now);
    } else if (state.cameraMove) {
      const t = Math.min(
        1,
        (now - state.cameraMove.s) /
          state.cameraMove.ms
      );

      const e = ease(t);

      camera.position.lerpVectors(
        state.cameraMove.p0,
        state.cameraMove.p1,
        e
      );

      controls.target.lerpVectors(
        state.cameraMove.t0,
        state.cameraMove.t1,
        e
      );

      if (t >= 1) {
        state.cameraMove = null;
        syncFlight();
      }
    }

    if (MOBILE || controls.enabled) {
      controls.update();

      const g =
        groundHeight(
          camera.position.x,
          camera.position.z
        ) + 3;

      if (camera.position.y < g) {
        camera.position.y = g;
      }

      syncFlight();

    } else if (
      titleOn ||
      state.tour ||
      state.cameraMove
    ) {
      syncFlight();

    } else {
      stepFlight(dt);
    }
  }

  const free =
    flying() && !state.tour;

  const focus = walk.on
    ? camera.position
    : free
      ? flightFocus
          .copy(flightDir)
          .setY(0)
          .normalize()
          .multiplyScalar(
            Math.min(
              900,
              flightAltitude() * 0.8
            )
          )
          .add(camera.position)
      : controls.target;

  const dist = walk.on
    ? 60
    : free
      ? Math.max(
          105,
          flightAltitude() * 2
        )
      : camera.position.distanceTo(
          controls.target
        );

  // Update shadows only when view or sun moves.
  const S =
    [90, 180, 360, 720, 1000].find(
      v => v >= dist * 0.85
    ) || 1000;

  const step = S * 0.3;

  const fx =
    Math.round(focus.x / step) * step;

  const fz =
    Math.round(focus.z / step) * step;

  const key =
    S + ':' + fx + ':' + fz;

  if (key !== shadowKey) {
    shadowKey = key;

    const sc = sun.shadow.camera;

    sc.left = -S;
    sc.right = S;
    sc.top = S;
    sc.bottom = -S;

    sc.updateProjectionMatrix();

    const fy = groundHeight(fx, fz);

    const ld = sun.userData.dir || sunDir;

    sun.target.position.set(
      fx,
      fy,
      fz
    );

    sun.position.set(
      fx + ld.x * 2500,
      fy + ld.y * 2500,
      fz + ld.z * 2500
    );

    sun.target.updateMatrixWorld();

    state.shadowDirty = true;
  }

  const low =
    walk.on ||
    camera.position.y -
      groundHeight(
        camera.position.x,
        camera.position.z
      ) < 25;

  updateTown(focus);
  updateTrees(low);
  updateNearby(camera.position);

  updateTufts(
    camera.position.x,
    camera.position.z,
    low
  );

  if (walk.on) {
    updateNear(
      camera.position.x,
      camera.position.z,
      180
    );

  } else if (
    !state.cameraMove &&
    !state.tour &&
    dist < 420 &&
    (!free || flight.v.lengthSq() < 1600)
  ) {
    updateNear(
      focus.x,
      focus.z,
      520
    );
  }

  windUniform.value = now * 0.001;
  skyUniforms.uSkyT.value = now * 0.0000035;
  routeUniforms.uT.value = now * 0.001;

  weatherUniforms.uT.value =
    (now * 0.001) % 1000;

  weatherUniforms.uCam.value.copy(
    camera.position
  );

  if (state.life) {
    stepLife(dt, now);
  }

  if (state.shadowDirty) {
    const ld = sun.userData.dir || sunDir;

    sun.position
      .copy(sun.target.position)
      .addScaledVector(ld, 2500);

    renderer.shadowMap.needsUpdate = true;

    state.shadowDirty = false;
  }

  if (state.highQuality) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  lastDraw = now;

  if (state.pendingDraws > 0) {
    state.pendingDraws--;
  }

  const W = innerWidth;
  const Hh = innerHeight;

  const placed = [];

  const showTags = $('labels').checked;

  if (now - hudBoxesAt > 400) {
    hudBoxesAt = now;

    hudBoxes = [
      'tools',
      'mini',
      'clk',
      'place',
      'modes',
      'pad',
      'touch',
      'card',
      'panel',
    ]
      .map(id => $(id))
      .filter(
        e => e && e.getClientRects().length
      )
      .map(
        e => e.getBoundingClientRect()
      );
  }

  for (const t of selectedTag
    ? [
        selectedTag,
        ...tags.filter(
          q => q !== selectedTag &&
            q.id !== selectedTag.id
        ),
      ]
    : tags) {

    projected.copy(t.p).project(camera);

    const d = camera.position.distanceTo(t.p);

    const lim = walk.on ? 130 : 1500;

    let vis =
      projected.z < 1 &&
      Math.abs(projected.x) < 1.05 &&
      Math.abs(projected.y) < 1.05 &&
      (
        (showTags && d < lim) ||
        t === selectedTag
      );

    if (vis) {
      const x =
        (projected.x * 0.5 + 0.5) * W;

      const y =
        (-projected.y * 0.5 + 0.5) * Hh;

      const w =
        t.w ||
        (t.w =
          t.el.textContent.length * 6.6 + 22);

      vis =
        x - w / 2 > 2 &&
        x + w / 2 < W - 2 &&
        !hudBoxes.some(
          r =>
            x + w / 2 > r.left &&
            x - w / 2 < r.right &&
            y > r.top &&
            y - 26 < r.bottom
        );

      for (const [px, py, pw] of vis ? placed : []) {
        if (
          Math.abs(px - x) < (pw + w) / 2 &&
          Math.abs(py - y) < 26
        ) {
          vis = false;
          break;
        }
      }

      if (vis) {
        placed.push([x, y, w]);

        t.el.style.transform =
          `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }

    t.el.style.display = vis ? '' : 'none';
  }

  if (selectedTag) {
    for (const t of tags) {
      if (
        t !== selectedTag &&
        t.id === selectedTag.id
      ) {
        t.el.style.display = 'none';
      }
    }
  }

  if (now - miniTimer > 150) {
    drawMini();
    miniTimer = now;
  }
}

requestAnimationFrame(frame);