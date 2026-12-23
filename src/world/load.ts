/* The saved town with its height functions, for the server. No Three.js here. */
import { groundHeight, waterHeight } from '../towns/hollow-pine/ground';
import { parseWorld } from './format';

export type LoadedWorld = ReturnType<typeof loadWorld>;

export function loadWorld(value: unknown) {
  const world = parseWorld(value);
  const land = {
    ...world.land,
    /** Ground and water height at (x, z), as in `WorldData`. */
    H: groundHeight(world.land.pads),
    W: (_x: number, z: number) => waterHeight(z),
  };
  return { ...world, land };
}
