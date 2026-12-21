import * as T from '../vendor/three.module.min.js';
import { M, box, cyl, group, mesh, rng, rod, tube, V } from './kit.js';

// Rust creeping in from rivets and hairline fractures. Shaped wear follows the
// pressure seams instead of repeating uniformly over the material.
function makeOxide() {
  const rand = rng(71205);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  function pit(x, y, r, shade) {
    c.fillStyle = shade;
    c.beginPath();
    c.ellipse(x, y, r, r * (0.4 + rand()), rand() * 3, 0, 2 * Math.PI);
    c.fill();
  }
  function bloom(u, v, length, radius) {
    for (let i = 0; i < 305; i++) {
      const t = rand() ** 2.4, a = rand() * 6.28;
      const r = (1 - t) * radius * rand() ** 1.7;
      const x = u + Math.cos(a) * r + Math.sin(t * 24) * 2;
      const y = v + Math.sin(a) * r + t * length;
      const size = 0.9 + rand() ** 3 * (1.5 + 0.12 * r);
      pit(x, y, size, rand() < 0.31 ? '#9d522d9c' : '#301a10ca');
    }
    for (let i = 0; i < 8; i++) {
      c.lineWidth = 0.7 + rand() * 3.3;
      c.strokeStyle = rand() > 0.4 ? '#4b2418c9' : '#753617b9';
      const x = u + (rand() - 0.5) * radius;
      c.beginPath();
      c.moveTo(x, v);
      c.quadraticCurveTo(x + 6, v + length * 0.25, x + rand() * 4, v + rand() * length);
      c.stroke();
    }
  }
  for (const x of [37, 475]) {
    bloom(x, 38, 287 * rand() + 74, 69);
    bloom(x, 469, -72, 53);
  }
  for (let i = 0; i < 25; i++) {
    const x = rand() * 494 + 9;
    bloom(x, rand() > 0.43 ? 6 : 506, 13 + rand() ** 3 * 178, 13 + rand() * 45);
  }
  for (let j = 0; j < 26; j++) {
    const y = rand() * 512;
    bloom(j % 3 ? 8 : 503, y, rand() ** 2 * 128, 7 + rand() ** 3 * 59);
  }
  for (let i = 0; i < 1300; i++)
    pit(rand() * 512, rand() * 512, rand() ** 6 * 4 + 0.3, '#482511aa');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, color:0x988777, alphaTest: 0.39, roughness: 0.96, metalness: 0.19 });
}
let oxide;
export function corrosion(p, x, y, z, w, h, turn = 0) {
  if (!oxide) oxide = makeOxide();
  const plane = new T.PlaneGeometry(w, h);
  const uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, turn & 1 ? 1 - u : u, turn & 2 ? 1 - v : v);
  }
  return mesh(p, plane, oxide, x, y, z);
}

// Radial impact scabs bordered by flakes of bare metal.
export function impact(p, x, y, z, span, seed) {
  const rand = rng(seed);
  const mark = group(p, x, y, z);
  mark.scale.setScalar(span);
  for (let j = 0; j < 8; j++) {
    const u = group(mark);
    u.rotation.z = (j + rand()) * Math.PI / 4;
    const l = 0.21 + rand() ** 2 * 0.82;
    profile(u, M.black, [[0, 0], [0.08, 0.21], [0.013, l * 0.57], [0.09, l], [-0.031, l * 0.53], [-0.006, l * 0.48], [-0.098, 0.21]], 0.011);
    if (j % 2) profile(u, M.steel, [[0, 0.09], [0.09, 0.22], [0.026, l * 0.59]], 0.014, 0, 0, 0.005);
  }
  stud(mark, M.rust, 0, 0, 0.009, 0.153, 0.018);
  stud(mark, M.black, 0, 0, 0.024, 0.115, 0.018);
}
// All waypoints are authored in a module's space. Publish final world coordinates.
export function point(p, x, y, z) {
  return p.localToWorld(new V(x, y, z));
}
export function profile(p, m, path, depth, x = 0, y = 0, z = 0) {
  const shape = new T.Shape(path.map(([u, v]) => new T.Vector2(u, v)));
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return mesh(p, g, m, x, y, z);
}
// Chisel-cut casing, the wide face is in the local xy plane.
export function plate(p, m, w, h, d, x, y, z, c = 0.08) {
  const a = w / 2, b = h / 2;
  c = Math.min(c, a * 0.9, b * 0.9);
  return profile(p, m, [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], d, x, y, z);
}
export function stud(p, m, x, y, z, r = 0.027, d = 0.025) {
  cyl(p, m, r, r, d, x, y, z, 6).rotation.x = Math.PI / 2;
}
export function arc(w, h, steps) {
  const c = (h * h - w * w) / (2 * w);
  const sweep = Math.acos(c / (w + c));
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const a = sweep * i / steps;
    path.push([Math.cos(a) * (w + c) - c, Math.sin(a) * (w + c)]);
  }
  return path;
}
export function ogive(p, m, x, y, z, w, h, thickness, depth, steps = 9) {
  const path = arc(w, h, steps).concat(arc(w + thickness, h + thickness * 1.24, steps).reverse());
  for (const s of [-1, 1])
    profile(p, m, path.map(([u, v]) => [u * s, v]), depth, x, y, z);
}
export function slit(p, m, x, y, z, w, h, depth) {
  const path = arc(w / 2, w * 0.72, 4);
  profile(p, m, [[-w / 2, -h], [w / 2, -h], ...path, ...path.slice(0, -1).reverse().map(([u, v]) => [-u, v])], depth, x, y, z);
}
// A striped, iron-caged discharge lamp. The glass is recessed within the grommets.
export function sconce(p, decor, x, y, z, scale = 1, alarm = false) {
  const unit = group(p, x, y, z);
  unit.scale.setScalar(scale);
  const { iron, brass, black, steel } = M;
  const glass = alarm ? M.warning : M.lamp;
  const target = alarm ? decor.alerts : decor.lamps;
  target.push(point(unit, 0, 0, 0.025));
  plate(unit, iron, 0.29, 0.84, 0.17, 0, 0, -0.22);
  box(unit, brass, 0.19, 0.63, 0.04, 0, 0, -0.127);
  cyl(unit, glass, 0.091, 0.091, 0.442, 0, 0, 0, 10);
  for (const s of [-1, 1]) {
    cyl(unit, black, 0.149, 0.149, 0.121, 0, 0.274 * s, 0, 10);
    cyl(unit, brass, 0.158, 0.158, 0.029, 0, 0.211 * s, 0, 10);
    cyl(unit, steel, 0.165, 0.165, 0.034, 0, 0.314 * s, 0, 10);
    cyl(unit, iron, 0.102, 0.102, 0.07, 0, 0.353 * s, 0, 8);
    box(unit, steel, 0.118, 0.087, 0.24, 0, 0.27 * s, -0.127);
    stud(unit, brass, 0, 0.274 * s, 0.151);
    cyl(unit, iron, 0.014, 0.014, 0.45, s * 0.059, 0, 0.094, 5);
    cyl(unit, steel, 0.013, 0.013, 0.45, s * 0.108, 0, 0.019, 5);
  }
  cyl(unit, iron, 0.121, 0.121, 0.022, 0, -0.062, 0, 10);
}
export function vigil(p, decor, x, y, z, count) {
  const { wax, black, flame } = M;
  const rand = decor.random;
  for (let i = 0; i < count; i++) {
    const r = 0.024 + rand() * 0.029, h = 0.062 + rand() * 0.21;
    const a = 2.4 * i + 0.25 * rand(), span = Math.sqrt(i) * 0.103;
    const u = x + Math.cos(a) * span, v = z + Math.sin(a) * span;
    cyl(p, wax, r, r * 1.08, h, u, y + h / 2, v, 8);
    cyl(p, wax, r, r * 1.65, 0.019, u, y + 0.009, v, 7);
    const wick = y + h + 0.013;
    cyl(p, black, 0.0045, 0.005, 0.025, u, wick - 0.003, v, 4);
    for (const s of [-1, 1]) {
      const drip = rand() * h * 0.67;
      cyl(p, wax, 0.012, 0.005, drip, u + r * s * 0.71, y + h - drip / 2, v + r * 0.71, 4);
    }
    const len = 0.044 + rand() * 0.044;
    const tip = u + (rand() - 0.5) * 0.034;
    cyl(p, flame, 0.014, 0.008, 0.019, u, wick + 0.009, v, 6);
    rod(p, flame, [u, wick + 0.018, v], [tip, wick + len, v], 0.0145, 6, 0.0004);
    decor.candles.push(point(p, u, wick + 0.031, v));
  }
}
// Cast iron pipe with stepped collars at both ends.
export function conduit(p, m, x, z, y0, y1, r, joints = 2) {
  cyl(p, m, r, r, y1 - y0, x, (y0 + y1) / 2, z, 8);
  for (let i = 0; i <= joints; i++) {
    const y = y0 + (y1 - y0) * i / joints;
    cyl(p, M.black, r * 1.23, r * 1.23, r * 0.96, x, y, z, 8);
    cyl(p, M.steel, r * 1.36, r * 1.36, r * 0.39, x, y - 0.14 * r, z, 8);
    cyl(p, M.brass, r * 1.27, r * 1.27, r * 0.14, x, y + 0.26 * r, z, 8);
  }
}
export function festoon(p, x1, y1, x2, y2, z, sag, r) {
  tube(p, M.black, [[x1, y1, z], [x1 * 0.7 + x2 * 0.3, y1 * 0.7 + y2 * 0.3 - sag * 0.85, z + 0.1],
    [(x1 + x2) / 2, (y1 + y2) / 2 - sag, z + 0.09], [x1 * 0.2 + x2 * 0.8, y1 * 0.2 + y2 * 0.8 - sag * 0.76, z - 0.05], [x2, y2, z]], r, 16, 6);
}
