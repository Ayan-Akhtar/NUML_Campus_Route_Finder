// Post-processing and render resolution
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MOBILE } from './dom.js';
import { state } from './state.js';
import { camera, renderer, requestDraw, scene } from './renderer.js';
import { sun } from '../world/sky.js';

export const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(innerWidth, innerHeight, {
    type: THREE.HalfFloatType,
    samples: MOBILE ? 0 : 4,
  }),
);

composer.addPass(new RenderPass(scene, camera));

let aoPass = null;
export const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.0, 0.45, 0.82);

composer.addPass(bloom);
composer.addPass(new OutputPass());

let pixelCap = 1.5;
export let pixelRatio = 1;

export function setPixelRatio(p) {
  pixelRatio = p;
  renderer.setPixelRatio(p);
  composer.setPixelRatio(p);
  resize();
  requestDraw();
}

// Keeps the game near 60 frames a second by drawing fewer pixels when the graphics chip falls behind and more when it
// has time to spare. `ms` is how long the last frame took.
const MIN_RATIO = 0.7;
const times = [];
let ceiling = Infinity;
let patience = 6;
let steady = 0;

export function pacePixels(ms) {
  // A gap this long means that the page was hidden, not that the game is slow
  if (state.highQuality || ms > 250 || times.push(ms) < 50) {
    return;
  }
  // The average without the slowest few, so that a single long pause does not count
  const kept = times.sort((a, b) => a - b).slice(0, 47);
  const typical = kept.reduce((a, b) => a + b) / kept.length;
  times.length = 0;
  const most = Math.min(devicePixelRatio, pixelCap);
  if (typical > 18.2) {
    steady = 0;
    if (pixelRatio > MIN_RATIO) {
      // Stay just below the size that was too slow, and wait longer before each new try
      ceiling = Math.max(MIN_RATIO, pixelRatio - 0.05);
      patience = Math.min(60, patience * 2);
      setPixelRatio(Math.max(MIN_RATIO, pixelRatio * Math.max(0.75, Math.sqrt(17 / typical))));
    }
  } else if (typical < 17.1) {
    if (pixelRatio < Math.min(most, ceiling) - 0.02) {
      setPixelRatio(Math.min(most, ceiling, pixelRatio + 0.08));
    } else if (++steady > patience) {
      // The slow moment may have been loading or a crowded view, so the ceiling does not stay for ever
      steady = 0;
      ceiling += 0.1;
    }
  }
}

export async function setQuality(high) {
  state.highQuality = high;
  const nsm = high ? 4096 : 2048;
  if (nsm !== state.shadowSize) {
    state.shadowSize = nsm;
    sun.shadow.mapSize.set(state.shadowSize, state.shadowSize);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  bloom.enabled = state.highQuality && state.nightAmount > 0.05;
  state.shadowDirty = true;
  requestDraw();
  if (high && !aoPass) {
    try {
      const { AOPass } = await import('./ao.js');
      aoPass = new AOPass(scene, camera, innerWidth, innerHeight);
      aoPass.updateGtaoMaterial({ radius: 3, distanceExponent: 1.5, thickness: 2, scale: 1.2, samples: 16 });
      aoPass.blendIntensity = 0.85;
      composer.insertPass(aoPass, 1);
      resize();
    } catch (e) {
      console.warn('AO unavailable', e);
    }
  }
  if (aoPass) {
    aoPass.enabled = high;
  }
  pixelCap = high ? 2 : MOBILE ? 1.25 : 1.5;
  setPixelRatio(Math.min(devicePixelRatio, pixelCap));
  state.treeAt = null;
}

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

addEventListener('resize', resize);
resize();
