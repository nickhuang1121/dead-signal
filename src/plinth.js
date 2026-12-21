import * as THREE from '../vendor/three.module.min.js';
import { M, V, ball, box, cyl, group, mesh, ring, rng, rod, tube } from './kit.js';
const tau = Math.PI * 2;
// Turn the stepped casing on a lathe. Each bevel gets its own normal and UVs
// are proportional to the metal's surface distance, including the narrow lips.
function turn(root, material, profile) {
  const positions = [], uv = [], index = [];
  const segments = 96;
  for (let i = 1; i < profile.length; i++) {
    const [r, y] = profile[i - 1], [r1, y1] = profile[i];
    for (let j = 0; j <= segments; j++) {
      const angle = tau * j / segments, s = Math.sin(angle), c = Math.cos(angle);
      const n = positions.length / 3;
      positions.push(s * r, y, c * r, s * r1, y1, c * r1);
      uv.push(angle * r, 0, angle * r, Math.hypot(r1 - r, y1 - y));
      if (j)
        index.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  mesh(root, g, material);
}
function drum(root) {
  cyl(root, M.black, 1.415, 1.425, .233, 0, -.1335, 0, 96);
  turn(root, M.iron, [
    [1.42, -.25], [1.465, -.244], [1.496, -.225], [1.498, -.215],
    [1.491, -.195], [1.455, -.164], [1.413, -.16],
  ]);
  turn(root, M.iron, [[1.496, -.221], [1.5, -.217], [1.5, -.209], [1.494, -.205]]);
  turn(root, M.steel, [[1.458, -.169], [1.46, -.164], [1.45, -.153], [1.412, -.153]]);
  turn(root, M.iron, [[1.412, -.073], [1.454, -.069], [1.474, -.052], [1.471, -.033], [1.437, -.011], [1.429, -.003], [1.32, -.003], [1.306, -.017]]);
  turn(root, M.iron, [[1.419, -.151], [1.432, -.15], [1.432, -.144], [1.419, -.141]]);
  turn(root, M.iron, [[1.417, -.086], [1.429, -.082], [1.429, -.075], [1.418, -.072]]);
  turn(root, M.iron, [[1.47, -.058], [1.478, -.053], [1.478, -.043], [1.474, -.039], [1.468, -.039]]);
  turn(root, M.steel, [[1.421, -.003], [1.418, -.001], [1.41, -.001], [1.407, -.003]]);
  turn(root, M.iron, [[1.34, -.003], [1.337, -.001], [1.324, -.001], [1.321, -.003]]);
  for (let i = 0; i < 72; i++) {
    const sector = group(root);
    sector.rotation.y = i * tau / 72;
    // Radial drain holes interspersed with recessed fasteners.
    if (i % 3 === 0) {
      cyl(sector, M.black, .027, .027, .004, 0, -.002, 1.373, 12);
      cyl(sector, M.steel, .018, .022, .009, 0, .002, 1.373, 6);
      box(sector, M.black, .02, .002, .004, 0, .006, 1.373).rotation.y = i * .85;
    }
    else {
      for (const side of [-1, 1]) {
        box(sector, M.black, .014, .002, .052, side * .012, -.003, 1.373).rotation.y = -.42;
      }
    }
    const rib = group(sector, 0, -.113, 1.417);
    if (i % 3 === 0) {
      box(rib, M.steel, .076, .094, .035, 0, 0, .012, .007);
      box(rib, M.black, .045, .052, .008, 0, 0, .029);
      cyl(rib, M.iron, .019, .023, .013, 0, 0, .037, 8).rotation.x = Math.PI / 2;
    }
    else {
      for (const s of [-1, 1]) {
        box(rib, M.steel, .066, .012, .013, s * .026, 0, .006).rotation.z = -s * .62;
        box(rib, M.iron, .066, .012, .013, s * .026, 0, .005).rotation.z = s * .62;
      }
    }
  }
}
// Clip the armour plates to the drum so the flagstones meet the outer ring.
function plate(root, material, x0, z0, x1, z1) {
  let shape = Array.from({ length: 96 }, (_, i) => [1.304 * Math.sin(tau * i / 96), 1.304 * Math.cos(tau * i / 96)]);
  for (const bound of [(x) => x - x0, (x) => x1 - x, (_, z) => z - z0, (_, z) => z1 - z]) {
    const cropped = [];
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length];
      const a = bound(...p), b = bound(...q);
      if (a >= 0)
        cropped.push(p);
      if (a * b < 0) {
        const t = a / (a - b);
        cropped.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    shape = cropped;
  }
  if (shape.length < 3)
    return;
  const verts = [], uv = [], indices = [];
  const n = shape.length;
  shape.forEach(([x, z], i) => {
    const a = shape[(i + n - 1) % n], b = shape[(i + 1) % n];
    const sa = Math.hypot(x - a[0], z - a[1]), sb = Math.hypot(x - b[0], z - b[1]);
    const dx1 = (z - a[1]) / sa, dz1 = (a[0] - x) / sa;
    const dx2 = (b[1] - z) / sb, dz2 = (x - b[0]) / sb;
    const inset = .009 / (1 + dx1 * dx2 + dz1 * dz2);
    const u = x + (dx1 + dx2) * inset, v = z + (dz1 + dz2) * inset;
    verts.push(x, -.021, z, u, 0, v, u, 0, v);
    uv.push(x, z, u, v, u, v);
    const k = 3 * i, j = 3 * ((i + 1) % n);
    indices.push(k, j, j + 1, k, j + 1, k + 1);
    if (i >= 2)
      indices.push(2, k - 1, k + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(root, g, material);
}
function decking(root) {
  plate(root, M.steel, -.77, -.675, .77, .49);
  for (const [z0, z1] of [[.503, 1.4], [-1.4, -.688]]) {
    const cut = z0 > 0 ? -.25 : .29;
    plate(root, M.stone, -1.4, z0, cut - .006, z1);
    plate(root, M.steel, cut + .006, z0, 1.4, z1);
  }
  for (const s of [-1, 1]) {
    plate(root, M.iron, s > 0 ? 1.073 : -1.4, -.675, s > 0 ? 1.4 : -1.073, .49);
    for (let i = 0; i < 22; i++) {
      box(root, M.steel, .275, .018, .022, s * .922, -.01, -.652 + i * .0535);
    }
    for (const x of [.8, .913, 1.044])
      box(root, M.iron, .02, .015, 1.164, s * x, -.0055, -.092);
    for (const x of [.719, 1.12])
      for (const z of [-.594, .414]) {
        cyl(root, M.black, .034, .034, .003, s * x, 0, z, 12);
        cyl(root, M.iron, .024, .028, .01, s * x, .004, z, 6);
        cyl(root, M.steel, .011, .011, .011, s * x, .004, z, 8);
      }
  }
}
// A small jawless reliquary skull. The orbital cavities and nose are carved
// from one continuous surface so the silhouette works from either side.
function relicGeometry() {
  const ellipsoid = (x, y, z, a, b, c) => (Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)) - 1) * Math.min(a, b, c);
  const union = (a, b, k = .11) => Math.min(a, b) - Math.max(k - Math.abs(a - b), 0) ** 2 / (4 * k);
  function distance(x, y, z) {
    const lateral=x;
    x = Math.abs(x);
    let d = ellipsoid(x, y - .3, z + .16, .743, .739, 1.014);
    d = union(d, ellipsoid(x, y + .07, z - .42, .631, .547, .408));
    d = union(d, ellipsoid(x - .35, y - .15 + .22 * x, z - .72, .4, .15, .18));
    d = union(d, ellipsoid(x - .54, y + .32 - .05 * x, z - .52, .205, .173, .29));
    d = union(d, ellipsoid(x, y + .54, z - .68, .387, .348, .279));
    d = union(d, ellipsoid(x, y + .12, z - .85, .126, .38, .17));
    const orbit = ellipsoid(x - .369, y + .038 + .205 * x, z - .814, .227, .19, .39);
    const nose = ellipsoid(x - .042, y + .409, z - .935, .097, .212, .266);
    // Part of the frontal bone has collapsed along a jagged fracture.
    const fracture = Math.max(Math.abs(lateral + .17 + y*.18 + .023*Math.sin(23*y))-.04,.24-y,.363-z);
    const hole = ellipsoid(lateral+.332,y-.655,z-.52,.184,.172,.198);
    const rough = .016*Math.sin(36*lateral+24*z)*Math.cos(43*y+38*lateral);
    return -union(-d, Math.min(orbit, nose, hole, fracture), .034)+rough;
  }
  // Surface nets, one smoothed vertex per crossing cell.
  const n = 43, step = 2.6 / (n - 1), strides = [1, n, n * n];
  const field = new Float32Array(n ** 3), ids = new Uint32Array(n ** 3);
  const vertices = [], uv = [], indices = [];
  const coord = (i) => i * step - 1.3;
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        field[x + n * (y + n * z)] = distance(coord(x), coord(y), coord(z));
      }
  const corners = [0, 1, n, n + 1, n * n, n * n + 1, n * n + n, n * n + n + 1];
  for (let z = 0; z < n - 1; z++)
    for (let y = 0; y < n - 1; y++)
      for (let x = 0; x < n - 1; x++) {
        const p = x + n * (y + n * z);
        let mask = 0;
        for (let i = 0; i < 8; i++)
          if (field[p + corners[i]] < 0)
            mask |= 1 << i;
        if (mask === 0 || mask === 255)
          continue;
        const center = [0, 0, 0];
        let count = 0;
        for (let i = 0; i < 8; i++)
          for (let axis = 0; axis < 3; axis++) {
            if (i & (1 << axis))
              continue;
            const a = field[p + corners[i]], b = field[p + corners[i] + strides[axis]];
            if ((a < 0) === (b < 0))
              continue;
            for (let j = 0; j < 3; j++)
              center[j] += (i >> j) & 1;
            center[axis] += a / (a - b);
            count++;
          }
        ids[p] = vertices.length / 3;
        const u = coord(x + center[0] / count), v = coord(y + center[1] / count), w = coord(z + center[2] / count);
        vertices.push(u, v, w);
        uv.push(.23 * (u + w * .6), .23 * (v - w * .3));
        for (let axis = 0; axis < 3; axis++) {
          if ((field[p] < 0) === (field[p + strides[axis]] < 0))
            continue;
          const j = strides[(axis + 1) % 3], k = strides[(axis + 2) % 3];
          const a = ids[p], b = ids[p - j], c = ids[p - j - k], d = ids[p - k];
          if (field[p] < 0)
            indices.push(a, b, c, a, c, d);
          else
            indices.push(a, d, c, a, c, b);
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function relic(root) {
  const skull = group(root, -.83, .071, .662);
  skull.rotation.set(-.64, .024, -.62, 'YXZ');
  skull.scale.set(.117,.145,.125);
  const bone=M.stone.clone();
  bone.color.setHex(0x887962);
  bone.roughness=.96;
  ball(skull,M.black,.13,.121,.115,-.332,.57,.412);
  mesh(skull, relicGeometry(), bone);
  for (const s of [-1, 1]) {
    ball(skull, M.black, .208, .166, .132, s * .364, -.112, .576);
  }
  ball(skull, M.black, .116, .176, .103, 0, -.414, .779);
  for (let i = -3; i <= 3; i++) {
    if (i === -2)
      continue;
    const tooth = group(skull);
    tooth.rotation.y = i * .185;
    box(tooth, bone, .111, i === 1 ? .121 : .18, .132, 0, -.87, .77, .027);
  }
}
// All fixed contacts and hairline fractures share a single transparent decal.
function contacts(root) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  c.translate(256, 256);
  c.scale(512 / 2.64, 512 / 2.64);
  const shade = (x, z, rx, rz, opacity, rotation = 0) => {
    c.save();
    c.translate(x, z);
    c.rotate(rotation);
    c.scale(rx, rz);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(0,0,0,' + opacity + ')');
    gradient.addColorStop(.48, 'rgba(0,0,0,' + opacity * .72 + ')');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  const crack = (line, width) => {
    c.beginPath();
    for (const [x, z] of line)
      c.lineTo(x, z);
    c.strokeStyle = 'rgba(5,2,0,.84)';
    c.lineWidth = width;
    c.stroke();
  };
  crack([[.52, .5], [.47, .58], [.5, .65], [.45, .69], [.44, .76], [.38, .77], [.304, .92], [.271, .933], [.19, 1.12], [.26, 1.23], [.23, 1.28]], .013);
  crack([[.302, .921], [.207, .893], [.181, .915], [.12, .9], [.023, .953]], .008);
  crack([[.44, .76], [.53, .782], [.556, .839], [.608, .844], [.633, .89]], .006);
  crack([[-.32, -.68], [-.277, -.789], [-.32, -.85], [-.308, -.9], [-.418, -1.015], [-.436, -1.131], [-.497, -1.207]], .011);
  shade(0, 0, 1.25, 1.14, .6);
  for (const [x, z, yaw] of [[.34, -.053, .21], [-.37, .224, -.19]]) {
    shade(x, z, .39, .51, .81, -yaw);
    shade(x, z, .26, .41, 1, -yaw);
  }
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  mesh(root, new THREE.PlaneGeometry(2.64, 2.64), material, 0, .0006, 0).rotation.x = -Math.PI * .5;
  return shade;
}
function votives(root, shade, random) {
  const candles = [];
  for (const [x, z, r, h] of [[.904, .588, .048, .266], [.787, .576, .039, .178], [.866, .691, .046, .085], [.973, .661, .031, .139], [.74, .69, .028, .052]]) {
    shade(x, z, r * 2.8, r * 2.45, .91);
    cyl(root, M.wax, r * .953, r, h, x, h / 2, z, 14);
    ball(root, M.wax, r * 1.48, .016, r * 1.36, x, .008, z, 10);
    ring(root, M.wax, r * .794, .008, x, h, z, 14).rotation.x = Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const a = tau * (i + random() * .55) / 7, span = .004 + random() * .007;
      const u = x + Math.cos(a) * r * .961, v = z + Math.sin(a) * r * .961;
      const drop = h * (.03 + random() ** 2 * .8);
      cyl(root, M.wax, span * 1.2, span * .64, drop, u, h - drop / 2, v, 6);
      ball(root, M.wax, span, .011, span, u, h - drop, v, 6);
      if (i % 2 === 0)
        ball(root, M.wax, span * 2, .009, span * 2, u, .005, v, 6);
    }
    cyl(root, M.black, .003, .004, .023, x, h + .011, z, 5);
    if (h < .068)
      continue;
    const origin = new V(x, h + .032, z);
    candles.push(origin);
    const flame = new THREE.SphereGeometry(1, 10, 8);
    const p = flame.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) * .5 + .5, width = (1 - t * .85) * .021;
      p.setXYZ(i, p.getX(i) * width + t * t * .011, t * .068 - .019, p.getZ(i) * width);
    }
    flame.computeVertexNormals();
    mesh(root, flame, M.flame, ...origin.toArray());
  }
  return candles;
}
function remnants(root, shade, random) {
  // Severed armoured leads, spent cartridges, spall from the deck.
  tube(root, M.black, [[-1.03, .016, -.518], [-.703, .033, -.678], [-.391, .056, -.72], [-.14, .032, -.93], [.22, .021, -1.14]], .032, 24, 9);
  tube(root, M.leather, [[-1.031, .021, -.516], [-.736, .02, -.774], [-.354, .07, -.703], [.048, .026, -.888], [.25, .014, -1.015]], .013, 22, 6);
  for (const [x, z] of [[-1.031, -.516], [.22, -1.14]]) {
    const plug = group(root, x, .033, z);
    plug.rotation.z = 1.035;
    plug.rotation.y = .45;
    cyl(plug, M.iron, .061, .057, .097, 0, 0, 0, 8);
    cyl(plug, M.brass, .053, .053, .106, 0, 0, 0, 10);
    cyl(plug, M.black, .037, .037, .11, 0, 0, 0, 10);
    shade(x, z, .14, .108, .9);
  }
  for (const [x, z, yaw] of [[.059, .7, 1.28], [.31, .386, -.8], [-.173, .804, 2.47], [.542, .908, 2.05],
    [-.547, .953, -1.2], [.628, .041, .63], [.201, -.627, -1.47], [-.587, -.94, -1.031], [-.08, -.638, .283]]) {
    const shell = group(root, x, .017, z);
    shell.rotation.set(Math.PI / 2, yaw, 0, 'YXZ');
    cyl(shell, M.brass, .015, .017, .086, 0, 0, 0, 10);
    cyl(shell, M.brass, .018, .018, .007, 0, -.046, 0, 10);
    cyl(shell, M.black, .011, .006, .094, 0, -.003, 0, 10);
    shade(x, z, .042, .087, .94, -yaw);
  }
  // Collapsed duct with a bent stiffener, displaced deck slabs and wiring.
  const duct=group(root,-.921,.051,.387);
  duct.rotation.set(-.18,-.29,-.09);
  box(duct,M.iron,.42,.116,.17,0,0,0,.017);
  box(duct,M.black,.381,.094,.017,0,.005,.085);
  for(let i=0;i<8;i++) {
    const x=.046*i-.17;
    const shroud=box(duct,i===6?M.rust:M.steel,.017,.097,.031,x,0,.085);
    shroud.rotation.z=.07+random()*.37;
  }
  tube(duct,M.steel,[[-.18,.061,.055],[-.016,.093,.042],[.094,.086,.092],[.163,.054,.114]],.012,12);
  tube(root,M.black,[[-1.129,.045,.393],[-1.141,.023,.532],[-.994,.035,.717],[-.878,.021,.832],[-.733,.014,.91]],.014,20);
  for(const [x,z,angle,r] of [[-.94,.609,-.36,.096],[-.712,.642,.25,.084],[-.735,.8,.6,.071],[.294,.977,.23,.065],[.51,-.874,-.32,.166]]) {
    const slab=group(root,x,r*.34,z);
    slab.rotation.set(.39,angle,.24);
    box(slab,M.stone,r*2,r*.71,r*1.37,0,0,0,.011);
    box(slab,M.iron,r*1.8,r*.25,r*1.38,0,r*.26,0,.005);
    shade(x,z,r*2.1,r*1.74,.95);
  }
  const chip = new THREE.DodecahedronGeometry(1);
  for (const [x, z, r, n] of [[-.841, .652, .348, 132], [.313, .918, .29, 66], [.771, -.781, .216, 22], [-.197, -1.034, .198, 16]]) {
    for (let i = 0; i < n; i++) {
      const u = x + (random() - .5) * 2 * r, v = z + (random() - .5) * 2 * r;
      if (Math.hypot(u, v) > 1.238 || (u > .65 && v > .52))
        continue;
      const size = .007 + random() ** 3.5 * (u<-.58?.069:.047);
      const splinter = mesh(root, chip, [M.iron, M.stone, M.stone, M.iron][i % 4], u, size * .235, v);
      splinter.scale.set(size * 1.23, size * .66, size * .7);
      splinter.rotation.set(.7 * random(), tau * random(), .55 * random());
      shade(u, v, size * 1.91, size * 1.91, .87);
    }
  }
}
export function createPlinth() {
  const root = group(null), random = rng(596);
  root.name = 'Reliquary plinth';
  drum(root);
  decking(root);
  const shade = contacts(root);
  shade(-.83, .662, .23, .242, .98);
  relic(root);
  remnants(root, shade, random);
  const candles = votives(root, shade, random);
  return { root, candles };
}
