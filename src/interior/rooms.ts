import { Box3, type Group, Mesh, Vector3 } from 'three';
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
const angles = { B: 0, F: PI, L: PI / 2, R: -PI / 2 };

/** Measure before baking. Factories have different origins and may include chairs. */
function measure(it: Group, ry: number) {
  it.rotation.y = ry;
  const { min, max } = new Box3().setFromObject(it);
  return { min, max, w: max.x - min.x, d: max.z - min.z };
}

/** Use the same footprint for placement and walking. Leave rugs and wall decorations passable. */
function place(
  c: Group,
  rm: Room,
  it: Group,
  size: ReturnType<typeof measure>,
  x: number,
  z: number,
  lift: number,
) {
  const { min, max, w, d } = size;
  const box = { x0: x, x1: x + w, z0: z, z1: z + d };
  const floor = !lift && min.y < 0.3 && max.y > 0.31;
  if (
    x < rm.x0 + 0.06 ||
    z < rm.z0 + 0.06 ||
    box.x1 > rm.x1 - 0.06 ||
    box.z1 > rm.z1 - 0.06 ||
    blocked(rm, box, floor)
  )
    return false;
  it.position.set(x - min.x, rm.y + lift, z - min.z);
  c.add(it);
  if (floor) {
    (rm.used ??= []).push(box);
    if (it.userData.separateCollision) {
      // Reserve the whole set, but a chair back must not raise the tabletop.
      it.updateMatrixWorld(true);
      for (const part of it.children) {
        // Rotating a bounding square would inflate a round top by up to 41%.
        const bounds = new Box3();
        const point = new Vector3();
        part.traverse((mesh) => {
          if (!(mesh instanceof Mesh)) return;
          const vertices = mesh.geometry.attributes.position;
          for (let i = 0; i < vertices.count; i++)
            bounds.expandByPoint(
              point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld),
            );
        });
        const { min, max } = bounds;
        solid(rm, { x0: min.x, x1: max.x, z0: min.z, z1: max.z }, max.y);
      }
    } else solid(rm, box, rm.y + max.y);
  }
  return true;
}

function solid(rm: Room, { x0, x1, z0, z1 }: Box, top: number) {
  const y = rm.y;
  // A jump can clear the sides of low furniture. Give the walker a top to land on.
  CUR?.surf.push([x0, x1, z0, z1, top, rm.fi]);
  CUR?.col.push(
    [x0, z0, x1, z0, y, top],
    [x1, z0, x1, z1, y, top],
    [x1, z1, x0, z1, y, top],
    [x0, z1, x0, z0, y, top],
  );
}

/** Slide along the wall. Beds may also turn onto another wall. */
export function wallPut(c: Group, rm: Room, it: Group, wall: Wall, s: number, y = 0, lift = 0) {
  const walls: Wall[] = [wall];
  if (it.userData.sleeps)
    for (const other of ['B', 'L', 'R', 'F'] as const) if (other !== wall) walls.push(other);
  for (const side of walls) {
    const size = measure(it, angles[side]);
    for (let k = 0; k <= 80; k++) {
      const t = s + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.025;
      if (t < 0 || t > 1) continue;
      const x = lerp(rm.x0 + 0.08, rm.x1 - size.w - 0.08, side === 'L' ? 0 : side === 'R' ? 1 : t);
      const z = lerp(rm.z0 + 0.08, rm.z1 - size.d - 0.08, side === 'B' ? 0 : side === 'F' ? 1 : t);
      if (place(c, rm, it, size, x, z, y + lift)) return;
    }
  }
}

/** Search outward from the requested centre. Fixed rows skip items that do not fit. */
export function midPut(c: Group, rm: Room, it: Group, u: number, v: number, ry = 0, fixed = false) {
  const size = measure(it, ry);
  const x = lerp(rm.x0, rm.x1, u) - size.w / 2,
    z = lerp(rm.z0, rm.z1, v) - size.d / 2;
  for (let k = 0; k <= (fixed ? 0 : 16); k++) {
    for (let i = -k; i <= k; i++) {
      const j = k - Math.abs(i);
      for (const dz of j ? [-j, j] : [0]) {
        if (place(c, rm, it, size, x + i * 0.2, z + dz * 0.2, 0)) return;
      }
    }
  }
}
export const W_ = (rm) => rm.x1 - rm.x0,
  D_ = (rm) => rm.z1 - rm.z0;
export const has = (rm, re) => re.test((rm.n + ' ' + rm.t).toLowerCase());
