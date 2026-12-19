import { lerp } from '../engine/random';
import type { HouseOpts, Interior, Room } from '../engine/types';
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

/* place an item against a wall of a room: B back, L left, R right, F front; s = 0..1 along the wall */
export function wallPut(c, rm, it, wall, s, y = 0, lift = 0) {
  const iw = it.userData.w || 1,
    m = 0.08,
    yy = rm.y + y + lift;
  let x, z, ry;
  if (wall === 'B') {
    x = lerp(rm.x0 + iw / 2 + m, rm.x1 - iw / 2 - m, s);
    z = rm.z0 + m * 0.5;
    ry = 0;
  } else if (wall === 'F') {
    x = lerp(rm.x0 + iw / 2 + m, rm.x1 - iw / 2 - m, s);
    z = rm.z1 - m * 0.5;
    ry = PI;
  } else if (wall === 'L') {
    z = lerp(rm.z0 + iw / 2 + m, rm.z1 - iw / 2 - m, s);
    x = rm.x0 + m * 0.5;
    ry = PI / 2;
  } else {
    z = lerp(rm.z0 + iw / 2 + m, rm.z1 - iw / 2 - m, s);
    x = rm.x1 - m * 0.5;
    ry = -PI / 2;
  }
  it.position.set(x, yy, z);
  it.rotation.y = ry;
  c.add(it);
  const dp = it.userData.dep;
  if (CUR && dp > 0.3 && !lift) {
    const hw = iw / 2,
      cs = Math.cos(ry),
      sn = Math.sin(ry),
      P = [
        [-hw, 0],
        [hw, 0],
        [hw, dp],
        [-hw, dp],
      ].map(([a, b]) => [x + a * cs + b * sn, z - a * sn + b * cs]);
    for (let i = 0; i < 4; i++) {
      const p = P[i],
        q = P[(i + 1) % 4];
      CUR.col.push([p[0], p[1], q[0], q[1], rm.y, rm.y + 1.1]);
    }
  }
  return it;
}
export function midPut(c, rm, it, u, v, ry = 0) {
  it.position.set(lerp(rm.x0, rm.x1, u), rm.y, lerp(rm.z0, rm.z1, v));
  it.rotation.y = ry;
  c.add(it);
  return it;
}
export const W_ = (rm) => rm.x1 - rm.x0,
  D_ = (rm) => rm.z1 - rm.z0;
export const has = (rm, re) => re.test((rm.n + ' ' + rm.t).toLowerCase());
