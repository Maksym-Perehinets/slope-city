import * as T from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ---------- bake static meshes into one mesh per material ---------- */

const ATTRS = ['position', 'normal', 'uv'] as const;

/** Copy of `g` with only position, normal and uv (an empty uv when missing), so all parts merge. */
const clean = (g: T.BufferGeometry): T.BufferGeometry => {
  const o = new T.BufferGeometry();
  ATTRS.forEach((a) => {
    if (g.attributes[a]) o.setAttribute(a, g.attributes[a]);
  });
  if (!o.attributes.uv)
    o.setAttribute(
      'uv',
      new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
    );
  return o;
};

/** Vertices [st, st + ct) of a non-indexed geometry. */
const slice = (g: T.BufferGeometry, st: number, ct: number): T.BufferGeometry => {
  const o = new T.BufferGeometry();
  for (const a of ATTRS) {
    const at = g.attributes[a] as T.BufferAttribute | undefined;
    if (!at) continue;
    const arr = at.array as Float32Array;
    o.setAttribute(
      a,
      new T.BufferAttribute(arr.slice(st * at.itemSize, (st + ct) * at.itemSize), at.itemSize),
    );
  }
  return o;
};

interface Batch {
  m: T.Material;
  lay: T.Object3D | null;
  list: T.BufferGeometry[];
}

/**
 * Merge every static mesh under `root` into one mesh per material (and per layer group).
 * Objects with `userData.keep` (or under one) stay as they are. A group with `userData.layer`
 * collects its baked meshes in `userData.baked`, so the cutaway can hide them.
 * Returns the number of merged parts.
 */
export const bake = (root: T.Object3D): number => {
  root.updateMatrixWorld(true);
  const B = new Map<string, Batch>(),
    kill: T.Object3D[] = [];
  root.traverse((obj) => {
    const o = obj as T.Mesh & { isInstancedMesh?: boolean };
    if (!o.isMesh || o.isInstancedMesh) return;
    let lay: T.Object3D | null = null;
    for (let p: T.Object3D | null = o; p; p = p.parent) {
      if (p.userData && p.userData.keep) return;
      if (!lay && p.userData && p.userData.layer) lay = p;
    }
    kill.push(o);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    if (!g.attributes.normal) g.computeVertexNormals();
    const put = (gg: T.BufferGeometry, m: T.Material) => {
      const key = (lay ? lay.uuid : '') + '|' + m.uuid;
      let b = B.get(key);
      if (!b) B.set(key, (b = { m, lay, list: [] }));
      b.list.push(clean(gg));
    };
    const mat = o.material;
    if (Array.isArray(mat)) {
      g.groups.forEach((gr) => put(slice(g, gr.start, gr.count), mat[gr.materialIndex ?? 0]));
    } else put(g, mat);
  });
  kill.forEach((o) => o.parent && o.parent.remove(o));
  let n = 0;
  B.forEach(({ m, lay, list }) => {
    const g = BufferGeometryUtils.mergeBufferGeometries(list);
    if (!g) return;
    const mm = new T.Mesh(g, m);
    mm.castShadow = !m.userData.noShadow;
    mm.receiveShadow = true;
    root.add(mm);
    if (lay) (lay.userData.baked || (lay.userData.baked = [])).push(mm);
    n += list.length;
  });
  return n;
};
