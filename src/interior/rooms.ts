import { lerp } from '../engine/random';
import type { Box, HouseOpts, Interior, Room } from '../engine/types';
import { CUR } from './collision';
import { TW } from './furniture';

const PI = Math.PI;

/* ---------- room layout ---------- */
/** Lay out the rooms of every floor in building-local coordinates, front row first. */
export const rooms = (o: HouseOpts, D: Interior): Room[] => {
  const W = o.w - 2 * TW,
    DD = o.d - 2 * TW,
    out: Room[] = [];
  D.fl.forEach((f, fi) => {
    let z1 = o.d / 2 - TW;
    f.rows.forEach((row, ri) => {
      const rh = row.h * DD,
        z0 = z1 - rh;
      let x0 = -o.w / 2 + TW;
      row.r.forEach((r, ci) => {
        const rw = r[1] * W;
        out.push({
          fi,
          ri,
          ci,
          n: r[0],
          t: r[2],
          beds: r[3] || 0,
          x0,
          x1: x0 + rw,
          z0,
          z1,
          y: fi * o.h,
          frontRow: ri === 0,
          lastRow: ri === f.rows.length - 1,
          nr: row.r.length,
          nrows: f.rows.length,
        });
        x0 += rw;
      });
      z1 = z0;
    });
  });
  return out;
};

const overlaps = (a: Box, b: Box): boolean =>
  a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

/** True when the box touches floor that must stay clear, or (with `solid`) other furniture. */
const blocked = (rm: Room, b: Box, solid: boolean): boolean =>
  (rm.keep ?? []).some((k) => overlaps(k, b)) ||
  (solid && (rm.used ?? []).some((k) => overlaps(k, b)));

type Wall = 'B' | 'F' | 'L' | 'R';

/** Position, rotation and floor box of an item of width `iw` and depth `dp` at `s` along a wall. */
function onWall(rm: Room, wall: Wall, s: number, iw: number, dp: number) {
  const m = 0.08;
  if (wall === 'B' || wall === 'F') {
    const x = lerp(rm.x0 + iw / 2 + m, rm.x1 - iw / 2 - m, s),
      z = wall === 'B' ? rm.z0 + m * 0.5 : rm.z1 - m * 0.5,
      box =
        wall === 'B'
          ? { x0: x - iw / 2, x1: x + iw / 2, z0: rm.z0, z1: rm.z0 + dp }
          : { x0: x - iw / 2, x1: x + iw / 2, z0: rm.z1 - dp, z1: rm.z1 };
    return { x, z, ry: wall === 'B' ? 0 : PI, box };
  }
  const z = lerp(rm.z0 + iw / 2 + m, rm.z1 - iw / 2 - m, s),
    x = wall === 'L' ? rm.x0 + m * 0.5 : rm.x1 - m * 0.5,
    box =
      wall === 'L'
        ? { x0: rm.x0, x1: rm.x0 + dp, z0: z - iw / 2, z1: z + iw / 2 }
        : { x0: rm.x1 - dp, x1: rm.x1, z0: z - iw / 2, z1: z + iw / 2 };
  return { x, z, ry: wall === 'L' ? PI / 2 : -PI / 2, box };
}

/**
 * Place an item against a wall of a room: B back, L left, R right, F front; s = 0..1 along the wall.
 * The item slides along the wall to keep doorways and stairs clear, and floor items do not overlap.
 * A small item that finds no free place is left out. Beds are always placed, so bed counts stay right.
 */
export function wallPut(c, rm: Room, it, wall: Wall, s: number, y = 0, lift = 0) {
  const iw = it.userData.w || 1,
    dep = it.userData.dep || 0,
    dp = Math.max(dep, 0.15),
    floor = !lift && dep > 0.3,
    yy = rm.y + y + lift;
  let at: ReturnType<typeof onWall> | null = null;
  for (let k = 0; k <= 40 && !at; k++) {
    const t = s + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.025;
    if (t < 0 || t > 1) continue;
    const p = onWall(rm, wall, t, iw, dp);
    if (!blocked(rm, p.box, floor)) at = p;
  }
  if (!at) {
    if (!it.userData.sleeps) return it;
    at = onWall(rm, wall, s, iw, dp);
  }
  const { x, z, ry } = at;
  it.position.set(x, yy, z);
  it.rotation.y = ry;
  c.add(it);
  if (floor) (rm.used ??= []).push(at.box);
  if (CUR && floor) {
    const hw = iw / 2,
      cs = Math.cos(ry),
      sn = Math.sin(ry),
      P = [
        [-hw, 0],
        [hw, 0],
        [hw, dep],
        [-hw, dep],
      ].map(([a, b]) => [x + a * cs + b * sn, z - a * sn + b * cs]);
    for (let i = 0; i < 4; i++) {
      const p = P[i],
        q = P[(i + 1) % 4];
      CUR.col.push([p[0], p[1], q[0], q[1], rm.y, rm.y + 1.1]);
    }
  }
  return it;
}

/** Place an item inside a room at (u, v) = 0..1 across and along it. It moves out of doorways. */
export function midPut(c, rm: Room, it, u: number, v: number, ry = 0) {
  const r = Math.max(it.userData.w || 0.8, it.userData.dep || 0.8) / 2;
  const at = (du: number, dv: number) => {
    const x = lerp(rm.x0, rm.x1, u + du),
      z = lerp(rm.z0, rm.z1, v + dv);
    return { x, z, box: { x0: x - r, x1: x + r, z0: z - r, z1: z + r } };
  };
  let p = at(0, 0);
  if (blocked(rm, p.box, false))
    search: for (let k = 1; k <= 6; k++)
      for (const [du, dv] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        const q = at(du * k * 0.06, dv * k * 0.06);
        if (!blocked(rm, q.box, false)) {
          p = q;
          break search;
        }
      }
  it.position.set(p.x, rm.y, p.z);
  it.rotation.y = ry;
  c.add(it);
  return it;
}
export const W_ = (rm) => rm.x1 - rm.x0,
  D_ = (rm) => rm.z1 - rm.z0;
export const has = (rm, re) => re.test((rm.n + ' ' + rm.t).toLowerCase());
