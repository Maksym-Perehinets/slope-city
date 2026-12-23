import * as T from 'three';
import { add as ad, bx, cyl as cy, grp, mesh as ms, rot2 } from './geometry';
import type { MatKey } from './materials';
import { R, lerp, rr } from './random';

/** Ground height at (x, z). */
export type HeightFn = (x: number, z: number) => number;

const PI = Math.PI;

/* ---------- props ---------- */
export const barrel = (p: T.Object3D, x: number, y: number, z: number) => {
  const g = grp(p, x, y, z);
  ad(g, cy(0.36, 0.36, 0.9, 8, 'plank:#6a4a30'), 0, 0.45, 0);
  [0.18, 0.72].forEach((h) => ad(g, cy(0.38, 0.38, 0.06, 8, 'col:#2e2e32'), 0, h, 0));
  return g;
};
export const crate = (p: T.Object3D, x: number, y: number, z: number, s = 0.8) => {
  const g = grp(p, x, y, z, R() * 0.6);
  ad(g, bx(s, s, s, 'plank:#7a5a38'), 0, s / 2, 0);
  ad(g, bx(s + 0.04, 0.12, s + 0.04, 'plank:#3a2a1e'), 0, s - 0.08, 0);
  return g;
};
export const lantern = (p: T.Object3D, x: number, y: number, z: number, glow = 'glow:#ffb347') => {
  ad(p, bx(0.22, 0.3, 0.22, glow), x, y, z);
  ad(p, bx(0.28, 0.06, 0.28, 'col:#2e2e32'), x, y + 0.18, z);
};
export const fence = (
  p: T.Object3D,
  H: HeightFn,
  pts: number[][],
  o: { h?: number; step?: number; m?: MatKey; picket?: boolean } = {},
) => {
  const h = o.h || 1.2,
    st = o.step || 2.4,
    m = o.m || 'plank:#4a3828';
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx2, bz] = pts[i + 1],
      len = Math.hypot(bx2 - ax, bz - az),
      n = Math.max(1, Math.ceil(len / st)),
      ry = Math.atan2(-(bz - az), bx2 - ax);
    for (let j = 0; j <= n; j++) {
      const x = ax + ((bx2 - ax) * j) / n,
        z = az + ((bz - az) * j) / n;
      ad(p, bx(0.16, h + 0.4, 0.16, m), x, H(x, z) + h / 2 - 0.2, z);
    }
    for (let j = 0; j < n; j++) {
      const x0 = ax + ((bx2 - ax) * j) / n,
        z0 = az + ((bz - az) * j) / n,
        x1 = ax + ((bx2 - ax) * (j + 1)) / n,
        z1 = az + ((bz - az) * (j + 1)) / n,
        mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2,
        y0 = H(x0, z0),
        y1 = H(x1, z1),
        sl = Math.atan2(y1 - y0, len / n);
      (o.picket ? [0.35] : [0.85, 0.45]).forEach((k) =>
        ad(
          p,
          bx(Math.hypot(len / n, y1 - y0) + 0.1, 0.1, 0.08, m),
          mx,
          (y0 + y1) / 2 + h * k,
          mz,
          0,
          ry,
          sl,
        ),
      );
      if (o.picket)
        for (let t = 0; t < 1; t += 0.12) {
          const x = lerp(x0, x1, t),
            z = lerp(z0, z1, t);
          ad(p, bx(0.1, h, 0.06, m), x, H(x, z) + h / 2, z, 0, ry, 0);
        }
    }
  }
};
/** Record a line for the 2D plan (roads, paths, fences) on the scene root. */
export const line = (root: T.Object3D, pts: number[][], w: number, c: string, dash?: boolean) => {
  (root.userData.lines || (root.userData.lines = [])).push({ pts, w, c, dash });
};
export const grave = (
  p: T.Object3D,
  H: HeightFn,
  x: number,
  z: number,
  o: { ry?: number; stone?: boolean; mound?: boolean } = {},
) => {
  const y = H(x, z),
    g = grp(p, x, y, z, o.ry || 0);
  g.rotation.z = rr(-0.15, 0.15);
  if (o.stone) {
    ad(g, bx(0.7, 1, 0.2, 'rubble:#8a857a'), 0, 0.45, 0);
  } else {
    ad(g, bx(0.16, 1.5, 0.12, 'plank:#5a4a38'), 0, 0.75, 0);
    ad(g, bx(0.8, 0.14, 0.12, 'plank:#5a4a38'), 0, 1.1, 0);
  }
  if (o.mound !== false) {
    const [dx, dz] = rot2(0, 1, g.rotation.y);
    const end = H(x + 2 * dx, z + 2 * dz);
    const mound = grp(p, x + dx, (y + end) / 2, z + dz, g.rotation.y);
    const slope = (y - end) / 2;
    ad(mound, bx(0.9, 0.4, 1.9 * Math.hypot(1, slope), 'ground'), 0, 0, 0, Math.atan(slope));
  }
  return g;
};
export const wagon = (p: T.Object3D, x: number, y: number, z: number, ry: number, cover = true) => {
  const g = grp(p, x, y, z, ry);
  ad(g, bx(1.7, 0.55, 3.4, 'plank:#6a4a30'), 0, 1.05, 0);
  ad(g, bx(1.75, 0.12, 3.45, 'plank:#3a2a1e'), 0, 1.3, 0);
  if (cover) {
    const cg = new T.CylinderGeometry(1.02, 1.02, 3, 10, 1, true, -PI / 2, PI);
    cg.rotateX(-PI / 2);
    ad(g, ms(cg, 'canvas:#d8ccb0'), 0, 1.32, 0);
    for (let i = -1; i <= 1; i++)
      ad(g, ms(new T.TorusGeometry(1.03, 0.04, 3, 10, PI), 'plank:#3a2a1e'), 0, 1.32, i * 1.4);
  }
  [
    [-0.95, -1.1],
    [0.95, -1.1],
    [-0.95, 1.1],
    [0.95, 1.1],
  ].forEach(([a, b]) => {
    const w = ms(new T.TorusGeometry(0.55, 0.07, 4, 10), 'col:#3a2a1e');
    ad(g, w, a, 0.58, b, 0, PI / 2, 0);
  });
  ad(g, bx(0.12, 0.12, 2.4, 'plank:#3a2a1e'), 0, 0.6, 2.6, 0.2, 0, 0);
  return g;
};
export const wheel = (
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  ry: number,
  r: number,
  anim?: ((t: number) => void)[],
) => {
  const g = grp(p, x, y, z, ry),
    wh = grp(g);
  wh.userData.keep = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    ad(
      wh,
      bx(0.9, 0.14, 1.6, 'plank:#5a4430'),
      Math.cos(a) * r,
      Math.sin(a) * r,
      0,
      0,
      0,
      a + PI / 2,
    );
    ad(wh, bx(r * 2, 0.12, 0.12, 'plank:#3a2a1e'), 0, 0, -0.7, 0, 0, a);
  }
  [-0.8, 0.8].forEach((z) =>
    ad(wh, ms(new T.TorusGeometry(r - 0.2, 0.08, 4, 16), 'plank:#3a2a1e'), 0, 0, z),
  );
  ad(wh, cy(0.25, 0.25, 2, 8, 'col:#3a3a3e'), 0, 0, 0, PI / 2, 0, 0);
  anim?.push((t) => (wh.rotation.z = -t * 0.6));
  return g;
};
