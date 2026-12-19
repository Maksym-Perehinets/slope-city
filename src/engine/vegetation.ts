import * as T from 'three';
import { material, ph } from './materials';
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
  c?: { leaf?: string; moss?: string };
  snow?: boolean;
  sink?: number;
  noShadow?: boolean;
}

const PI = Math.PI;

/* ---------- instanced vegetation and rocks ---------- */
export const flat = (c) => ph({ color: c, flatShading: true });
export const trees = (
  root: T.Object3D,
  kind: string,
  list: TreeSpot[],
  H: (x: number, z: number) => number,
  o: TreeOpts = {},
) => {
  if (!list.length) return;
  if (!root.userData.trees) root.userData.trees = [];
  if (['cypress', 'pine', 'cottonwood', 'dead', 'saguaro', 'joshua'].includes(kind))
    list.forEach((t) => root.userData.trees.push([kind, t.x, t.z, t.s || 1]));
  const P: { geo: T.BufferGeometry; mat: T.Material; mtx: T.Matrix4 }[] = [];
  const add2 = (geo: T.BufferGeometry, mat: T.Material, mtx?: T.Matrix4) =>
    P.push({ geo, mat, mtx: mtx || new T.Matrix4() });
  const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0) =>
    new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0)),
      new T.Vector3(sx, sy, sz),
    );
  const c: { leaf?: string; moss?: string } = o.c || {};
  if (kind === 'cypress') {
    add2(
      new T.CylinderGeometry(0.28, 1.1, 10, 7),
      ph({ map: tex('bark', '#5a4a3a') }),
      M4(0, 5, 0),
    );
    add2(
      new T.CylinderGeometry(1.4, 1.6, 0.8, 6),
      ph({ map: tex('bark', '#4a3a2a') }),
      M4(0, 0.2, 0),
    );
    [
      [0, 8.6, 0, 3.8, 1.1],
      [1.2, 10.2, 0.6, 3, 1],
      [-0.8, 11.4, -0.5, 2.4, 0.9],
      [0.4, 12.4, 0.2, 1.6, 0.8],
    ].forEach(([x, y, z, r, h]) =>
      add2(new T.CylinderGeometry(r * 0.8, r, h, 7), flat(c.leaf || '#3d4a26'), M4(x, y, z)),
    );
    const mg = new T.PlaneGeometry(3.4, 4.4);
    [0, PI / 2, PI / 4].forEach((a) =>
      add2(mg, material('moss:' + (c.moss || '#8a937a')), M4(rr(-0.5, 0.5), 6.2, 0, 1, 1, 1, a)),
    );
  } else if (kind === 'pine') {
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
  } else if (kind === 'cottonwood') {
    add2(
      new T.CylinderGeometry(0.3, 0.55, 5, 7),
      ph({ map: tex('bark', '#6a5a48') }),
      M4(0, 2.5, 0),
    );
    [
      [0, 6.5, 0, 3.2],
      [1.8, 5.6, 0.8, 2.4],
      [-1.6, 5.8, -0.6, 2.5],
      [0.4, 7.8, -0.4, 2.2],
    ].forEach(([x, y, z, r]) =>
      add2(new T.IcosahedronGeometry(r, 0), flat(c.leaf || '#7a8a3a'), M4(x, y, z, 1, 0.8, 1)),
    );
  } else if (kind === 'dead') {
    add2(
      new T.CylinderGeometry(0.14, 0.4, 7, 6),
      ph({ map: tex('bark', '#5a5048') }),
      M4(0, 3.5, 0),
    );
    [
      [0.8, 5, 0, 0.9],
      [-0.7, 4, 0.3, -0.8],
      [0.2, 6, -0.6, 0.6],
    ].forEach(([x, y, z, a]) =>
      add2(
        new T.CylinderGeometry(0.05, 0.12, 2.6, 5),
        ph({ map: tex('bark', '#5a5048') }),
        M4(x, y, z, 1, 1, 1, 0, 0).multiply(new T.Matrix4().makeRotationZ(a)),
      ),
    );
  } else if (kind === 'saguaro') {
    const m = flat('#4e6a3a');
    add2(new T.CylinderGeometry(0.42, 0.48, 6, 8), m, M4(0, 3, 0));
    add2(new T.SphereGeometry(0.42, 8, 4, 0, PI * 2, 0, PI / 2), m, M4(0, 6, 0));
    [
      [-1, 1],
      [1, -1],
    ].forEach(([v], i) => {
      add2(
        new T.CylinderGeometry(0.3, 0.3, 1.2, 8),
        m,
        M4(v * 0.75, 2.6 + i * 0.8, 0).multiply(new T.Matrix4().makeRotationZ(PI / 2)),
      );
      add2(new T.CylinderGeometry(0.3, 0.3, 2, 8), m, M4(v * 1.3, 3.6 + i * 0.8, 0));
      add2(new T.SphereGeometry(0.3, 8, 4, 0, PI * 2, 0, PI / 2), m, M4(v * 1.3, 4.6 + i * 0.8, 0));
    });
  } else if (kind === 'joshua') {
    const b = ph({ map: tex('bark', '#7a6a50') });
    add2(new T.CylinderGeometry(0.22, 0.35, 3, 6), b, M4(0, 1.5, 0));
    [
      [0.9, 3.6, 0.5, -0.6],
      [-0.8, 3.4, -0.3, 0.7],
      [0.1, 4, -0.9, 0.1],
    ].forEach(([x, y, z, a]) => {
      add2(
        new T.CylinderGeometry(0.14, 0.2, 2.2, 6),
        b,
        M4(x / 2, y - 0.6, z / 2).multiply(new T.Matrix4().makeRotationZ(a)),
      );
      add2(new T.IcosahedronGeometry(0.6, 0), flat('#5a6a34'), M4(x, y + 0.3, z));
    });
  } else if (kind === 'reed') {
    const g2 = new T.PlaneGeometry(1.6, 2.2);
    [0, PI / 2].forEach((a) =>
      add2(g2, material('reed:' + (c.leaf || '#7a7a3a')), M4(0, 1.1, 0, 1, 1, 1, a)),
    );
  } else if (kind === 'lily') {
    add2(new T.CylinderGeometry(0.6, 0.6, 0.04, 7), flat('#4a6a2a'), M4(0, 0, 0));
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
  P.forEach((pt) => {
    const im = new T.InstancedMesh(pt.geo, pt.mat, list.length),
      m = new T.Matrix4();
    list.forEach((t, i) => {
      const y = (t.y !== undefined ? t.y : H(t.x, t.z)) - (o.sink ?? 0.15),
        s = t.s || 1;
      m.compose(
        new T.Vector3(t.x, y, t.z),
        new T.Quaternion().setFromEuler(new T.Euler(t.rx || 0, t.ry ?? R() * 6.28, t.rz || 0)),
        new T.Vector3(s * (t.sx || 1), s * (t.sy || 1), s * (t.sz || 1)),
      );
      m.multiply(pt.mtx);
      im.setMatrixAt(i, m);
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
