import * as T from 'three';
import { type MatKey, material } from './materials';

export type Vec2 = [number, number];

/* ---------- geometry helpers ---------- */
/** Box geometry with UVs scaled to metres (one texture tile = 2 m). `rot` turns the top and bottom UVs. */
const bxg = (sx: number, sy: number, sz: number, rot?: boolean): T.BoxGeometry => {
  const g = new T.BoxGeometry(sx, sy, sz),
    uv = g.attributes.uv,
    dm = [
      [sz, sy],
      [sz, sy],
      [sx, sz],
      [sx, sz],
      [sx, sy],
      [sx, sy],
    ];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      let u = (uv.getX(k) * dm[f][0]) / 2,
        v = (uv.getY(k) * dm[f][1]) / 2;
      if (rot && (f === 2 || f === 3)) {
        const q = u;
        u = v;
        v = q;
      }
      uv.setXY(k, u, v);
    }
  return g;
};
export const bx = (sx: number, sy: number, sz: number, m: MatKey, rot?: boolean): T.Mesh =>
  new T.Mesh(bxg(sx, sy, sz, rot), material(m));
export const mesh = (geo: T.BufferGeometry, m: MatKey): T.Mesh => new T.Mesh(geo, material(m));
export const pl = (w: number, h: number, m: MatKey): T.Mesh =>
  new T.Mesh(new T.PlaneGeometry(w, h), material(m));
export const cyl = (rt: number, rb: number, h: number, seg: number, m: MatKey): T.Mesh =>
  new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), material(m));
/** Place `o` in `p` at (x, y, z) with rotation (rx, ry, rz). Returns `o`. */
export const add = <O extends T.Object3D>(
  p: T.Object3D,
  o: O,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): O => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  p.add(o);
  return o;
};
/** New group at (x, y, z) turned by ry, added to `p` when given. */
export const grp = (p: T.Object3D | null | undefined, x = 0, y = 0, z = 0, ry = 0): T.Group => {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (p) p.add(g);
  return g;
};
/* profile in (x,y), extruded along z, centred */
export const prism = (pts: number[][], d: number, m: MatKey): T.Mesh => {
  const s = new T.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach((q) => s.lineTo(q[0], q[1]));
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2, u.getY(i) / 2);
  return new T.Mesh(g, material(m));
};
/* local -> world for a group placed at (x,z) with rotation ry */
export const rot2 = (lx: number, lz: number, ry: number): Vec2 => {
  const c = Math.cos(ry),
    s = Math.sin(ry);
  return [lx * c + lz * s, -lx * s + lz * c];
};
