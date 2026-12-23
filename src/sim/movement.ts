/* Walking rules shared by the player and residents. Runs in the browser and Node. */
import type { HeightFn } from '../towns';
import { clamp01, climb, contains, toLocal, type WalkMap } from './walk-map';

/** One moving person. `position` is at the feet. */
export interface Walker {
  position: { x: number; y: number; z: number };
  verticalSpeed: number;
  onGround: boolean;
}

/** What the walker wants to do in one step. */
export interface WalkIntent {
  /** World direction, with a length from 0 to 1. */
  x: number;
  z: number;
  /** Speed in m/s at full length. */
  speed: number;
  jump: boolean;
}

export const BODY_RADIUS = 0.38;
/** The body blocks between these heights above the feet. Lower walls can be stepped over. */
export const BODY_BOTTOM = 0.3;
export const BODY_TOP = 1.75;
/** Highest step up. */
export const STEP_HEIGHT = 0.55;
/** Deepest step down without falling. */
export const STEP_DOWN = 0.6;
/** Upward speed of a jump in m/s. */
export const JUMP_SPEED = 6.2;
/** In m/s². */
export const GRAVITY = 20;

/** Clearance from trunks and horses, tighter than walls. */
const OBSTACLE_CLEARANCE = 0.3;
/** Obstacles further away on either axis are skipped. */
const OBSTACLE_RANGE = 3;
/** Longest move between two wall checks. */
const MAX_MOVE = 0.15;
/** Passes over all walls, so that being pushed out of one does not end inside another. */
const COLLISION_PASSES = 2;
/** Below this distance there is no usable push direction. */
const TOUCHING = 1e-5;

/** Highest ground, floor or stair under (x, z) that the feet can step onto. */
export function groundAt(
  map: WalkMap,
  terrain: HeightFn,
  x: number,
  z: number,
  feet: number,
): number {
  const land = terrain(x, z);
  let best = -Infinity;
  const consider = (y: number) => {
    if (y <= feet + STEP_HEIGHT && y > best) best = y;
  };
  consider(land);
  for (const building of map.buildings) {
    const { y, reach, surfaces, stair } = building;
    const dx = x - building.x,
      dz = z - building.z;
    if (dx * dx + dz * dz > reach * reach) continue;
    const [lx, lz] = toLocal(building, x, z);
    const onStair = stair !== null && contains(stair, lx, lz);
    for (const [x0, x1, z0, z1, height, upper] of surfaces) {
      // The upper floor is open above the stair.
      if (upper && onStair) continue;
      if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1) consider(y + height);
    }
    if (onStair) consider(y + climb(stair, lz));
  }
  for (const platform of map.platforms) {
    const [lx, lz] = toLocal(platform, x, z);
    if (Math.abs(lx) <= platform.w / 2 && Math.abs(lz) <= platform.d / 2) consider(platform.y);
  }
  // Below everything, return to the land.
  return best > -Infinity ? best : land;
}

/** Push a body with its feet at `position` out of walls, trees and horses. Routes ask for more room. */
export function collide(map: WalkMap, position: Walker['position'], radius = BODY_RADIUS): void {
  const bottom = position.y + BODY_BOTTOM,
    top = position.y + BODY_TOP;
  for (let pass = 0; pass < COLLISION_PASSES; pass++) {
    for (const [ax, az, bx, bz, y0, y1] of map.walls) {
      if (y0 >= top || y1 <= bottom) continue;
      if (
        Math.min(ax, bx) - radius > position.x ||
        Math.max(ax, bx) + radius < position.x ||
        Math.min(az, bz) - radius > position.z ||
        Math.max(az, bz) + radius < position.z
      )
        continue;
      const wallX = bx - ax,
        wallZ = bz - az,
        lengthSq = wallX * wallX + wallZ * wallZ || 1e-6;
      const along = clamp01(((position.x - ax) * wallX + (position.z - az) * wallZ) / lengthSq);
      const nearX = ax + wallX * along,
        nearZ = az + wallZ * along,
        dx = position.x - nearX,
        dz = position.z - nearZ,
        distance = Math.hypot(dx, dz);
      if (distance >= radius) continue;
      if (distance < TOUCHING) {
        position.x += radius;
        continue;
      }
      position.x = nearX + (dx / distance) * radius;
      position.z = nearZ + (dz / distance) * radius;
    }
    for (const { x, z, radius: trunk } of map.obstacles) {
      const dx = position.x - x,
        dz = position.z - z;
      if (Math.abs(dx) > OBSTACLE_RANGE || Math.abs(dz) > OBSTACLE_RANGE) continue;
      const distance = Math.hypot(dx, dz),
        clearance = trunk + OBSTACLE_CLEARANCE;
      if (distance < clearance && distance > TOUCHING) {
        position.x = x + (dx / distance) * clearance;
        position.z = z + (dz / distance) * clearance;
      }
    }
  }
}

/** Move a walker by `dt` seconds. Updates `walker` in place. */
export function stepWalker(
  walker: Walker,
  intent: WalkIntent,
  dt: number,
  map: WalkMap,
  terrain: HeightFn,
): void {
  const { position } = walker;
  const vx = intent.x * intent.speed,
    vz = intent.z * intent.speed,
    moves = Math.max(1, Math.ceil((dt * intent.speed) / MAX_MOVE));
  for (let i = 0; i < moves; i++) {
    position.x += (vx * dt) / moves;
    position.z += (vz * dt) / moves;
    collide(map, position);
    const ground = groundAt(map, terrain, position.x, position.z, position.y);
    if (walker.onGround && ground > position.y - STEP_DOWN && ground <= position.y + STEP_HEIGHT)
      position.y = ground;
  }
  if (intent.jump && walker.onGround) {
    walker.verticalSpeed = JUMP_SPEED;
    walker.onGround = false;
  }
  walker.verticalSpeed -= GRAVITY * dt;
  position.y += walker.verticalSpeed * dt;
  const ground = groundAt(map, terrain, position.x, position.z, position.y);
  if (position.y <= ground) {
    position.y = ground;
    walker.verticalSpeed = 0;
    walker.onGround = true;
  } else if (walker.onGround && walker.verticalSpeed <= 0 && position.y - ground < STEP_DOWN) {
    // Stay on the ground when walking downhill.
    position.y = ground;
    walker.verticalSpeed = 0;
  } else walker.onGround = false;
}
