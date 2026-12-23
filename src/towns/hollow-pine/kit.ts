/* Small helpers shared by the town parts. */
import * as T from 'three';
import * as E from '../../engine';
import type { BuildingPlan, Lamp, TownCtx } from '../types';

type Site = Pick<BuildingPlan, 'x' | 'z' | 'ry'>;

/** World x and z of a point given in a place's local metres. */
export function toWorld(place: Site, x: number, z: number): E.Vec2 {
  const [dx, dz] = E.rot2(x, z, place.ry);
  return [place.x + dx, place.z + dz];
}

export function addLamp(
  ctx: TownCtx,
  x: number,
  y: number,
  z: number,
  color: number,
  intensity: number,
  distance: number,
  flicker: Lamp['fl'] = 1,
): Lamp {
  const light = new T.PointLight(color, intensity, distance, 1.3);
  light.position.set(x, y, z);
  ctx.root.add(light);
  const lamp: Lamp = { l: light, b: intensity, fl: flicker };
  ctx.lamps.push(lamp);
  return lamp;
}

/** A glowing lantern that casts no light of its own. */
export function addLantern(parent: T.Object3D, x: number, y: number, z: number, yaw = 0) {
  E.add(parent, E.model('pine-knot-lamp'), x, y, z, 0, yaw);
}

/** Too high to jump over, even from a slope above, so nobody lands between the sides of a box. */
const NO_JUMP = 4;
/** Barriers reach below the ground, for walkers who stand lower on a slope. */
const FOOTING = 1;

/** Stop walkers along a line between two points in the local metres of `site`. */
export function solidLine(ctx: TownCtx, site: Site, from: E.Vec2, to: E.Vec2, height = NO_JUMP) {
  const [ax, az] = toWorld(site, ...from),
    [bx, bz] = toWorld(site, ...to),
    a = ctx.H(ax, az),
    b = ctx.H(bx, bz);
  (ctx.wcol ||= []).push([ax, az, bx, bz, Math.min(a, b) - FOOTING, Math.max(a, b) + height]);
}

/** Stop walkers at a post in the local metres of `site`. */
export function solidPost(ctx: TownCtx, site: Site, x = 0, z = 0) {
  // Not a single point, because a wall needs a direction.
  solidLine(ctx, site, [x - 0.02, z], [x + 0.02, z]);
}

/** Stop walkers around a footprint in the local metres of `site`. */
export function solidBox(ctx: TownCtx, site: Site, { x0, x1, z0, z1 }: E.Box, height = NO_JUMP) {
  solidLine(ctx, site, [x0, z0], [x1, z0], height);
  solidLine(ctx, site, [x1, z0], [x1, z1], height);
  solidLine(ctx, site, [x1, z1], [x0, z1], height);
  solidLine(ctx, site, [x0, z1], [x0, z0], height);
}

/** A footprint of `w` by `d` metres around the middle of `site`. */
export const around = (w: number, d: number): E.Box => ({
  x0: -w / 2,
  x1: w / 2,
  z0: -d / 2,
  z1: d / 2,
});

/** A fence that stops walkers. Short barriers follow the slope from post to post. */
export function addFence(
  ctx: TownCtx,
  ground: E.HeightFn,
  points: E.Vec2[],
  options: { h: number; m: E.MatKey; picket?: boolean },
) {
  E.fence(ctx.root, ground, points, options);
  const spacing = 2.4;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1],
      [bx, bz] = points[i],
      sections = Math.ceil(Math.hypot(bx - ax, bz - az) / spacing);
    const post = (n: number): E.Vec2 => [
      ax + ((bx - ax) * n) / sections,
      az + ((bz - az) * n) / sections,
    ];
    for (let n = 0; n < sections; n++)
      solidLine(ctx, { x: 0, z: 0, ry: 0 }, post(n), post(n + 1), options.h);
  }
}
