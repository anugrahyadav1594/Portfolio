import * as T from "./three-0.170.0.js";

// Each row contains one fibre for every bundle. Prefixes of this sequence
// form complete lower-detail fields; a resize never changes any existing seed.
export const bundles = 6;
export const rows = 15;
export function thread(index) {
  const row = Math.floor(index / bundles),
    lane = index % bundles;
  // The fourth satellite peels away from each bundle to outline its flow.
  let radius = 0.008 + (0.029 * ((row * 7) % rows)) / rows;
  const phase = row * 2.39996 + lane * 1.0472;
  let strength = 0.17 + (0.35 * ((row * 11) % rows)) / rows;
  if (!row) {
    radius = 0;
    strength = 1;
  }
  if (row === 1) strength = 0.72;
  if (row === 4) {
    radius = 0.11;
    strength = 0.23;
  }
  return [lane, radius, phase, strength];
}

export function filamentGeometry(segments) {
  const data = [],
    indices = [],
    seeds = [];
  for (let i = 0; i <= segments; i++) {
    const n = i * 2;
    data.push(i / segments, -1, 0, i / segments, 1, 0);
    if (i) indices.push(n - 2, n - 1, n, n - 1, n + 1, n);
  }
  for (let i = 0; i < rows * bundles; i++) seeds.push(...thread(i));
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  geometry.setAttribute(
    "strand",
    new T.InstancedBufferAttribute(new Float32Array(seeds), 4),
  );
  const levels = Float32Array.from({ length: rows * bundles }, (_, i) =>
    Math.floor(i / bundles),
  );
  geometry.setAttribute("level", new T.InstancedBufferAttribute(levels, 1));
  geometry.setIndex(indices);
  return geometry;
}

// Edges connect exact samples of the six guide filaments.
export const anchor = (lane, i) => (i + 0.13 * lane) / 5;
export function connections() {
  const vertices = [],
    seeds = [];
  for (let i = 0; i < 5; i++)
    for (let lane = 0; lane < bundles - 1; lane++) {
      vertices.push(anchor(lane, i), 0, 0, anchor(lane + 1, i), 0, 0);
      seeds.push(...thread(lane), ...thread(lane + 1));
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("strand", new T.Float32BufferAttribute(seeds, 4));
  return geometry;
}
