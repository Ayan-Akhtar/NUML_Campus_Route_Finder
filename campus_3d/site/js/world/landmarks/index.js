// Builds the hand-made landmarks. Add a builder here and set `custom` on the building in data.js
import * as THREE from 'three';
import { hideBeyond } from '../../core/instances.js';
import { scene } from '../../core/renderer.js';
import { landmarkQueue } from '../buildings.js';
import { landmarkMeshes } from './shared.js';
import './gates.js';
import './walls.js';
import './cages.js';
import './fork.js';
import { rushd } from './rushd.js';
import { salam } from './salam.js';
import { solarPanels } from './props.js';
import { anaaj } from './anaaj.js';
import { cafe } from './cafe.js';
import { ghalib } from './ghalib.js';
import { ghazali } from './ghazali.js';
import { gym } from './gym.js';
import { hostel } from './hostel.js';
import { iqbal } from './iqbal.js';
import { jinnah } from './jinnah.js';
import { johar } from './johar.js';
import { khaldun } from './khaldun.js';
import { library } from './library.js';
import { masjid } from './masjid.js';
import { qec } from './qec.js';
import { resource, villa } from './resource.js';
import { rumi } from './rumi.js';
import { shelter, tent } from './shelter.js';

const BUILDERS = {
  anaaj,
  cafe,
  ghalib,
  ghazali,
  gym,
  hostel,
  iqbal,
  jinnah,
  johar,
  khaldun,
  library,
  masjid,
  qec,
  resource,
  rumi,
  rushd,
  salam,
  shelter,
  tent,
  villa,
};

for (const { type, b, id } of landmarkQueue) {
  BUILDERS[type]?.(b, id);
}
solarPanels();
for (const [g, m] of landmarkMeshes) {
  const q = new THREE.Mesh(g, m);
  q.castShadow = !m.transparent;
  q.receiveShadow = true;
  scene.add(q);
  g.computeBoundingSphere();
  hideBeyond(q, 140);
}
