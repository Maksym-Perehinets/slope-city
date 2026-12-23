/* Small helpers shared by the town parts. */
import * as T from 'three';
import * as E from '../../engine';
import type { BuildingPlan, Lamp, TownCtx } from '../types';

/** World x and z of a point given in a place's local metres. */
export function toWorld(place: Pick<BuildingPlan, 'x' | 'z' | 'ry'>, x: number, z: number): E.Vec2 {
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
