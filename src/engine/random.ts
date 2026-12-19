/* Seeded random numbers and small math helpers. */

/** Seed of the world random stream (`R`). Reset per town with `seed`. */
let s0 = 1;
/** Seed of the texture random stream (`TR`). Never reset, so textures stay stable. */
let t0 = 99;

/** One step of mulberry32: returns the next seed and a number in [0, 1). */
const rng = (s: number): [number, number] => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
};

/** World random number in [0, 1). */
export const R = (): number => {
  const r = rng(s0);
  s0 = r[0];
  return r[1];
};

/** Texture random number in [0, 1). */
export const TR = (): number => {
  const r = rng(t0);
  t0 = r[0];
  return r[1];
};

export const seed = (n: number): void => {
  s0 = n | 0;
};

/** World random number in [a, b). */
export const rr = (a: number, b: number): number => a + (b - a) * R();
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** Smoothstep on [0, 1]. */
export const sm = (t: number): number => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
