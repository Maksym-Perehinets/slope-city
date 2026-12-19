import * as T from 'three';
import { add as ad, bx, cyl as cy, grp, mesh as ms, prism, rot2 } from './geometry';
import { type MatKey, ph } from './materials';
import { R, lerp, rr } from './random';
import { tex } from './textures';

/** Ground height at (x, z). */
export type HeightFn = (x: number, z: number) => number;

const PI = Math.PI;

/* ---------- props ---------- */
export const barrel = (p, x, y, z) => {
  const g = grp(p, x, y, z);
  ad(g, cy(0.36, 0.36, 0.9, 8, 'plank:#6a4a30'), 0, 0.45, 0);
  [0.18, 0.72].forEach((h) => ad(g, cy(0.38, 0.38, 0.06, 8, 'col:#2e2e32'), 0, h, 0));
  return g;
};
export const crate = (p, x, y, z, s = 0.8) => {
  const g = grp(p, x, y, z, R() * 0.6);
  ad(g, bx(s, s, s, 'plank:#7a5a38'), 0, s / 2, 0);
  ad(g, bx(s + 0.04, 0.12, s + 0.04, 'plank:#3a2a1e'), 0, s - 0.08, 0);
  return g;
};
export const lantern = (p, x, y, z, glow = 'glow:#ffb347') => {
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
        ad(p, bx(len / n + 0.1, 0.1, 0.08, m), mx, (y0 + y1) / 2 + h * k, mz, 0, ry, sl),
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
export const boardwalk = (
  p: T.Object3D,
  H: HeightFn,
  pts: number[][],
  y: number | null,
  o: { w?: number; rail?: boolean } = {},
) => {
  const w = o.w || 2.2,
    m = 'plank:#5a4430';
  let rt = p;
  while (rt.parent) rt = rt.parent;
  line(rt, pts, w, '#8a6a44');
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx2, bz] = pts[i + 1],
      len = Math.hypot(bx2 - ax, bz - az),
      ry = Math.atan2(bx2 - ax, bz - az),
      mx = (ax + bx2) / 2,
      mz = (az + bz) / 2,
      ya = Array.isArray(y) ? y[i] : y,
      yb = Array.isArray(y) ? y[i + 1] : y;
    ad(p, bx(w, 0.16, len + 0.1, m), mx, (ya + yb) / 2, mz, Math.atan2(ya - yb, len), ry, 0);
    const n = Math.ceil(len / 2.4);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        x = lerp(ax, bx2, t),
        z = lerp(az, bz, t),
        yy = lerp(ya, yb, t);
      [-1, 1].forEach((v) => {
        const [ox, oz] = rot2(v * (w / 2 - 0.1), 0, ry),
          gx = x + ox,
          gz = z + oz,
          L = yy - H(gx, gz) + 0.5;
        if (L > 0.1) ad(p, cy(0.11, 0.13, L, 6, 'bark:#4a3a2a'), gx, yy - L / 2, gz);
      });
    }
    if (o.rail)
      [-1, 1].forEach((v) => {
        const [ox, oz] = rot2(v * (w / 2 - 0.08), 0, ry);
        ad(
          p,
          bx(0.08, 0.08, len, m),
          mx + ox,
          (ya + yb) / 2 + 0.9,
          mz + oz,
          Math.atan2(ya - yb, len),
          ry,
          0,
        );
        for (let t = 0; t <= 1; t += 1 / Math.ceil(len / 1.6)) {
          ad(
            p,
            bx(0.08, 0.9, 0.08, m),
            lerp(ax, bx2, t) + ox,
            lerp(ya, yb, t) + 0.45,
            lerp(az, bz, t) + oz,
          );
        }
      });
  }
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
  if (o.mound !== false) ad(p, bx(0.9, 0.3, 1.9, 'ground'), x, y + 0.08, z + 1.1, 0, o.ry || 0, 0);
  return g;
};
export const wagon = (p, x, y, z, ry, cover = true) => {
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
export const boat = (p, x, y, z, ry, L = 4.4) => {
  const g = grp(p, x, y, z, ry);
  ad(
    g,
    prism(
      [
        [-0.85, 0.5],
        [0.85, 0.5],
        [0.55, 0],
        [-0.55, 0],
      ],
      L,
      'plank:#5a4430',
    ),
    0,
    -0.15,
    0,
  );
  ad(g, bx(1.5, 0.08, 0.4, 'plank:#3a2a1e'), 0, 0.3, 0.6);
  ad(g, bx(0.08, 0.08, 2.6, 'plank:#3a2a1e'), 0.5, 0.4, 0, 0, 0.08, 0.6);
  return g;
};
export const wtower = (p, x, y, z, r = 2.6) => {
  const g = grp(p, x, y, z);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([a, b]) =>
    ad(g, bx(0.35, 8.6, 0.35, 'plank:#4a3828'), a * 1.7, 4.3, b * 1.7, b * 0.05, 0, -a * 0.05),
  );
  [2.6, 5.2].forEach((h) => {
    ad(g, bx(3.8, 0.18, 0.18, 'plank:#4a3828'), 0, h, 1.7);
    ad(g, bx(3.8, 0.18, 0.18, 'plank:#4a3828'), 0, h, -1.7);
    ad(g, bx(0.18, 0.18, 3.8, 'plank:#4a3828'), 1.7, h, 0);
    ad(g, bx(0.18, 0.18, 3.8, 'plank:#4a3828'), -1.7, h, 0);
  });
  const tt = tex('bat', '#6a4a30').clone();
  tt.needsUpdate = true;
  tt.repeat.set(8, 2);
  ad(g, new T.Mesh(new T.CylinderGeometry(r, r, 4, 12), ph({ map: tt })), 0, 10.6, 0);
  [9, 10.6, 12.2].forEach((h) => ad(g, cy(r + 0.05, r + 0.05, 0.12, 12, 'col:#2e2e32'), 0, h, 0));
  ad(g, ms(new T.ConeGeometry(r + 0.3, 1.5, 12), 'shingle:#4a3a30'), 0, 13.35, 0);
  ad(g, bx(0.3, 0.3, 2.6, 'col:#2e2e32'), 0, 9.2, -r - 1, 0.4, 0, 0);
  return g;
};
export const windmill = (p, x, y, z, anim) => {
  const g = grp(p, x, y, z);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([a, b]) =>
    ad(g, bx(0.16, 10.2, 0.16, 'plank:#5a4430'), a * 0.9, 5, b * 0.9, b * 0.09, 0, -a * 0.09),
  );
  for (let h = 2; h < 10; h += 2.2) {
    const k = 1 - h / 14;
    ad(g, bx(1.9 * k, 0.1, 0.1, 'plank:#5a4430'), 0, h, 0.9 * k);
    ad(g, bx(1.9 * k, 0.1, 0.1, 'plank:#5a4430'), 0, h, -0.9 * k);
  }
  const hub = grp(g, 0, 10.4, 0.4);
  const fan = grp(hub);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * PI * 2;
    ad(
      fan,
      bx(0.32, 1.6, 0.04, 'plank:#c9bfa9'),
      Math.cos(a) * 1.2,
      Math.sin(a) * 1.2,
      0,
      0,
      0.4,
      a - PI / 2,
    );
  }
  ad(g, bx(0.12, 0.12, 2, 'col:#3a3a3e'), 0, 10.4, -0.8);
  ad(g, bx(0.06, 1, 1.2, 'tin:#8a8f94'), 0, 10.4, -1.8);
  fan.userData.keep = 1;
  hub.userData.keep = 1;
  anim?.push((t) => (fan.rotation.z = t * 1.4));
  return g;
};
export const wheel = (p, x, y, z, ry, r, anim) => {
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
