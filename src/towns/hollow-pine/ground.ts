/* River and street lines and the height of the ground. The server evaluates this file too, so keep Three.js out. */
import { near, pads, path, type Pad } from '../../engine/heights';
import { clamp, lerp, sm } from '../../engine/random';
import type { HeightFn } from '../types';

export const riverCenterX = (z: number) => 12 * Math.sin(z * 0.025) + 8;
export const streetCenterX = (z: number) => riverCenterX(z) - 32;
/** Change in the street's x per metre of z. */
export const streetBend = (z: number) => 0.3 * Math.cos(z * 0.025);
/** Height of the flat bench beside the river. */
export const valleyHeight = (z: number) => 2 - z * 0.035;
export const waterHeight = (z: number) => valleyHeight(z) - 1.3;

export const groundNoise = (x: number, z: number) =>
  Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06 - 0.7) +
  0.5 * Math.sin(x * 0.17 - z * 0.13 + 2) +
  0.25 * Math.sin(x * 0.41 + z * 0.37);

/** Height before the street and building pads are levelled. */
export const naturalHeight: HeightFn = (x, z) => {
  const offset = x - riverCenterX(z),
    fromRiver = Math.abs(offset),
    bench = valleyHeight(z);
  if (fromRiver < 5) return waterHeight(z) - 1.2 + (fromRiver / 5) ** 2 * 0.6;
  if (fromRiver < 9) return lerp(waterHeight(z) - 0.6, bench, sm((fromRiver - 5) / 4));
  const pastBank = fromRiver - 9;
  if (offset < 0)
    return (
      bench +
      pastBank * 0.07 +
      Math.max(0, pastBank - 52) * 0.75 +
      groundNoise(x, z) * 0.5 * sm(clamp(pastBank / 20, 0, 1))
    );
  return bench + pastBank * 0.22 + Math.max(0, pastBank - 30) * 0.55 + groundNoise(x, z) * 0.8;
};

export const street = path([-68, -50, -30, -10, 10, 30].map((z) => [streetCenterX(z), z]));

/** Height the walker stands on outdoors, with the street and `list` levelled. */
export const groundHeight =
  (list: Pad[]): HeightFn =>
  (x, z) => {
    let height = naturalHeight(x, z);
    const nearest = near(street, x, z);
    if (nearest.d < 8) {
      const t = sm(clamp((nearest.d - 5) / 3, 0, 1));
      height = lerp(naturalHeight(nearest.x, nearest.z), height, t);
    }
    return pads(x, z, height, list);
  };
