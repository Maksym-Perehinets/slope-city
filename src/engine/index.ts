/* The pixel-3D engine: seeded random, pixel textures, materials, geometry, terrain, building kit, props, sky and renderer. */
export { R, clamp, lerp, rr, seed, sm } from './random';
export { tex } from './textures';
export { material } from './materials';
export { add, bx, cyl, grp, mesh, pl, prism, rot2 } from './geometry';
export { along, near, pads, path } from './heights';
export { facing, terrain } from './terrain';
export { bake } from './bake';
export type { HeightFn } from './props';
export {
  barrel,
  boardwalk,
  boat,
  crate,
  fence,
  grave,
  lantern,
  line,
  wagon,
  wheel,
  windmill,
  wtower,
} from './props';
export { horse, person } from './figures';
export type { HorseOpts, PersonOpts } from './figures';
export { scatter, trees } from './vegetation';
export type { TreeOpts, TreeSpot } from './vegetation';
export { clouds, puffs, range, sky, wisps } from './sky';
export { view } from './renderer';
export { relief } from './relief';
export { addDoor, addWindow, house, HOUSE_DEFAULTS, put } from './building';
export type { MatKey } from './materials';
export type { Vec2 } from './geometry';
export type { Pad, Path } from './heights';
export type * from './types';
