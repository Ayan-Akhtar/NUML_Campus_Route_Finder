// Shared by the hand-built landmarks

export const landmarkMeshes = [];
export const WHITE = [1, 1, 1];

// A frame at (x, z) turned a radians: u along the heading, v across it
export const frame = (x, z, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (u, v) => [x + u * c - v * s, z + u * s + v * c];
};
