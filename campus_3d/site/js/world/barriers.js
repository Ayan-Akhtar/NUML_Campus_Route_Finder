// Walls and fences the player cannot walk, ride, jump or glide through
const barriers = [];
const REACH = 0.45;

// `stop` is the height it blocks up to; `see` is the height the camera cannot look through
export function addBarrier(a, b, stop = Infinity, see = -Infinity) {
  barriers.push({ a, b, stop, see });
}

function distanceTo({ a, b }, x, z) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

const side = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);

function crosses({ a, b }, x0, z0, x1, z1) {
  return (
    side(a, b, x0, z0) * side(a, b, x1, z1) < 0 &&
    side([x0, z0], [x1, z1], ...a) * side([x0, z0], [x1, z1], ...b) < 0
  );
}

// True when a step from x0, z0 to x1, z1 at height y runs into a barrier; stepping away from one is always allowed
export function hitsBarrier(x0, z0, x1, z1, y) {
  return barriers.some(q => {
    if (y >= q.stop) {
      return false;
    }
    if (crosses(q, x0, z0, x1, z1)) {
      return true;
    }
    const d = distanceTo(q, x1, z1);
    return d < REACH && d < distanceTo(q, x0, z0);
  });
}

// True when a solid wall stands between two points seen at height y
export const hidesView = (x0, z0, x1, z1, y) =>
  barriers.some(q => y < q.see && (crosses(q, x0, z0, x1, z1) || distanceTo(q, x1, z1) < 0.3));
