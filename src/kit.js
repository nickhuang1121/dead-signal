import * as T from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
export { M } from './surfaces.js';
export const V = T.Vector3;
const vec = (v) => v instanceof V ? v : new V(...v);
const shapes = new Map();
function shape(key, make) {
  let geometry = shapes.get(key);
  if (!geometry) {
    geometry = make();
    shapes.set(key, geometry);
  }
  return geometry;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export function box(parent, mat, w, h, d, x = 0, y = 0, z = 0, bevel = 0) {
  const g = bevel > 0 ? shape('b' + [w, h, d, bevel], () => new RoundedBoxGeometry(w, h, d, 1, bevel))
    : shape('b', () => new T.BoxGeometry());
  const m = mesh(parent, g, mat, x, y, z);
  if (bevel <= 0)
    m.scale.set(w, h, d);
  return m;
}
export function cyl(parent, mat, rTop, rBottom, height, x = 0, y = 0, z = 0, segments = 16) {
  const r = Math.max(rTop, rBottom, 1e-6);
  const a = rTop / r, b = rBottom / r;
  const g = shape('c' + [a, b, segments], () => new T.CylinderGeometry(a, b, 1, segments));
  const m = mesh(parent, g, mat, x, y, z);
  m.scale.set(r, height, r);
  return m;
}
export function ball(parent, mat, rx, ry, rz, x = 0, y = 0, z = 0, segments = 12) {
  const g = shape('s' + segments, () => new T.SphereGeometry(1, segments, Math.max(4, Math.floor(segments * .65))));
  const m = mesh(parent, g, mat, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
const up = new V(0, 1, 0);
export function rod(parent, mat, a, b, radius, segments = 8, rTop = radius) {
  const v = vec(a), w = vec(b), mid = v.clone().lerp(w, .5);
  const m = cyl(parent, mat, rTop, radius, v.distanceTo(w), mid.x, mid.y, mid.z, segments);
  m.quaternion.setFromUnitVectors(up, w.clone().sub(v).normalize());
  return m;
}
export function tube(parent, mat, points, radius, segments = 16, sides = 6) {
  return mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)), segments, radius, sides, false), mat);
}
export function ring(parent, mat, radius, thickness, x = 0, y = 0, z = 0, segments = 32) {
  const g = shape('t' + [radius, thickness, segments], () => new T.TorusGeometry(radius, thickness, 6, segments));
  return mesh(parent, g, mat, x, y, z);
}
export function rng(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}
