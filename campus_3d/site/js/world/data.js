// Loads the campus map data
import { status } from '../core/dom.js';

status(0.02);

const response = await fetch('data/campus.json');
if (!response.ok) {
  throw new Error(`Map data failed to load (${response.status})`);
}
export const campus = await response.json();
status(0.35);

const origin = campus.origin;
const metresPerLon = Math.cos((origin.lat * Math.PI) / 180) * 111320;
const metresPerLat = 110574;
export const toLatLon = (x, z) => [origin.lat - z / metresPerLat, origin.lon + x / metresPerLon];
