import * as T from "./three-0.170.0.js";
import { anchor, bundles, rows, thread } from "./filaments.js";

// The third component stores age along a short luminous wake. A negative
// value marks a fixed junction. No per-frame position uploads are needed.
export function tracerGeometry() {
  const points = [],
    seeds = [],
    levels = [];
  const add = (u, speed, age, index) => {
    points.push(u, speed, age);
    seeds.push(...thread(index));
    levels.push(Math.floor(index / bundles));
  };
  for (let i = 0; i < 5; i++)
    for (let lane = 0; lane < bundles; lane++)
      add(anchor(lane, i), 0, -1, lane);
  const counts = [];
  for (let row = 0; row < rows; row++) {
    for (let lane = 0; lane < bundles; lane++)
      for (let j = 0; j < 26; j++) {
        const index = row * bundles + lane,
          n = index * 26 + j;
        const u = (n * 0.618034) % 1,
          speed = 0.012 + 0.024 * ((n * 0.754878) % 1);
        const length = j === 0 ? 12 : 1;
        for (let k = 0; k < length; k++) add(u, speed, k / length, index);
      }
    counts.push(points.length / 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("strand", new T.Float32BufferAttribute(seeds, 4));
  geometry.setAttribute("level", new T.Float32BufferAttribute(levels, 1));
  geometry.userData.counts = counts;
  return geometry;
}
export const tracerMotion = `
 float seed=position.x, age=position.z;
 bool junction=age<0.;
 float u=fract(seed+clock*position.y-max(age,0.)*.004);
 float envelope=smoothstep(0.,.045,min(u,1.-u));
 float size=fract(seed*131.71);
 float pulse=.62+.38*sin(clock*(.52+size)+seed*27.);
 float life=junction?1.:envelope*pulse*(1.-age)*(1.-age);
 float diameter=junction?13.+6.*selected:mix(1.7,5.,size)*(1.-.48*max(age,0.));
 gl_PointSize=max(1.,pixelRatio*diameter);
`;
