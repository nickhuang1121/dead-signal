import * as T from '../vendor/three.module.min.js';
import { M, V, ball, box, cyl, group, mesh, ring, rng, tube } from './kit.js';
const tau = Math.PI * 2;
const power = (x, k) => Math.sign(x) * Math.abs(x) ** k;
// Cross sections run from heel to crown. A separate prow height on each
// section makes a forged ridge along the centre of the breast and mask.
export function forge(p, m, rows, square = .84, segments = 24) {
  const pos = [], ix = [];
  for (const [y, x, z, shift = 0, keel = 0] of rows) {
    const base = pos.length / 3;
    for (let j = 0; j < segments; j++) {
      const a = tau * j / segments, c = Math.cos(a);
      pos.push(x * power(Math.sin(a), square), y, shift + z * power(c, square) + keel * Math.max(0, c) ** 10);
      if (base) {
        const k = base + j, l = base + (j + 1) % segments;
        ix.push(k - segments, l - segments, k, k, l - segments, l);
      }
    }
  }
  const end = pos.length / 3 - segments;
  for (let i = 1; i < segments - 1; i++)
    ix.push(0, i + 1, i, end, end + i, end + i + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return mesh(p, g, m);
}
export function cut(p, m, outline, depth = .01, bevel = .002) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(p, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSegments: 1, bevelThickness: bevel, bevelSize: bevel }), m);
}
export function stud(p, x, y, z, r = .012, m = M.brass) {
  return ball(p, m, r, r, r * .74, x, y, z, 8);
}
export function crest(p, x, y, z, size, m = M.brass) {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const a = .24 + i * .184;
      pts.push(new V(s * .69 * Math.sin(a), .69 * Math.cos(a) + .07, 0));
    }
    tube(g, m, pts, .077, 16, 6);
    for (const h of [0, .235]) {
      cut(g, m, [[.18 * s, h + .02], [s * (1.03 - h * .5), h + .02], [s * (1.17 - h * .5), h + .149], [.18 * s, h + .149]], .038, 0);
    }
  }
  cut(g, m, [[0, .99], [-.16, .62], [-.1, .49], [-.113, -.54], [0, -1.22], [.113, -.54], [.1, .49], [.16, .62]], .071, .012);
  return g;
}
export function chain(p, points, n, r = .024) {
  const path = new T.CatmullRomCurve3(points);
  for (let i = 0; i <= n; i++) {
    const t = i / n, v = path.getPointAt(t);
    const link = ring(p, i % 3 === 0 ? M.brass : M.silver, r, r * .225, v.x, v.y, v.z, 10);
    link.quaternion.setFromUnitVectors(new V(1, 0, 0), path.getTangentAt(t));
    link.rotateX(i % 2 ? 1.06 : -.43);
    link.scale.set(1.25, .77, 1);
  }
}
export function conduit(p, points, r = .037) {
  const path = new T.CatmullRomCurve3(points);
  const n = Math.round(path.getLength() / (r * .64));
  tube(p, M.black, points, r * .86, n, 10);
  for (let i = 0; i <= n; i++) {
    const t = i / n, v = path.getPointAt(t), joint = i < 2 || i > n - 2;
    const rib = cyl(p, joint ? M.brass : M.steel, r, r, r * (joint ? .6 : .32), v.x, v.y, v.z, 10);
    rib.quaternion.setFromUnitVectors(new V(0, 1, 0), path.getTangentAt(t));
  }
}
export function seal(p, x, y, z, angle, length = .32) {
  const g = group(p, x, y, z), random = rng(744);
  g.rotation.z = angle;
  for (const s of [-1, 1]) {
    const paper = group(g);
    paper.rotation.z = s * .113;
    paper.rotation.x = s < 0 ? -.09 : -.16;
    const h = length * (s < 0 ? .78 : 1);
    cut(paper, M.parchment, [[-.033, 0], [.033, 0], [.035, -h], [.012, -h + .012], [-.015, -h - .012], [-.031, -h + .007]], .004, 0);
    for (let i = .056; i < h - .02; i += .011) {
      box(paper, i < .07 ? M.red : M.leather, .04 * (.36 + random() * .78), .003, .002, random() * .009, -i, .005);
    }
  }
  ball(g, M.red, .066, .059, .022, 0, 0, .023, 14);
  ring(g, M.red, .043, .01, 0, 0, .043, 16);
  crest(g, 0, 0, .049, .03);
}
// Rebuild the cloth with the same folds along its hem and braid. Two
// independent edge curves give the cape a wind-swept, torn silhouette.
export function cloth(parent, cape) {
  const g = group(parent, 0, cape ? 2.32 : 1.552, cape ? -.18 : .261);
  g.userData.dynamic = true;
  const rand = rng(cape ? 119 : 831);
  const cols = cape ? 60 : 34, rows = 17;
  const ends = Array.from({ length: cols + 1 }, (_, i) => {
    const u = i / cols;
    return (cape ? 2.089 : .89) - .068 * rand() - (i % 11 === 7 ? .104 : 0)
      - (cape ? .61 * u ** 2 : .184 * u) + .048 * Math.sin(u * 10);
  });
  const point = (i, t, f = 0) => {
    const u = i / cols, a = (u - .5) * 2, len = ends[i] * t;
    const wave = Math.sin(17 * u + 1.7 * t) * .043 + Math.sin(38 * u - 2.4 * t) * .018 + Math.sin(8 * u + .3) * .037;
    if (cape)
      return new V(a * (.391 + .141 * t) + .29 * t * t, -len, -.128 - .466 * t + .164 * a * a + wave * 2.07 - f);
    return new V(a * (.13 + .028 * t) + t * .046, -len, .019 + t * .1 - a * a * .024 + wave * (.42 + t * .42) + f);
  };
  const pos = [], ix = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const q = point(i, j / rows);
      pos.push(q.x, q.y, q.z);
      const k = j * (cols + 1) + i;
      if (j && i)
        ix.push(k - cols - 2, k - 1, k, k, k - cols - 1, k - cols - 2);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const fabric = M.red.clone();
  fabric.side = T.DoubleSide;
  if (cape)
    fabric.color.setHex(0x431d1b);
  mesh(g, geo, fabric);
  for (const i of [1, 3, cols - 1, cols - 3]) {
    const pts = Array.from({ length: rows + 1 }, (_, j) => point(i, j / rows, .003));
    tube(g, M.leather, pts, i === 1 || i === cols - 1 ? .005 : .002, rows, 4);
  }
  if (!cape) {
    for (let j = 0; j < 3; j++) {
      const pts = [];
      for (let i = 2; i <= cols - 2; i++)
        pts.push(point(i, .72 + .015 * j, .008));
      tube(g, M.brass, pts, .003, cols, 4);
    }
  }
  return g;
}
