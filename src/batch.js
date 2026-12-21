import * as T from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
const colors = new Map();
const tinted = (material) => {
  if (!colors.has(material)) {
    const clone = material.clone();
    clone.vertexColors = true;
    colors.set(material, clone);
  }
  return colors.get(material);
};
// Low-frequency, object-space contact shading. The field moves with a model
// and costs no render targets or screen-space passes at runtime.
function occlusion(root) {
  const N = 112, N2 = N * N, k = 30;
  const grid = new Float32Array(N ** 3), tmp = grid.slice();
  const offset = new T.Vector3(N / 2, 4, N / 2);
  const p = new T.Vector3(), a = p.clone(), b = p.clone(), c = p.clone(), delta = p.clone();
  const m = new T.Matrix4().copy(root.matrixWorld).invert();
  root.traverse(obj => {
    if (!(obj instanceof T.Mesh) || !obj.material.userData?.worn)
      return;
    const g = obj.geometry, pos = g.attributes.position;
    const mat = m.clone().multiply(obj.matrixWorld);
    const at = (v, i) => v.fromBufferAttribute(pos, g.index ? g.index.getX(i) : i)
      .applyMatrix4(mat).multiplyScalar(k).add(offset);
    for (let i = 0, len = g.index?.count ?? pos.count; i < len; i += 3) {
      at(a, i);
      at(b, i + 1);
      at(c, i + 2);
      const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), c.distanceTo(b)) * .69));
      delta.copy(c).sub(b).divideScalar(steps);
      for (let u = 0; u <= steps; u++) {
        p.lerpVectors(a, b, u / steps);
        for (let j = 0; j <= u; j++) {
          if (p.x >= 0 && p.x < N && p.y >= 0 && p.y < N && p.z >= 0 && p.z < N)
            grid[(p.x | 0) + N * (p.y | 0) + N2 * (p.z | 0)] = 1;
          p.add(delta);
        }
      }
    }
  });
  let field = grid, scratch = tmp;
  for (const d of [1, N, N2, 1, N, N2]) {
    for (let i = d * 2; i < field.length - d * 2; i++) {
      scratch[i] = (field[i - 2 * d] + 2 * field[i - d] + 3 * field[i] + 2 * field[i + d] + field[i + 2 * d]) / 9;
    }
    const temp = field;
    field = scratch;
    scratch = temp;
  }
  const lookup = (p) => field[Math.floor(p.x) + N * Math.floor(p.y) + N2 * Math.floor(p.z)] || 0;
  return (v, normal) => {
    p.copy(v).multiplyScalar(k).add(offset).addScaledVector(normal, 1.85);
    const f = lookup(p) * .86 + lookup(p.addScaledVector(normal, 2.65)) * .77;
    return Math.max(.23, 1.13 - f);
  };
}
const X = new T.Vector3(), Y = X.clone(), Z = X.clone(), A = X.clone(), B = X.clone(), C = X.clone();
function prepare({ g, transform }, worn, toRoot, ao) {
  const geo = g.index ? g.toNonIndexed() : g.clone();
  for (const attr in geo.attributes)
    if (!['uv', 'normal', 'position'].includes(attr))
      geo.deleteAttribute(attr);
  geo.applyMatrix4(transform);
  const pos = geo.attributes.position;
  if (transform.determinant() < 0) {
    for (const att of Object.values(geo.attributes)) {
      const a = att.array, d = att.itemSize;
      for (let i = 0; i < pos.count * d; i += d * 3) {
        for (let j = i; j < i + d; j++)
          [a[j], a[j + d]] = [a[j + d], a[j]];
      }
    }
  }
  if (!geo.attributes.normal)
    geo.computeVertexNormals();
  if (!geo.attributes.uv || worn)
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.count * 2), 2));
  if (worn) {
    const uv = geo.attributes.uv;
    const normals = geo.attributes.normal;
    const col = ao ? new T.BufferAttribute(new Float32Array(pos.count * 3), 3) : null;
    const nmat = new T.Matrix3().getNormalMatrix(toRoot);
    for (let i = 0; i < pos.count; i += 3) {
      X.fromBufferAttribute(pos, i);
      Y.fromBufferAttribute(pos, i + 1);
      Z.fromBufferAttribute(pos, i + 2);
      C.crossVectors(A.subVectors(Y, X), B.subVectors(Z, X));
      const x = Math.abs(C.x), y = Math.abs(C.y), z = Math.abs(C.z);
      const side = x > y && x > z, top = y > x && y > z;
      for (let j = i; j < i + 3; j++) {
        const q = j === i ? X : j === i + 1 ? Y : Z;
        uv.setXY(j, (side ? q.z : q.x) * 1.53, (top ? q.z : q.y) * 1.53);
        if (col && ao) {
          const n = A.fromBufferAttribute(normals, j).applyNormalMatrix(nmat);
          const v = ao(q.applyMatrix4(toRoot), n);
          col.setXYZ(j, v, v, v);
        }
      }
    }
    if (col)
      geo.setAttribute('color', col);
  }
  return geo;
}
// Retain independent articulated sections. Repeated parts share a single
// vertex buffer and draw call. Unique pieces share a draw per finish.
export function batch(root, shade = false) {
  root.updateWorldMatrix(true, true);
  const worldToRoot = root.matrixWorld.clone().invert();
  const ao = shade ? occlusion(root) : undefined;
  function bake(container) {
    const inv = container.matrixWorld.clone().invert();
    const toRoot = worldToRoot.clone().multiply(container.matrixWorld);
    const parts = new Map();
    function collect(o) {
      for (const node of [...o.children]) {
        if (node.userData.dynamic) {
          bake(node);
          continue;
        }
        if (node instanceof T.Mesh && !(node instanceof T.InstancedMesh) && !Array.isArray(node.material) &&
          !node.material.transparent && !node.userData.keep) {
          const mat = node.material, g = node.geometry;
          if (!parts.has(mat))
            parts.set(mat, new Map());
          const list = parts.get(mat);
          if (!list.has(g))
            list.set(g, []);
          list.get(g).push({ g, transform: inv.clone().multiply(node.matrixWorld) });
          node.removeFromParent();
        }
        else
          collect(node);
      }
    }
    collect(container);
    for (const [material, geos] of parts) {
      const worn = material.userData.worn;
      const merged = [];
      function add(obj) {
        obj.castShadow = !!worn;
        obj.receiveShadow = !!worn;
        container.add(obj);
      }
      for (const [g, items] of geos) {
        if (items.length >= (shade ? 32 : 14) && items.every(i => i.transform.determinant() > 0)) {
          const s = new T.Vector3().setFromMatrixScale(items[0].transform);
          const uvScale = Math.min(2, Math.max(.12, (s.x + s.y + s.z) * .5));
          let geo = g;
          if (worn && g.attributes.uv) {
            geo = g.clone();
            const uv = geo.attributes.uv;
            for (let j = 0; j < uv.count; j++)
              uv.setXY(j, uv.getX(j) * uvScale, uv.getY(j) * uvScale);
          }
          const instances = new T.InstancedMesh(geo, material, items.length);
          items.forEach((part, j) => instances.setMatrixAt(j, part.transform));
          add(instances);
        }
        else
          for (const part of items)
            merged.push(prepare(part, worn, toRoot, ao));
      }
      if (merged.length)
        add(new T.Mesh(merged.length === 1 ? merged[0] : mergeGeometries(merged), ao && worn ? tinted(material) : material));
    }
  }
  bake(root);
}
