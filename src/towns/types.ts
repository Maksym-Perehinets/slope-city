/* Data shapes of a town definition and the context its `build` fills in. */
import type * as T from 'three';
import type { HouseOpts, Interior, Pad } from '../engine';
import type { ColSeg } from '../interior/collision';

/** Height at (x, z). */
export type { HeightFn } from '../engine';
import type { HeightFn } from '../engine';
/** Terrain vertex colour from position and normal y: [r, g, b] in 0..1. */
export type ColorFn = (x: number, y: number, z: number, ny: number) => number[];

/** A visitor group without beds in town: [who, how many, when, story]. */
export type Visitor = [who: string, count: string, when: string, text: string];

export interface TownInteriors {
  visitors: Visitor[];
  /** Interior of each building, keyed by the building name in the town spec. */
  buildings: Record<string, Interior>;
}

/** Lamp light. `fl` is the flicker: 'p' pulses, truthy flickers, 0 is steady. `b` is the base intensity. */
export interface Lamp {
  l: T.PointLight;
  b: number;
  fl: number | string;
}

/** Rising sprites from one source: smoke, steam or mist. */
export interface PuffSource {
  ms: T.Sprite[];
  pos: number[];
  ph: number;
  o: { n?: number; c?: number; size: number; h: number; a: number; sp: number; mist?: boolean };
}

export interface Wisp {
  s: T.Sprite;
  p: number[];
  ph: number;
}

/** A walkable rectangle in world space (bridge deck, boardwalk). */
export interface WorldSurf {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  c: number;
  s: number;
}

/** Building options of a place: `w` and `d` are always set, the rest falls back to `house()` defaults. */
export type PlaceOpts = Partial<HouseOpts> & Pick<HouseOpts, 'w' | 'd'>;

/**
 * A place on the plan: a building (from the town spec) or a marked spot (`mark`).
 * `build` adds `y`, `top` and `g`; the page numbers the buildings in `no`.
 */
export interface Place {
  n: string;
  beds: number | null;
  who: string;
  x: number;
  z: number;
  ry: number;
  o: PlaceOpts;
  /** Pad height. */
  gy?: number;
  /** Pad falloff in metres. */
  f?: number;
  /** Fixed floor height (instead of `gy + gh`). */
  floor?: number;
  piles?: boolean;
  pad?: boolean;
  /** Lamp at the door: [x, z offset, y, colour, intensity, distance]. */
  lamp?: number[];
  y?: number;
  top?: number;
  g?: T.Group;
  no?: number;
  mark?: boolean;
  note?: string;
  r?: number;
}

interface ShotBase {
  /** Title and caption. */
  n: string;
  t: string;
  /** Mood key. */
  m: string;
}

/** A camera shot from position `p` to target `g`: [x, y above ground, z]. */
export interface ViewShot extends ShotBase {
  p: number[];
  g: number[];
  /** `p` and `g` y values are absolute, not above ground. */
  abs?: boolean;
  ins?: undefined;
}

/** A view inside a building: cutaway (`cut`) or standing inside (`eye`) on floor `fl`. */
export interface InsideShot extends ShotBase {
  ins: { n: string; mode: 'cut' | 'eye'; fl?: number };
}

export type Shot = ViewShot | InsideShot;

/** Light, fog, sky and post-process settings of one mood. */
export interface Mood {
  n: string;
  top: string;
  hor: string;
  low: string;
  fog: string;
  fn: number;
  ff: number;
  sun: string;
  si: number;
  /** Sun direction. */
  sd: [number, number, number];
  hs: string;
  hg: string;
  hi: number;
  /** Lamp level. */
  pl: number;
  win: string;
  disk: string | 0;
  stars: number;
  rn: string;
  rf: string;
  cl: string;
  lift: [number, number, number];
  sat: number;
  /** Posterize levels. */
  lv: number;
  /** Dither strength. */
  dz: number;
  water: string;
  wi: number;
}

/** What a town's `build` receives and fills in. */
export interface TownCtx {
  root: T.Scene;
  lamps: Lamp[];
  anim: ((t: number) => void)[];
  puffs: PuffSource[];
  wisps: Wisp[];
  places: Place[];
  smoke: T.Vector3[];
  /** Ground height with street levelling and pads. */
  H: HeightFn;
  /** Water surface height, or -1e9 where there is no water. */
  W?: HeightFn;
  pads?: Pad[];
  shots: Shot[];
  /** Far range and near range materials, recoloured per mood. */
  rn?: T.MeshBasicMaterial;
  rf?: T.MeshBasicMaterial;
  cl?: T.Sprite[];
  water?: T.MeshPhongMaterial;
  /** World collision segments for walk mode. */
  wcol?: ColSeg[];
  wsurf?: WorldSurf[];
  spawn?: { x: number; z: number; yaw: number };
}

export interface TownDef {
  id: string;
  name: string;
  tag: string;
  seed: number;
  /** Accent colour of the page. */
  acc: string;
  look: string;
  weird: string;
  elev: string;
  /** Plan extent: square from (x0, z0) with side `size`. */
  ext: { x0: number; z0: number; size: number };
  /** Half size of the sun shadow box. */
  sun: number;
  mapWater?: string;
  moods: Record<string, Mood>;
  /** Rooms of every building and the visitors without beds. */
  interiors: TownInteriors;
  /** Filled by `build`. */
  shots?: Shot[];
  build(ctx: TownCtx): void;
}
