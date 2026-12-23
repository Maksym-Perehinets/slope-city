import type { MatKey } from './materials';
import type { HeightFn, ColorFn } from '../towns';
import * as T from 'three';
import { add as ad, bx } from './geometry';
import { material, ph } from './materials';
import { tex } from './textures';

const PI = Math.PI;

/* ---------- terrain mesh with vertex colours ---------- */
export const terrain = (
  root: T.Object3D,
  o: {
    size: number;
    seg: number;
    cx?: number;
    cz?: number;
    H: HeightFn;
    C: ColorFn;
    cast?: boolean;
  },
) => {
  const g = new T.PlaneGeometry(o.size, o.size, o.seg, o.seg);
  g.rotateX(-PI / 2);
  g.translate(o.cx || 0, 0, o.cz || 0);
  const p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, o.H(x, z));
    u.setXY(i, x / 4, -z / 4);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal,
    col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = o.C(p.getX(i), p.getY(i), p.getZ(i), n.getY(i));
    col[i * 3] = c[0];
    col[i * 3 + 1] = c[1];
    col[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = new T.Mesh(g, ph({ map: tex('ground'), vertexColors: true }));
  m.receiveShadow = true;
  m.castShadow = !!o.cast;
  m.userData.keep = 1;
  root.add(m);
  root.userData.C = o.C;
  return m;
};

/* stone facing that follows a bank: edge = list of [x,z] on top, n = outward normal [nx,nz], drop width */
export const facing = (
  root: T.Object3D,
  H: HeightFn,
  edge: number[][],
  n: number[],
  fall: number,
  m: MatKey,
  lift = 0.25,
) => {
  const pos: number[] = [],
    uv: number[] = [];
  let acc = 0;
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i],
      b = edge[i + 1],
      seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const q = [
      [a[0], a[1]],
      [b[0], b[1]],
      [b[0] + n[0] * fall, b[1] + n[1] * fall],
      [a[0] + n[0] * fall, a[1] + n[1] * fall],
    ];
    const y = q.map((v) => H(v[0], v[1]) + lift);
    const ya = y[0] + 0.35,
      yb = y[1] + 0.35;
    const V = [
      [q[0][0], ya, q[0][1]],
      [q[1][0], yb, q[1][1]],
      [q[2][0], y[2] - 0.2, q[2][1]],
      [q[3][0], y[3] - 0.2, q[3][1]],
    ];
    const h0 = (ya - y[3]) / 2,
      h1 = (yb - y[2]) / 2;
    const U = [
      [acc / 2, h0],
      [(acc + seg) / 2, h1],
      [(acc + seg) / 2, 0],
      [acc / 2, 0],
    ];
    [0, 1, 2, 0, 2, 3].forEach((k) => {
      pos.push(...V[k]);
      uv.push(...U[k]);
    });
    acc += seg;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const msh = new T.Mesh(g, material(m));
  msh.material.side = T.DoubleSide;
  root.add(msh);
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i],
      b = edge[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      mx = (a[0] + b[0]) / 2,
      mz = (a[1] + b[1]) / 2;
    ad(
      root,
      bx(L + 0.2, 0.35, 0.7, m),
      mx,
      H(mx, mz) + 0.55,
      mz,
      0,
      Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
      0,
    );
  }
  return msh;
};
