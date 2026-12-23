import * as T from 'three';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ATTRS = ['position', 'normal', 'uv'] as const;

/** Make a writable, non-indexed copy of the attributes used by the town shaders. */
const prepare = (g: T.BufferGeometry): T.BufferGeometry => {
  const o = new T.BufferGeometry();
  for (const name of ATTRS) {
    const at = g.attributes[name];
    if (!at) continue;
    // Three r128 needs tightly packed data before expanding the index or merging.
    o.setAttribute(name, g.index && at instanceof T.BufferAttribute ? at : at.clone());
  }
  if (!o.attributes.uv)
    o.setAttribute(
      'uv',
      new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
    );
  return g.index ? o.setIndex(g.index).toNonIndexed() : o;
};

function layout(g: T.BufferGeometry): string {
  return ATTRS.map((name) => {
    const { array, itemSize, normalized } = g.attributes[name];
    return array.constructor.name + ':' + itemSize + ':' + normalized;
  }).join('|');
}

type AttributeArray = ArrayLike<number> & { slice(start: number, end: number): ArrayLike<number> };

/** Vertices [st, st + ct) of a non-indexed geometry. */
const slice = (g: T.BufferGeometry, st: number, ct: number): T.BufferGeometry => {
  const o = new T.BufferGeometry();
  for (const a of ATTRS) {
    const at = g.attributes[a];
    const arr = at.array as AttributeArray;
    o.setAttribute(
      a,
      new T.BufferAttribute(
        arr.slice(st * at.itemSize, (st + ct) * at.itemSize),
        at.itemSize,
        at.normalized,
      ),
    );
  }
  return o;
};

interface Batch {
  m: T.Material;
  lay: T.Object3D | null;
  mask: number;
  list: T.BufferGeometry[];
}

/**
 * Merge compatible static meshes under `root` by material and layer.
 * Objects with `userData.keep` (or under one) stay as they are. A group with `userData.layer`
 * collects its baked meshes in `userData.baked`, so the cutaway can hide them.
 * Emptied groups leave the tree but keep their place in the world. `root` must stand still.
 * Returns the number of merged parts.
 */
export const bake = (root: T.Object3D): number => {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const transform = new T.Matrix4();
  const batches = new Map<string, Batch>();
  const originals: T.Object3D[] = [];
  root.traverse((obj) => {
    const o = obj as T.Mesh & { isInstancedMesh?: boolean };
    if (!o.isMesh || o.isInstancedMesh) return;
    let lay: T.Object3D | null = null;
    for (let p: T.Object3D | null = o; p; p = p.parent) {
      if (p.userData && p.userData.keep) return;
      if (!lay && p.userData && p.userData.layer) lay = p;
    }
    originals.push(o);
    const g = prepare(o.geometry);
    g.applyMatrix4(transform.multiplyMatrices(inverse, o.matrixWorld));
    if (!g.attributes.normal) g.computeVertexNormals();
    const mask = o.layers.mask;
    const keyPrefix = [lay?.uuid, mask, layout(g)].join('|') + '|';
    const put = (gg: T.BufferGeometry, m: T.Material) => {
      const key = keyPrefix + m.uuid;
      let b = batches.get(key);
      if (!b) batches.set(key, (b = { m, lay, mask, list: [] }));
      b.list.push(gg);
    };
    const mat = o.material;
    if (Array.isArray(mat)) {
      o.geometry.groups.forEach((gr) =>
        put(slice(g, gr.start, gr.count), mat[gr.materialIndex ?? 0]),
      );
    } else put(g, mat);
  });
  const ready: { mesh: T.Mesh; lay: T.Object3D | null }[] = [];
  let n = 0;
  batches.forEach(({ m, lay, mask, list }) => {
    const merged = BufferGeometryUtils.mergeBufferGeometries(list);
    // If Three rejects a batch, keep every transformed part in its cutaway layer.
    for (const geometry of merged ? [merged] : list) {
      const mesh = new T.Mesh(geometry, m);
      mesh.layers.mask = mask;
      mesh.castShadow = !m.userData.noShadow;
      mesh.receiveShadow = true;
      ready.push({ mesh, lay });
    }
    if (merged) n += list.length;
  });
  for (const o of originals) {
    // Take the emptied groups out too. Three would visit them in every frame.
    // Only groups: a lantern hangs on its light, which has to stay.
    let parent = o.parent;
    parent?.remove(o);
    while (parent instanceof T.Group && parent !== root && !parent.children.length) {
      const empty = parent;
      parent = empty.parent;
      parent?.remove(empty);
    }
  }
  // Nothing baked moves, so its place needs no update in every frame.
  root.matrixAutoUpdate = false;
  for (const { mesh, lay } of ready) {
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    if (lay) (lay.userData.baked ??= []).push(mesh);
  }
  return n;
};
