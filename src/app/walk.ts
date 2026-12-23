import * as T from 'three';
import * as E from '../engine';
import { clearInside, lightRooms } from './buildings';
import { debug } from './debug';
import { $, reduce } from './dom';
import { endFollow } from './follow';
import { town, cam, oc, state } from './state';
import { collide, groundAt, stepWalker } from '../sim/movement';
import { buildWalkMap, startInside } from '../sim/walk-map';
import type { Room } from '../engine';
import type { WalkMap } from '../sim/walk-map';
import type { BuildingPlace, Stair, ViewShot, WorldSurf } from '../towns';
import type { TownState } from './types';

/* Walk mode: input, first-person camera, HUD and room lights. The walking rules are in src/sim. */

/** A building with its walk frame, for the room lights and the walk test. */
interface WalkBuilding {
  p: BuildingPlace;
  g: T.Group;
  /** cos and sin of the building rotation. */
  c: number;
  s: number;
  gx: number;
  gy: number;
  gz: number;
  stair: Stair | null;
  h: number;
  fl: number;
  rooms: Room[];
  w: number;
  d: number;
}

/** Walk data of a town, built once on the first walk. */
export interface WalkData {
  map: WalkMap;
  blds: WalkBuilding[];
  wsurf: WorldSurf[];
}

/** Where and how the walker starts. */
export interface Spawn {
  p: T.Vector3;
  yaw: number;
}

const player = { position: new T.Vector3(), verticalSpeed: 0, onGround: true };

/** Walk mode state. `p` is the feet position of the player. */
export const WK = {
  on: false,
  p: player.position,
  get vy() {
    return player.verticalSpeed;
  },
  get ground() {
    return player.onGround;
  },
  yaw: 0,
  pitch: 0,
  keys: {} as Record<string, boolean>,
  joy: { x: 0, y: 0, id: null as number | null },
  lookId: null as number | null,
  drag: false,
  /** Building and floor the walker is in, to switch the room lights only on change. */
  inB: undefined as string | undefined,
  fr: 0,
};

export function walkData(st: TownState): WalkData {
  if (st.walk) return st.walk;
  const map = buildWalkMap(st.list, st.ctx);
  const blds = st.list.map((p, i): WalkBuilding => {
    const { x: gx, y: gy, z: gz, c, s, stair } = map.buildings[i];
    return {
      p,
      g: p.model.group,
      c,
      s,
      gx,
      gy,
      gz,
      stair,
      h: p.o.h ?? E.HOUSE_DEFAULTS.h,
      fl: p.o.fl || 1,
      rooms: p.data.rooms,
      w: p.o.w,
      d: p.o.d,
    };
  });
  return (st.walk = { map, blds, wsurf: map.platforms });
}
/** Start point just inside the front door of a building. */
export function spawnAt(p: BuildingPlace): Spawn {
  const { position, yaw } = startInside(p);
  return { p: new T.Vector3(position.x, position.y, position.z), yaw };
}
export function walkStart(sp?: Spawn): void {
  const st = town;
  if (!st) return;
  endFollow();
  clearInside(st);
  state.tw = null;
  WK.on = true;
  oc.enabled = false;
  cam.rotation.order = 'YXZ';
  cam.near = 0.06;
  cam.updateProjectionMatrix();
  const { map } = walkData(st);
  if (sp) {
    WK.p.copy(sp.p);
    WK.yaw = sp.yaw;
  } else if (st.ctx.spawn) {
    const q = st.ctx.spawn;
    WK.p.set(q.x, 0, q.z);
    WK.yaw = q.yaw;
    WK.p.y = groundAt(map, st.ctx.H, q.x, q.z, 1e4);
  } else {
    const s0 = st.ctx.shots.find((q): q is ViewShot => !q.ins) || {
      p: [0, 0, 0],
      g: [0, 0, -1],
    };
    WK.p.set(s0.p[0], 0, s0.p[2]);
    WK.yaw = Math.atan2(-(s0.g[0] - s0.p[0]), -(s0.g[2] - s0.p[2]));
    WK.p.y = st.ctx.H(s0.p[0], s0.p[2]);
  }
  if (!sp) collide(map, WK.p);
  WK.pitch = 0;
  player.verticalSpeed = 0;
  player.onGround = true;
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
export function resetJoystick(): void {
  WK.joy.id = null;
  WK.joy.x = WK.joy.y = 0;
  $<HTMLElement>('joy').querySelector('span')!.style.transform = '';
}

export function resetWalkInput(): void {
  WK.keys = {};
  WK.drag = false;
  WK.lookId = null;
  resetJoystick();
}

export function walkStop(): void {
  if (!WK.on) return;
  WK.on = false;
  resetWalkInput();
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
  const st = town;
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
  lightRooms(st, hit?.p, fl);
}
export function walkTick(dt: number): void {
  const st = town,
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
    intent = { x: -sy * fz + cy * fx, z: -cy * fz - sy * fx, speed: sp, jump: k.Space };
  stepWalker(player, intent, dt, W.map, st.ctx.H);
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
debug.__walk = { WK, walkStart, S: () => town, spawnAt };
