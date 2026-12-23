import * as T from 'three';
import { bake } from './bake';
import { ph } from './materials';
import { model } from './model';
import { R, rr } from './random';
import { tex } from './textures';

/** A tree, bush or rock to place. `y` defaults to the ground; `s` is the scale. */
export interface TreeSpot {
  x: number;
  z: number;
  y?: number;
  s?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface TreeOpts {
  c?: { leaf?: string };
  sink?: number;
  noShadow?: boolean;
}

/* ---------- instanced vegetation and rocks ---------- */
export type PinePlacement = [kind: 'pine', x: number, z: number, scale: number];

export const flat = (c: string) => ph({ color: c, flatShading: true });
export const trees = (
  root: T.Object3D,
  kind: 'pine' | 'rock' | 'shrub' | 'stump',
  list: TreeSpot[],
  H: (x: number, z: number) => number,
  o: TreeOpts = {},
) => {
  if (!list.length) return;
  if (!root.userData.trees) root.userData.trees = [];
  if (kind === 'pine') list.forEach((t) => root.userData.trees.push([kind, t.x, t.z, t.s || 1]));
  const batches: T.InstancedMesh[] = [];
  const offset = new T.Matrix4();
  const addBatch = (geo: T.BufferGeometry, mat: T.Material) => {
    const im = new T.InstancedMesh(geo, mat, list.length);
    im.castShadow = !o.noShadow && !mat.alphaTest;
    im.receiveShadow = true;
    im.userData.keep = 1;
    root.add(im);
    batches.push(im);
  };
  const c: { leaf?: string } = o.c || {};
  if (kind === 'pine') {
    const pine = model('snow-pine');
    // Merge the nine authored parts once, then instance one mesh per material.
    bake(pine);
    for (const part of pine.children) {
      if (part instanceof T.Mesh) addBatch(part.geometry, part.material);
    }
  } else if (kind === 'rock') {
    addBatch(new T.DodecahedronGeometry(1, 0), flat(c.leaf || '#6e665c'));
  } else if (kind === 'shrub') {
    addBatch(new T.IcosahedronGeometry(0.8, 0), flat(c.leaf || '#6a6a3a'));
    offset.makeScale(1, 0.7, 1).setPosition(0, 0.4, 0);
  } else if (kind === 'stump') {
    addBatch(new T.CylinderGeometry(0.35, 0.45, 0.7, 7), ph({ map: tex('bark', '#5a4a3a') }));
    offset.makeTranslation(0, 0.35, 0);
  }
  const m = new T.Matrix4();
  list.forEach((t, i) => {
    const y = (t.y ?? H(t.x, t.z)) - (o.sink ?? 0.15),
      s = t.s || 1;
    m.compose(
      new T.Vector3(t.x, y, t.z),
      new T.Quaternion().setFromEuler(new T.Euler(t.rx || 0, t.ry ?? R() * 6.28, t.rz || 0)),
      new T.Vector3(s * (t.sx || 1), s * (t.sy || 1), s * (t.sz || 1)),
    );
    m.multiply(offset);
    for (const batch of batches) batch.setMatrixAt(i, m);
  });
  // The old pine drew eight additional yaws per trunk. Keep later scenery on the same seed.
  if (kind === 'pine') {
    for (const t of list) {
      if (t.ry === undefined) for (let i = 0; i < 8; i++) R();
    }
  }
};
/* scatter n points in a region where ok(x,z) is true */
export const scatter = (
  n: number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  ok: (x: number, z: number) => boolean,
  s0 = 0.8,
  s1 = 1.3,
  tries = 20,
): TreeSpot[] => {
  const out: TreeSpot[] = [];
  for (let i = 0; i < n * tries && out.length < n; i++) {
    const x = rr(x0, x1),
      z = rr(z0, z1);
    if (!ok || ok(x, z)) out.push({ x, z, s: rr(s0, s1) });
  }
  return out;
};
