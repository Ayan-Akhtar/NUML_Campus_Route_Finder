// Where the player can stand
import { pointInPolygon, toPoints } from '../core/math.js';
import { WATER, elevation, groundHeight, terrainCols, terrainRows } from '../world/heights.js';
import { buildings } from '../world/buildings.js';
import { campus } from '../world/data.js';
import { hitsBarrier } from '../world/barriers.js';
import { deckHeight } from '../world/decks.js';
import { inBuilding } from '../world/collision.js';
import { walk } from './player-state.js';

export const floorAt = (x, z) => Math.max(groundHeight(x, z), deckHeight(x, z));
export const roofAt = (x, z) => {
  const id = inBuilding(x, z, 0);
  if (id < 0) {
    return -1e9;
  }
  const b = buildings[id];
  if (b.v) {
    const q = b.v.find(
      q =>
        pointInPolygon(x, z, q._pp || (q._pp = toPoints(q.p))) &&
        !(q.o || []).some(h => pointInPolygon(x, z, toPoints(h))),
    );
    if (q) {
      return b.b + q.h;
    }
  }
  return b.b + b.h;
};
export const groundY = (x, z, y) => {
  const r = roofAt(x, z);
  return r > -1e8 && y >= r - 0.7 ? r : floorAt(x, z);
};

function clear(x, z, y) {
  const r = roofAt(x, z);
  if (r > -1e8) {
    return y >= r - 0.7;
  }
  return !(y < floorAt(x, z) + 2.5 && inBuilding(x, z, 0.35) >= 0);
}

export function canWalk(x, z) {
  const y = walk.y ?? floorAt(walk.x, walk.z);
  if (
    x < elevation.x0 + 12 ||
    z < elevation.z0 + 12 ||
    x > elevation.x0 + (terrainCols - 1) * elevation.step - 12 ||
    z > elevation.z0 + (terrainRows - 1) * elevation.step - 12
  ) {
    return false;
  }
  if (hitsBarrier(walk.x, walk.z, x, z, y)) {
    return false;
  }
  if (!clear(x, z, y)) {
    return !clear(walk.x, walk.z, y);
  }
  return true;
}

// Walled grounds nobody may enter
const CLOSED = campus.A.filter(a => a.k === 'closed').map(a => toPoints(a.p));
export const isClosed = (x, z) => CLOSED.some(p => pointInPolygon(x, z, p));

export function freeSpot(x, z) {
  for (let d = 0; d < 120; d += 2) {
    for (let a = 0; a < (d ? 16 : 1); a++) {
      const X = x + Math.cos(a * 0.393) * d;
      const Z = z + Math.sin(a * 0.393) * d;
      if (
        inBuilding(X, Z, 0.8) < 0 &&
        !isClosed(X, Z) &&
        !WATER.some(w => pointInPolygon(X, Z, w.p) && !w.holes.some(h => pointInPolygon(X, Z, h)))
      ) {
        return [X, Z];
      }
    }
  }
  return [x, z];
}
