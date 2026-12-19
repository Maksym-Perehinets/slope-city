import { Group } from 'three';
import type * as T from 'three';

const PI = Math.PI;
import { add as ad, bx } from '../engine/geometry';
import { fill } from './fill';
import { type Collector, CUR, setCollector } from './collision';
import type { Box, HouseOpts, Interior, Room } from '../engine/types';
import { F, PT, TW, W1, W2 } from './furniture';
import { D_, W_, rooms as rooms_ } from './rooms';

/* ---------- partitions, stairs, upper floor ---------- */

/** Where the stair or ladder of a building goes. */
interface StairPlan {
  ladder: boolean;
  /** +1: against the right wall of the room, -1: against the left wall. */
  side: 1 | -1;
  /** Centre line x of the flight. */
  sx: number;
  /** Walkable ramp: floor level at `z1`, upper floor at `z0`. */
  z0: number;
  z1: number;
  /** Opening in the upper floor. */
  hz0: number;
  hz1: number;
}

const LEAN = 0.2;

function planStair(s: Room, o: HouseOpts, Z0: number): StairPlan {
  const side = s.ci === 0 && s.nr > 1 ? -1 : 1,
    sx = side > 0 ? s.x1 - 0.6 : s.x0 + 0.6;
  if (/ladder/i.test(s.t)) {
    /* the hatch leaves a landing behind the top of the ladder */
    const hz0 = Math.min(Math.max(s.z0 + 0.2, Z0 + 0.8), s.z1 - 1.7);
    return { ladder: true, side, sx, z0: hz0, z1: hz0 + 1.4, hz0, hz1: hz0 + 1.4 };
  }
  /* leave a clear landing at the top and room to step on at the foot */
  const top = Math.max(s.z0 + 0.15, Z0 + 0.8);
  let z1 = s.z1 - 0.9;
  const run = Math.max(2.4, Math.min(z1 - top, 3.8));
  if (z1 - run < s.z0 + 0.15) z1 = Math.min(s.z1 - 0.25, s.z0 + 0.15 + run);
  const z0 = z1 - run;
  return { ladder: false, side, sx, z0, z1, hz0: z0, hz1: z1 };
}

const overlaps = (a: Box, b: Box): boolean =>
  a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

/** Door centre in [lo, hi] nearest to `mid` whose clearance box is free of every box in `avoid`. */
function doorAt(
  lo: number,
  hi: number,
  gap: number,
  box: (c: number) => Box,
  avoid: Box[],
  bad: (c: number) => boolean = () => false,
): number {
  const a = lo + gap / 2 + 0.1,
    b = hi - gap / 2 - 0.1,
    mid = (lo + hi) / 2;
  for (let k = 0; k <= 80; k++) {
    const c = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05;
    if (c < a || c > b) continue;
    if (!bad(c) && !avoid.some((v) => overlaps(v, box(c)))) return c;
  }
  return mid;
}

/**
 * Fit out a building: partitions with doors, stairs, the upper floor slab and furniture in every room.
 * Doors never open onto a wall end or the stairs, and furniture keeps doorways and the stair foot clear.
 * Collision segments and walkable surfaces go to `g.userData.col` and `g.userData.surf`.
 */
export const fitout = (g: T.Group, gu: T.Group, o: HouseOpts, D: Interior): void => {
  const rooms = rooms_(o, D),
    h = o.h,
    IM = o.inner || 'plank:#9a7a58',
    X0 = -o.w / 2 + TW,
    X1 = o.w / 2 - TW,
    Z0 = -o.d / 2 + TW,
    Z1 = o.d / 2 - TW;
  const sink: Collector = {
    col: g.userData.col || (g.userData.col = []),
    surf: g.userData.surf || (g.userData.surf = []),
  };
  setCollector(sink);
  /** Keep a floor box clear in every room of floor `fi` that it touches. */
  const keep = (fi: number, b: Box) =>
    rooms.forEach((r) => {
      if (r.fi === fi && overlaps(r, b)) (r.keep ??= []).push(b);
    });
  const dw = o.dw || 1.3;
  keep(0, { x0: o.door - dw / 2 - 0.15, x1: o.door + dw / 2 + 0.15, z0: Z1 - 1.4, z1: Z1 + 1 });

  let stair: Room | null = null,
    S: StairPlan | null = null;
  const solid: Box[][] = [[], []];
  if (o.fl > 1) {
    stair =
      rooms.find((r) => r.fi === 0 && /stair|ladder/i.test(r.t)) ||
      rooms.find((r) => r.fi === 0 && !r.frontRow) ||
      rooms[0];
    S = planStair(stair, o, Z0);
    const x0 = S.sx - 0.6,
      x1 = S.sx + 0.6;
    solid[0].push({ x0, x1, z0: S.z0, z1: S.z1 });
    solid[1].push({ x0, x1, z0: S.hz0, z1: S.hz1 });
    keep(0, { x0, x1, z0: S.z0, z1: S.z1 + 0.9 });
    // Leave walking space around the rail as well as at the landing.
    keep(1, { x0: x0 - 0.8, x1: x1 + 0.8, z0: S.hz0 - 0.9, z1: S.hz1 + 0.8 });
  }
  /* partitions per floor */
  for (let fi = 0; fi < o.fl; fi++) {
    const c = fi ? gu : g,
      R0 = rooms.filter((r) => r.fi === fi),
      y = fi * h,
      avoid = solid[Math.min(fi, 1)];
    R0.forEach((r) => {
      if (r.ci < r.nr - 1) {
        const x = r.x1,
          a = r.z0,
          b = r.z1;
        /* a jail cell has bars at the front and solid side walls */
        const next = R0.find((q) => q.ri === r.ri && q.ci === r.ci + 1);
        if (/cell/i.test(r.n) || (next && /cell/i.test(next.n))) {
          seg(c, 'z', x, a, b, y, h, IM);
          return;
        }
        const gap = Math.min(1, b - a - 0.6),
          box = (gc: number) => ({ x0: x - 0.9, x1: x + 0.9, z0: gc - gap / 2, z1: gc + gap / 2 }),
          gc = doorAt(a, b, gap, box, avoid);
        seg(c, 'z', x, a, gc - gap / 2, y, h, IM);
        seg(c, 'z', x, gc + gap / 2, b, y, h, IM);
        ad(c, bx(PT, h - 2.1, gap, IM), x, y + 2.1 + (h - 2.1) / 2, gc);
        door(c, 'z', x, gc, gap, y);
        keep(fi, { ...box(gc), z0: gc - gap / 2 - 0.15, z1: gc + gap / 2 + 0.15 });
      }
    });
    const rowsZ = [...new Set(R0.filter((r) => !r.lastRow).map((r) => r.z0))];
    rowsZ.forEach((z) => {
      const back = R0.filter((r) => Math.abs(r.z1 - z) < 0.01);
      /* partitions of the row in front end on this wall: a door must not open onto one */
      const ends = R0.filter((r) => Math.abs(r.z0 - z) < 0.01 && r.ci < r.nr - 1).map((r) => r.x1);
      let cur = X0;
      back.forEach((r) => {
        const cell = /cell/i.test(r.n),
          gap = Math.min(1, r.x1 - r.x0 - 0.6);
        if (cell) {
          const gc = (r.x0 + r.x1) / 2;
          const bars = F.cell(r.x1 - r.x0, 0);
          bars.position.set(gc, y, z);
          c.add(bars);
          sink.col.push([r.x0, z, r.x1, z, y, y + h]);
          cur = r.x1;
          return;
        }
        const box = (gc: number) => ({
            x0: gc - gap / 2,
            x1: gc + gap / 2,
            z0: z - 0.9,
            z1: z + 0.9,
          }),
          gc = doorAt(r.x0, r.x1, gap, box, avoid, (gc) =>
            ends.some((e) => Math.abs(e - gc) < gap / 2 + 0.15),
          );
        seg(c, 'x', z, cur, gc - gap / 2, y, h, IM);
        ad(c, bx(gap, h - 2.1, PT, IM), gc, y + 2.1 + (h - 2.1) / 2, z);
        door(c, 'x', z, gc, gap, y);
        keep(fi, { ...box(gc), x0: gc - gap / 2 - 0.15, x1: gc + gap / 2 + 0.15 });
        cur = gc + gap / 2;
      });
      seg(c, 'x', z, cur, X1, y, h, IM);
    });
  }
  /* stairs and upper floor slab */
  if (S) {
    const { sx, side } = S,
      rail = sx - side * 0.52;
    if (S.ladder) {
      /* the foot stands out from the wall, so the top leans into the opening, not through the wall */
      const L = F.ladder(h);
      L.rotation.x = -LEAN;
      L.position.set(sx, 0, S.hz0 + 0.1 + h * Math.sin(LEAN));
      g.add(L);
    } else {
      const run = S.z1 - S.z0,
        n = Math.ceil(h / 0.21);
      for (let i = 0; i < n; i++) {
        const y = ((i + 1) * h) / n;
        ad(g, bx(1, 0.06, run / n + 0.04, W1), sx, y - 0.03, S.z1 - ((i + 0.5) * run) / n);
        ad(g, bx(0.96, h / n, 0.03, W2), sx, y - h / n / 2, S.z1 - (i * run) / n);
      }
      const sl = Math.hypot(run, h),
        mz = (S.z0 + S.z1) / 2,
        tilt = Math.atan2(h, run);
      ad(g, bx(0.08, 0.25, sl, W2), rail, h / 2, mz, tilt, 0, 0);
      ad(g, bx(0.06, 0.06, sl, W1), rail, h / 2 + 0.9, mz, tilt, 0, 0);
      ad(g, bx(0.08, 1, 0.08, W2), rail, 0.5, S.z1);
    }
    g.userData.stair = { x0: sx - 0.5, x1: sx + 0.5, z0: S.z0, z1: S.z1, h };
    const hx0 = sx - 0.55,
      hx1 = sx + 0.55,
      { hz0, hz1 } = S,
      FM = o.floorM || 'plank:#6a4a30',
      y = h - 0.08;
    const slab = (a: number, b: number, c2: number, d2: number) => {
      if (b - a > 0.02 && d2 - c2 > 0.02) {
        ad(gu, bx(b - a, 0.2, d2 - c2, FM), (a + b) / 2, y, (c2 + d2) / 2);
        sink.surf.push([a, b, c2, d2, h + 0.02, 1]);
      }
    };
    slab(X0, hx0, Z0, Z1);
    slab(hx1, X1, Z0, Z1);
    slab(hx0, hx1, Z0, hz0);
    slab(hx0, hx1, hz1, Z1);
    /* guard rail on the open side and the far end of the opening */
    const gx = side > 0 ? hx0 : hx1;
    sink.col.push([gx, hz0, gx, hz1, h, h + 0.93], [hx0, hz1, hx1, hz1, h, h + 0.9]);
    ad(gu, bx(0.06, 0.9, hz1 - hz0, W1), gx, h + 0.45, (hz0 + hz1) / 2);
    ad(gu, bx(0.06, 0.06, hz1 - hz0, W2), gx, h + 0.9, (hz0 + hz1) / 2);
    ad(gu, bx(hx1 - hx0, 0.9, 0.06, W1), (hx0 + hx1) / 2, h + 0.45, hz1);
  }
  /* furniture: the stair room keeps the flight side free */
  rooms.forEach((rm) => {
    const c = rm.fi ? gu : g;
    rm.used = [];
    if (S && rm === stair) {
      const r2 = S.side > 0 ? { ...rm, x1: rm.x1 - 1.2 } : { ...rm, x0: rm.x0 + 1.2 };
      fill(c, r2, o);
    } else fill(c, rm, o);
  });
  /* interior lamps: one hanging lamp per big room */
  rooms.forEach((rm) => {
    if (W_(rm) * D_(rm) > 9) {
      const c = rm.fi ? gu : g;
      ad(
        c,
        bx(0.05, 0.35, 0.05, 'col:#2a2a2e'),
        (rm.x0 + rm.x1) / 2,
        rm.y + h - 0.18,
        (rm.z0 + rm.z1) / 2,
      );
      ad(
        c,
        bx(0.18, 0.22, 0.18, 'glow:#ffc060'),
        (rm.x0 + rm.x1) / 2,
        rm.y + h - 0.46,
        (rm.z0 + rm.z1) / 2,
      );
    }
  });
  g.userData.rooms = rooms;
  setCollector(null);
};
export function seg(c, axis, k, a, b, y, h, IM) {
  if (b - a < 0.05) return;
  if (CUR) CUR.col.push(axis === 'z' ? [k, a, k, b, y, y + h] : [a, k, b, k, y, y + h]);
  if (axis === 'z') ad(c, bx(PT, h, b - a, IM), k, y + h / 2, (a + b) / 2);
  else ad(c, bx(b - a, h, PT, IM), (a + b) / 2, y + h / 2, k);
}
/**
 * Door frame and an open door leaf in a partition. `axis` 'z': the wall runs along z at x = k;
 * 'x': the wall runs along x at z = k. The leaf stands open against the hinge side.
 */
export function door(c, axis, k, gc, gap, y) {
  const T2 = 'plank:#4a3222',
    lw = gap - 0.04,
    leaf = new Group();
  ad(leaf, bx(lw, 2.02, 0.05, 'door:#5a3a22'), lw / 2, 1.01, 0);
  ad(leaf, bx(0.05, 0.05, 0.08, 'col:#c9a050'), lw - 0.12, 1.0, 0.05);
  if (axis === 'z') {
    ad(c, bx(0.16, 2.1, 0.08, T2), k, y + 1.05, gc - gap / 2);
    ad(c, bx(0.16, 2.1, 0.08, T2), k, y + 1.05, gc + gap / 2);
    ad(c, bx(0.16, 0.1, gap + 0.16, T2), k, y + 2.12, gc);
    /* hinge at the low-z jamb, the leaf opens into the room at +x */
    leaf.position.set(k + 0.08, y, gc - gap / 2 + 0.02);
    leaf.rotation.y = -PI / 2 + 1.75;
  } else {
    ad(c, bx(0.08, 2.1, 0.16, T2), gc - gap / 2, y + 1.05, k);
    ad(c, bx(0.08, 2.1, 0.16, T2), gc + gap / 2, y + 1.05, k);
    ad(c, bx(gap + 0.16, 0.1, 0.16, T2), gc, y + 2.12, k);
    /* hinge at the low-x jamb, the leaf opens into the front room at +z */
    leaf.position.set(gc - gap / 2 + 0.02, y, k + 0.08);
    leaf.rotation.y = -1.75;
  }
  c.add(leaf);
}
