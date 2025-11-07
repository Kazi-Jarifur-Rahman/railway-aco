// frontend/src/utils/trainMotion.js
export function interpolateCoords(start, end, t) {
  return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
}

export function movingTrainCoords(coords, progress) {
  if (!coords || coords.length === 0) return null;
  if (coords.length === 1) return coords[0];
  const totalSegments = coords.length - 1;
  // progress is a float; we scale to [0, totalSegments)
  const scaled = progress * totalSegments;
  const seg = Math.floor(scaled);
  const t = scaled - seg;
  const a = coords[Math.min(seg, coords.length - 1)];
  const b = coords[Math.min(seg + 1, coords.length - 1)];
  return interpolateCoords(a, b, t);
}
