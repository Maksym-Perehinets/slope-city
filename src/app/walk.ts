import * as T from 'three';
import * as E from '../engine';
import { clearInside } from './buildings';
import { debug } from './debug';
import { $, reduce } from './dom';
import { S, cam, oc, state } from './state';
import type { ColSeg, Surf } from '../interior/collision';
import type { Room } from '../engine';
import type { Place, ViewShot, WorldSurf } from '../towns';
import type { TownState } from './types';

/* Walk mode: first-person movement, collisions, stairs and room lights. */

/** A building as walk mode sees it: world placement, walkable surfaces, stairs and rooms. */
interface WalkBuilding {
  p: Place;
  g: T.Group;
  /** cos and sin of the building rotation. */
  c: number;
  s: number;
  gx: number;
  gy: number;
  gz: number;
  /** Radius to test against. */
  r: number;
  surf: Surf[];
  stair?: { x0: number; x1: number; z0: number; z1: number; h: number };
  h: number;
  fl: number;
  rooms: Room[];
  w: number;
  d: number;
}

/** Collision and ground data of a town, built once on the first walk. */
export interface WalkData {
  segs: ColSeg[];
  blds: WalkBuilding[];
  /** Round obstacles: [x, z, radius]. */
  trees: number[][];
  wsurf: WorldSurf[];
}

/** Where and how the walker starts. */
export interface Spawn {
  p: T.Vector3;
  yaw: number;
}

/** The walker. `p` is the feet position. */
export const WK = {
  on: false,
  p: new T.Vector3(),
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  keys: {} as Record<string, boolean>,
  joy: { x: 0, y: 0 },
  drag: false,
  /** Building and floor the walker is in, to switch the room lights only on change. */
  inB: undefined as string | undefined,
  fr: 0,
};

export function walkData(st: TownState): WalkData {
  if (st.walk) return st.walk;
  const segs: ColSeg[] = [],
    blds: WalkBuilding[] = [];
  st.list!.forEach((p) => {
    const g = p.g;
    if (!g) return;
    const c = Math.cos(p.ry),
      s = Math.sin(p.ry),
      gx = g.position.x,
      gy = g.position.y,
      gz = g.position.z,
      L2W = (lx, lz) => [gx + lx * c + lz * s, gz - lx * s + lz * c];
    (g.userData.col || []).forEach(([ax, az, bx, bz, y0, y1]) => {
      const A = L2W(ax, az),
        B = L2W(bx, bz);
      segs.push([A[0], A[1], B[0], B[1], gy + y0, gy + y1]);
    });
    blds.push({
      p,
      g,
      c,
      s,
      gx,
      gy,
      gz,
      r: Math.hypot(p.o.w, p.o.d) / 2 + 5,
      surf: g.userData.surf || [],
      stair: g.userData.stair,
      h: p.o.h ?? E.HOUSE_DEFAULTS.h,
      fl: p.o.fl || 1,
      rooms: g.userData.rooms || [],
      w: p.o.w,
      d: p.o.d,
    });
  });
  (st.ctx.wcol || []).forEach((q) => segs.push(q));
  const trees = (st.scene.userData.trees || [])
    .map(([k, x, z, s]) => [
      x,
      z,
      (k === 'pine' ? 0.4 : k === 'cypress' ? 0.9 : k === 'cottonwood' ? 0.6 : 0.45) * s,
    ])
    .concat((st.scene.userData.obst || []).map(([x, , z]) => [x, z, 0.7]));
  return (st.walk = { segs, blds, trees, wsurf: st.ctx.wsurf || [] });
}
/** Highest ground, floor or stair under (x, z) that the feet can step onto. */
export function groundAt(st: TownState, W: WalkData, x: number, z: number, feet: number): number {
  const H = st.ctx.H;
  let best = -1e9;
  const th = H(x, z);
  const cand = (y) => {
    if (y <= feet + 0.55 && y > best) best = y;
  };
  cand(th);
  for (const b of W.blds) {
    const dx = x - b.gx,
      dz = z - b.gz;
    if (dx * dx + dz * dz > b.r * b.r) continue;
    const lx = dx * b.c - dz * b.s,
      lz = dx * b.s + dz * b.c;
    for (const r of b.surf) {
      if (lx >= r[0] && lx <= r[1] && lz >= r[2] && lz <= r[3]) {
        if (r[5] && b.stair) {
          const S = b.stair;
          if (lx >= S.x0 && lx <= S.x1 && lz >= S.z0 && lz <= S.z1) continue;
        }
        cand(b.gy + r[4]);
      }
    }
    const S = b.stair;
    if (S && lx >= S.x0 && lx <= S.x1 && lz >= S.z0 && lz <= S.z1)
      cand(b.gy + S.h * E.clamp((S.z1 - lz) / (S.z1 - S.z0), 0, 1));
  }
  for (const r of W.wsurf) {
    const dx = x - r.x,
      dz = z - r.z,
      lx = dx * r.c - dz * r.s,
      lz = dx * r.s + dz * r.c;
    if (Math.abs(lx) <= r.w / 2 && Math.abs(lz) <= r.d / 2) cand(r.y);
  }
  return best > -1e8 ? best : th;
}
/** Push the walker out of walls and trees (radius 0.38 m). */
export function collide(W: WalkData, p: T.Vector3): void {
  const r = 0.38,
    y0 = p.y + 0.3,
    y1 = p.y + 1.75;
  for (let it = 0; it < 2; it++) {
    for (const q of W.segs) {
      if (q[4] >= y1 || q[5] <= y0) continue;
      const ax = q[0],
        az = q[1],
        bx = q[2],
        bz = q[3];
      if (
        Math.min(ax, bx) - r > p.x ||
        Math.max(ax, bx) + r < p.x ||
        Math.min(az, bz) - r > p.z ||
        Math.max(az, bz) + r < p.z
      )
        continue;
      const vx = bx - ax,
        vz = bz - az,
        l2 = vx * vx + vz * vz || 1e-6;
      let t = ((p.x - ax) * vx + (p.z - az) * vz) / l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = ax + vx * t,
        qz = az + vz * t,
        dx = p.x - qx,
        dz = p.z - qz,
        d = Math.hypot(dx, dz);
      if (d < r) {
        if (d < 1e-5) {
          p.x += r;
          continue;
        }
        p.x = qx + (dx / d) * r;
        p.z = qz + (dz / d) * r;
      }
    }
    for (const [tx, tz, tr] of W.trees) {
      const dx = p.x - tx,
        dz = p.z - tz;
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
      const d = Math.hypot(dx, dz),
        m = tr + 0.3;
      if (d < m && d > 1e-5) {
        p.x = tx + (dx / d) * m;
        p.z = tz + (dz / d) * m;
      }
    }
  }
}
/** Start point just inside the front door of a building. */
export function spawnAt(p: Place): Spawn {
  const g = p.g!,
    c = Math.cos(p.ry),
    s = Math.sin(p.ry),
    lx = p.o.door || 0,
    lz = p.o.d / 2 - 1.2;
  return {
    p: new T.Vector3(
      g.position.x + lx * c + lz * s,
      g.position.y + 0.05,
      g.position.z - lx * s + lz * c,
    ),
    yaw: p.ry,
  };
}
export function walkStart(sp?: Spawn): void {
  const st = S[state.cur];
  if (!st) return;
  clearInside(st);
  state.tw = null;
  WK.on = true;
  oc.enabled = false;
  cam.rotation.order = 'YXZ';
  cam.near = 0.06;
  cam.updateProjectionMatrix();
  const W = walkData(st);
  if (sp) {
    WK.p.copy(sp.p);
    WK.yaw = sp.yaw;
  } else if (st.ctx.spawn) {
    const q = st.ctx.spawn;
    WK.p.set(q.x, 0, q.z);
    WK.yaw = q.yaw;
    WK.p.y = groundAt(st, W, q.x, q.z, 1e4);
  } else {
    const s0 = (st.v.shots || []).find((q): q is ViewShot => !q.ins) || {
      p: [0, 0, 0],
      g: [0, 0, -1],
    };
    WK.p.set(s0.p[0], 0, s0.p[2]);
    WK.yaw = Math.atan2(-(s0.g[0] - s0.p[0]), -(s0.g[2] - s0.p[2]));
    WK.p.y = st.ctx.H(s0.p[0], s0.p[2]);
  }
  if (!sp) collide(W, WK.p);
  WK.pitch = 0;
  WK.vy = 0;
  WK.ground = true;
  WK.inB = undefined;
  $('hud').hidden = false;
  $('stage').classList.add('walking');
  $('walkb').setAttribute('aria-pressed', 'true');
  $('walkb').textContent = 'Stop walking';
  $('fsWalk').textContent = 'Stop walking';
  const r = $('stage').getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight)
    $('stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
}
export function walkStop(): void {
  if (!WK.on) return;
  WK.on = false;
  WK.keys = {};
  WK.joy.x = WK.joy.y = 0;
  try {
    if (document.pointerLockElement) document.exitPointerLock();
  } catch {
    /* pointer lock already gone */
  }
  cam.rotation.order = 'XYZ';
  cam.near = 0.3;
  cam.updateProjectionMatrix();
  const d = new T.Vector3(
    -Math.sin(WK.yaw) * Math.cos(WK.pitch),
    Math.sin(WK.pitch),
    -Math.cos(WK.yaw) * Math.cos(WK.pitch),
  );
  oc.target.copy(cam.position).addScaledVector(d, 2);
  oc.minDistance = 0.5;
  oc.enabled = true;
  oc.update();
  $('hud').hidden = true;
  $('stage').classList.remove('walking');
  $('walkb').setAttribute('aria-pressed', 'false');
  $('walkb').textContent = 'Walk around (WASD)';
  $('fsWalk').textContent = 'Walk';
  const st = S[state.cur];
  if (st) st.pool.forEach((l) => (l.intensity = 0));
}
/** Light the rooms of the building and floor the walker is in. */
export function walkLights(st: TownState, W: WalkData): void {
  const p = WK.p;
  let hit: WalkBuilding | null = null,
    fl = 0;
  for (const b of W.blds) {
    if (!b.rooms.length) continue;
    const dx = p.x - b.gx,
      dz = p.z - b.gz,
      lx = dx * b.c - dz * b.s,
      lz = dx * b.s + dz * b.c;
    if (Math.abs(lx) < b.w / 2 + 1 && Math.abs(lz) < b.d / 2 + 1) {
      hit = b;
      fl = Math.min(b.fl - 1, Math.max(0, Math.floor((p.y - b.gy + 0.6) / b.h)));
      break;
    }
  }
  const key = hit ? hit.p.n + fl : '';
  if (key === WK.inB) return;
  WK.inB = key;
  const rooms = hit
    ? hit.rooms
        .filter((r) => r.fi === fl)
        .sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))
    : [];
  st.pool.forEach((l, i) => {
    const r = rooms[i];
    if (!r) {
      l.intensity = 0;
      return;
    }
    l.position.copy(
      hit!.g.localToWorld(new T.Vector3((r.x0 + r.x1) / 2, r.y + hit!.h - 0.8, (r.z0 + r.z1) / 2)),
    );
    l.intensity = 0.95;
  });
}
export function walkTick(dt: number): void {
  const st = S[state.cur],
    W = walkData(st),
    k = WK.keys,
    p = WK.p;
  let fx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + WK.joy.x,
    fz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + WK.joy.y;
  const len = Math.hypot(fx, fz);
  if (len > 1) {
    fx /= len;
    fz /= len;
  }
  const sp = k.ShiftLeft || k.ShiftRight ? 6.2 : 3.2,
    sy = Math.sin(WK.yaw),
    cy = Math.cos(WK.yaw),
    vx = (-sy * fz + cy * fx) * sp,
    vz = (-cy * fz - sy * fx) * sp,
    n = Math.max(1, Math.ceil((dt * sp) / 0.15));
  for (let i = 0; i < n; i++) {
    p.x += (vx * dt) / n;
    p.z += (vz * dt) / n;
    collide(W, p);
    const g = groundAt(st, W, p.x, p.z, p.y);
    if (WK.ground && g > p.y - 0.6 && g <= p.y + 0.55) p.y = g;
  }
  if (k.Space && WK.ground) {
    WK.vy = 6.2;
    WK.ground = false;
  }
  WK.vy -= 20 * dt;
  p.y += WK.vy * dt;
  const g = groundAt(st, W, p.x, p.z, p.y);
  if (p.y <= g) {
    p.y = g;
    WK.vy = 0;
    WK.ground = true;
  } else if (WK.ground && WK.vy <= 0 && p.y - g < 0.6) {
    p.y = g;
    WK.vy = 0;
  } else WK.ground = false;
  if (p.y < -50) {
    walkStart();
  }
  const bob =
    WK.ground && len > 0.1 ? Math.sin(performance.now() / (sp > 4 ? 90 : 130)) * 0.035 : 0;
  cam.position.set(p.x, p.y + 1.62 + bob, p.z);
  cam.rotation.set(WK.pitch, WK.yaw, 0, 'YXZ');
  oc.target.set(p.x - sy * 2, p.y + 1.6, p.z - cy * 2);
  if (WK.fr++ % 10 === 0) walkLights(st, W);
}
debug.__walk = { WK, walkStart, S: () => S[state.cur], spawnAt };
