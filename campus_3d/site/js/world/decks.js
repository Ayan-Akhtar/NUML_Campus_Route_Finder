// Raised floors the player can stand on: steps, ramps, terraces and landings above the ground
const decks = [];

// A flat or sloping parallelogram with corners [x, y, z]: `a`, then its neighbours `b` and `c`
export function addDeck(a, b, c) {
  decks.push({ a, b, c });
}

// Height of the highest deck over x, z, or -Infinity where there is none
export function deckHeight(x, z) {
  let y = -Infinity;
  for (const { a, b, c } of decks) {
    const [bx, bz, cx, cz] = [b[0] - a[0], b[2] - a[2], c[0] - a[0], c[2] - a[2]];
    const det = bx * cz - bz * cx;
    const s = ((x - a[0]) * cz - (z - a[2]) * cx) / det;
    const t = ((z - a[2]) * bx - (x - a[0]) * bz) / det;
    if (s >= 0 && s <= 1 && t >= 0 && t <= 1) {
      y = Math.max(y, a[1] + s * (b[1] - a[1]) + t * (c[1] - a[1]));
    }
  }
  return y;
}
