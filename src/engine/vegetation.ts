import * as T from 'three';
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
  modelId?: string;
}

export interface TreeOpts {
  c?: { leaf?: string };
  snow?: boolean;
  sink?: number;
  noShadow?: boolean;
}

/* ---------- instanced vegetation and rocks ---------- */
export const flat = (c) => ph({ color: c, flatShading: true });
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
  const P: { geo: T.BufferGeometry; mat: T.Material; mtx: T.Matrix4 }[] = [];
  const add2 = (geo: T.BufferGeometry, mat: T.Material, mtx?: T.Matrix4) =>
    P.push({ geo, mat, mtx: mtx || new T.Matrix4() });
  const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0) =>
    new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)),
      new T.Vector3(sx, sy, sz),
    );
  const c: { leaf?: string } = o.c || {};
  if (kind === 'pine') {
    add2(
      new T.CylinderGeometry(0.18, 0.32, 4, 6),
      ph({ map: tex('bark', '#4a3424') }),
      M4(0, 2, 0),
    );
    [
      [3.4, 4, 3],
      [2.8, 3.6, 5.2],
      [2.1, 3.2, 7.2],
      [1.3, 2.8, 9],
    ].forEach(([r, h, y]) => {
      add2(new T.ConeGeometry(r, h, 7), flat(c.leaf || '#2c4030'), M4(0, y, 0));
      if (o.snow)
        add2(new T.ConeGeometry(r * 0.8, h * 0.45, 7), flat('#e8eef8'), M4(0, y + h * 0.32, 0));
    });
  } else if (kind === 'rock') {
    add2(new T.DodecahedronGeometry(1, 0), flat(c.leaf || '#6e665c'), M4(0, 0, 0));
  } else if (kind === 'shrub') {
    add2(new T.IcosahedronGeometry(0.8, 0), flat(c.leaf || '#6a6a3a'), M4(0, 0.4, 0, 1, 0.7, 1));
  } else if (kind === 'stump') {
    add2(
      new T.CylinderGeometry(0.35, 0.45, 0.7, 7),
      ph({ map: tex('bark', '#5a4a3a') }),
      M4(0, 0.35, 0),
    );
  }
  const count = list.filter((t) => !t.modelId).length;
  P.forEach((pt, part) => {
    const im = new T.InstancedMesh(pt.geo, pt.mat, count),
      m = new T.Matrix4();
    let index = 0;
    list.forEach((t) => {
      const y = (t.y !== undefined ? t.y : H(t.x, t.z)) - (o.sink ?? 0.15),
        s = t.s || 1;
      m.compose(
        new T.Vector3(t.x, y, t.z),
        new T.Quaternion().setFromEuler(new T.Euler(t.rx || 0, t.ry ?? R() * 6.28, t.rz || 0)),
        new T.Vector3(s * (t.sx || 1), s * (t.sy || 1), s * (t.sz || 1)),
      );
      // Keep every part's seeded yaw, using the first draw for the whole authored tree.
      if (t.modelId) {
        if (part === 0) {
          const tree = model(t.modelId);
          tree.name = t.modelId;
          m.decompose(tree.position, tree.quaternion, tree.scale);
          root.add(tree);
        }
        return;
      }
      im.setMatrixAt(index++, m.multiply(pt.mtx));
    });
    im.castShadow = !o.noShadow && !pt.mat.alphaTest;
    im.receiveShadow = true;
    im.userData.keep = 1;
    root.add(im);
  });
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
