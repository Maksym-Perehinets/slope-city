import type * as T from 'three';
import { add as ad, bx } from '../engine/geometry';
import { fill } from './fill';
import { type Collector, CUR, setCollector } from './collision';
import type { HouseOpts, Interior, Room } from '../engine/types';
import { F, PT, TW, W1, W2 } from './furniture';
import { D_, W_, rooms as rooms_ } from './rooms';

/* ---------- partitions, stairs, upper floor ---------- */
/**
 * Fit out a building: partitions with doors, stairs, the upper floor slab and furniture in every room.
 * Collision segments and walkable surfaces go to `g.userData.col` and `g.userData.surf`.
 */
export const fitout = (g: T.Group, gu: T.Group, o: HouseOpts, D: Interior): void => {
  const rooms = rooms_(o, D),
    h = o.h,
    IM = o.inner || 'plank:#9a7a58';
  const sink: Collector = {
    col: g.userData.col || (g.userData.col = []),
    surf: g.userData.surf || (g.userData.surf = []),
  };
  setCollector(sink);
  let stair: Room | null = null;
  if (o.fl > 1) {
    stair =
      rooms.find((r) => r.fi === 0 && /stair|ladder/i.test(r.t)) ||
      rooms.find((r) => r.fi === 0 && !r.frontRow) ||
      rooms[0];
  }
  /* partitions per floor */
  for (let fi = 0; fi < o.fl; fi++) {
    const c = fi ? gu : g,
      R0 = rooms.filter((r) => r.fi === fi),
      y = fi * h;
    R0.forEach((r) => {
      if (r.ci < r.nr - 1) {
        const x = r.x1,
          a = r.z0,
          b = r.z1,
          gap = Math.min(1, b - a - 0.6),
          gc = (a + b) / 2;
        seg(c, 'z', x, a, gc - gap / 2, y, h, IM);
        seg(c, 'z', x, gc + gap / 2, b, y, h, IM);
        ad(c, bx(PT, h - 2.1, gap, IM), x, y + 2.1 + (h - 2.1) / 2, gc);
        door(c, 'z', x, gc, gap, y);
      }
    });
    const rowsZ = [...new Set(R0.filter((r) => !r.lastRow).map((r) => r.z0))];
    rowsZ.forEach((z) => {
      const back = R0.filter((r) => Math.abs(r.z1 - z) < 0.01);
      const x0 = -o.w / 2 + TW,
        x1 = o.w / 2 - TW;
      let cur = x0;
      back.forEach((r) => {
        const cell = /cell/i.test(r.n),
          gap = Math.min(1, r.x1 - r.x0 - 0.6),
          gc = (r.x0 + r.x1) / 2;
        if (cell) {
          const bars = F.cell(r.x1 - r.x0, 0);
          bars.position.set(gc, y, z);
          c.add(bars);
          sink.col.push([r.x0, z, r.x1, z, y, y + h]);
          cur = r.x1;
          return;
        }
        seg(c, 'x', z, cur, gc - gap / 2, y, h, IM);
        ad(c, bx(gap, h - 2.1, PT, IM), gc, y + 2.1 + (h - 2.1) / 2, z);
        door(c, 'x', z, gc, gap, y);
        cur = gc + gap / 2;
      });
      seg(c, 'x', z, cur, x1, y, h, IM);
    });
  }
  /* stairs and upper floor slab */
  if (o.fl > 1) {
    const s = stair!,
      isL = /ladder/i.test(s.t),
      run = Math.max(2.4, Math.min(D_(s) - 1.3, 3.8)),
      sx = s.x1 - 0.6,
      sz1 = s.z1 - 0.25,
      sz0 = sz1 - run;
    if (isL) {
      const L = F.ladder(h);
      L.position.set(sx, 0, s.z0 + 0.6);
      g.add(L);
      g.userData.stair = { x0: sx - 0.55, x1: sx + 0.55, z0: s.z0 + 0.2, z1: s.z0 + 1.6, h };
    } else {
      g.userData.stair = { x0: sx - 0.5, x1: sx + 0.5, z0: sz0, z1: sz1, h };
      const n = Math.ceil(h / 0.21);
      for (let i = 0; i < n; i++) {
        const y = ((i + 1) * h) / n;
        ad(g, bx(1, 0.06, run / n + 0.04, W1), sx, y - 0.03, sz1 - ((i + 0.5) * run) / n);
        ad(g, bx(0.96, h / n, 0.03, W2), sx, y - h / n / 2, sz1 - (i * run) / n);
      }
      const sl = Math.hypot(run, h);
      ad(g, bx(0.08, 0.25, sl, W2), sx - 0.52, h / 2, (sz0 + sz1) / 2, Math.atan2(h, run), 0, 0);
      ad(
        g,
        bx(0.06, 0.06, sl, W1),
        sx - 0.52,
        h / 2 + 0.9,
        (sz0 + sz1) / 2,
        Math.atan2(h, run),
        0,
        0,
      );
      ad(g, bx(0.08, 1, 0.08, W2), sx - 0.52, 0.5, sz1);
    }
    const hx0 = sx - 0.55,
      hx1 = sx + 0.55,
      hz0 = isL ? s.z0 + 0.2 : sz0,
      hz1 = isL ? s.z0 + 1.3 : sz1,
      X0 = -o.w / 2 + TW,
      X1 = o.w / 2 - TW,
      Z0 = -o.d / 2 + TW,
      Z1 = o.d / 2 - TW,
      FM = o.floorM || 'plank:#6a4a30',
      y = h - 0.08;
    const slab = (a, b, c2, d2) => {
      if (b - a > 0.02 && d2 - c2 > 0.02) {
        ad(gu, bx(b - a, 0.2, d2 - c2, FM), (a + b) / 2, y, (c2 + d2) / 2);
        sink.surf.push([a, b, c2, d2, h + 0.02, 1]);
      }
    };
    slab(X0, hx0, Z0, Z1);
    slab(hx1, X1, Z0, Z1);
    slab(hx0, hx1, Z0, hz0);
    slab(hx0, hx1, hz1, Z1);
    ad(gu, bx(0.06, 0.9, hz1 - hz0, W1), hx0, h + 0.45, (hz0 + hz1) / 2);
    ad(gu, bx(0.06, 0.06, hz1 - hz0, W2), hx0, h + 0.9, (hz0 + hz1) / 2);
    ad(gu, bx(hx1 - hx0, 0.9, 0.06, W1), (hx0 + hx1) / 2, h + 0.45, hz0);
  }
  /* furniture */
  rooms.forEach((rm) => {
    const c = rm.fi ? gu : g;
    const clear = stair && rm === stair ? { x: stair.x1 - 1.2 } : null;
    if (clear) {
      const r2 = Object.assign({}, rm, { x1: rm.x1 - 1.2 });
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
export function door(c, axis, k, gc, gap, y) {
  const T2 = 'plank:#4a3222';
  if (axis === 'z') {
    ad(c, bx(0.16, 2.1, 0.08, T2), k, y + 1.05, gc - gap / 2);
    ad(c, bx(0.16, 2.1, 0.08, T2), k, y + 1.05, gc + gap / 2);
    ad(c, bx(0.16, 0.1, gap + 0.16, T2), k, y + 2.12, gc);
  } else {
    ad(c, bx(0.08, 2.1, 0.16, T2), gc - gap / 2, y + 1.05, k);
    ad(c, bx(0.08, 2.1, 0.16, T2), gc + gap / 2, y + 1.05, k);
    ad(c, bx(gap + 0.16, 0.1, 0.16, T2), gc, y + 2.12, k);
  }
}
