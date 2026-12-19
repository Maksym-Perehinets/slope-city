import { clamp, lerp, sm } from './random';

/** Flat pad (`y`) or ramp along local z (`y0` -> `y1`). `f` is the falloff in metres (default 4). */
export interface Pad {
  x: number;
  z: number;
  w: number;
  d: number;
  ry?: number;
  y?: number;
  y0?: number;
  y1?: number;
  f?: number;
}

/** A polyline with cumulative lengths. */
export interface Path {
  pts: number[][];
  L: number[];
  len: number;
}

/* ---------- height: base function + flat pads and ramps ---------- */
/* pad: {x,z,w,d,ry,y} or ramp {.., y0,y1} along local z; f = falloff metres */
/** Blend base height `h` at (x, z) toward every pad that covers the point. */
export const pads = (x: number, z: number, h: number, list: Pad[]): number => {
  for (const p of list) {
    const c = Math.cos(p.ry || 0),
      s = Math.sin(p.ry || 0),
      dx = x - p.x,
      dz = z - p.z,
      lx = dx * c - dz * s,
      lz = dx * s + dz * c;
    const ex = Math.max(Math.abs(lx) - p.w / 2, 0),
      ez = Math.max(Math.abs(lz) - p.d / 2, 0),
      dist = Math.hypot(ex, ez),
      f = p.f ?? 4;
    if (dist >= f) continue;
    const t = dist <= 0 ? 1 : sm(1 - dist / f);
    const ty = p.y !== undefined ? p.y : lerp(p.y0!, p.y1!, clamp((lz + p.d / 2) / p.d, 0, 1));
    h += (ty - h) * t;
  }
  return h;
};
export const path = (pts: number[][]): Path => {
  const L = [0];
  for (let i = 1; i < pts.length; i++)
    L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, L, len: L[L.length - 1] };
};
/** Nearest point on a path: distance `d`, `t` (0..1 along the whole path), and the point (x, z). */
export const near = (
  P: Path,
  x: number,
  z: number,
): { d: number; t: number; x: number; z: number } => {
  let best = 1e9,
    bt = 0,
    bx2 = 0,
    bz = 0;
  const p = P.pts;
  for (let i = 0; i < p.length - 1; i++) {
    const ax = p[i][0],
      az = p[i][1],
      vx = p[i + 1][0] - ax,
      vz = p[i + 1][1] - az,
      l2 = vx * vx + vz * vz || 1;
    let t = ((x - ax) * vx + (z - az) * vz) / l2;
    t = clamp(t, 0, 1);
    const qx = ax + vx * t,
      qz = az + vz * t,
      d = Math.hypot(x - qx, z - qz);
    if (d < best) {
      best = d;
      bt = (P.L[i] + Math.sqrt(l2) * t) / P.len;
      bx2 = qx;
      bz = qz;
    }
  }
  return { d: best, t: bt, x: bx2, z: bz };
};
/** Point at `t` (0..1) along a path: [x, z, heading]. */
export const along = (P: Path, t: number): [number, number, number] => {
  const D = t * P.len;
  let i = 0;
  while (i < P.L.length - 2 && P.L[i + 1] < D) i++;
  const a = P.pts[i],
    b = P.pts[i + 1],
    k = (D - P.L[i]) / (P.L[i + 1] - P.L[i] || 1);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])];
};
