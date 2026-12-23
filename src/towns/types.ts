/* Data shapes of a town definition and the context its `build` fills in. */
import type * as T from 'three';
import type { Box, HouseOpts, Interior, Pad, Room } from '../engine';
import type { ColSeg, Collector } from '../interior/collision';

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
  glass?: T.MeshBasicMaterial;
}

/** Rising sprites from one source: smoke. */
export interface PuffSource {
  ms: T.Sprite[];
  pos: number[];
  ph: number;
  o: { n?: number; c?: number; size: number; h: number; a: number; sp: number };
}

/** A walkable rectangle in world space (bridge deck). */
export interface WorldSurf {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  c: number;
  s: number;
}

export type Point3 = [x: number, y: number, z: number];

/** Lamp at the door. `side` and `forward` are offsets from the middle of the front wall. */
export type DoorLamp = [
  side: number,
  forward: number,
  height: number,
  color: number,
  intensity: number,
  distance: number,
];

/** A building as planned, before its model and rooms are loaded. Plain data. */
export interface BuildingPlan {
  n: string;
  beds: number;
  who: string;
  x: number;
  z: number;
  ry: number;
  o: HouseOpts;
  /** Pad height. */
  gy?: number;
  /** Pad falloff in metres. */
  f?: number;
  /** Fixed floor height (instead of `gy + gh`). */
  floor?: number;
  piles?: boolean;
  pad?: boolean;
  lamp?: DoorLamp;
  lampId?: string;
  lampModel?: string;
}

/** Staircase footprint and climb height. */
export interface Stair extends Box {
  h: number;
}

/** Measured bounds of one piece of furniture on floor `fi`. */
export interface Fixture extends Box {
  kind: string;
  id: string;
  fi: number;
  /** Floor, row and column of its room, such as `0-1-0`. */
  room: string;
  sleeps: number;
}

/** Rooms, furniture and collision in building-local metres. Plain data. */
export interface BuildingData extends Collector {
  rooms: Room[];
  fixtures: Fixture[];
  stair: Stair | null;
  /** Chimney tops. */
  smoke: Point3[];
  /** Height of the highest point. */
  top: number;
  /** Sleeping places among the fixtures. */
  sleeps: number;
}

/** Three.js groups of a building. The cutaway hides `roof` and `up`, both inside `group`. */
export interface BuildingModel {
  group: T.Group;
  roof: T.Group;
  up: T.Group;
}

/** A building standing in the town. Everything except `model` is plain data. */
export interface BuildingPlace extends BuildingPlan {
  kind: 'building';
  /** Number on the plan, from 1. */
  no: number;
  /** Floor height. */
  y: number;
  data: BuildingData;
  model: BuildingModel;
}

/** A marked spot on the plan that is not a building. */
export interface MarkPlace {
  kind: 'mark';
  n: string;
  x: number;
  z: number;
  note: string;
  /** Radius of the ring on the plan. */
  r: number;
}

export type Place = BuildingPlace | MarkPlace;

/** A pine trunk and its scale. */
export interface Pine {
  x: number;
  z: number;
  s: number;
}

/** A road or path on the plan. */
export interface PlanLine {
  pts: number[][];
  w: number;
  c: string;
}

/** The land and its obstacles in world metres. Holds no Three.js objects. */
export interface WorldData {
  /** Ground height with street levelling and pads. */
  H: HeightFn;
  /** Water surface height, or -1e9 where there is no water. */
  W?: HeightFn;
  /** Ground colour. */
  C: ColorFn;
  pads?: Pad[];
  trees: Pine[];
  /** Where the horses stand. */
  obst: Point3[];
  lines: PlanLine[];
  /** World collision segments for walk mode. */
  wcol?: ColSeg[];
  wsurf?: WorldSurf[];
  spawn?: { x: number; z: number; yaw: number };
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
}

/** What a town's `build` receives and fills in. */
export interface TownCtx extends WorldData {
  root: T.Scene;
  lamps: Lamp[];
  anim: ((t: number) => void)[];
  puffs: PuffSource[];
  places: Place[];
  smoke: T.Vector3[];
  shots: Shot[];
  /** Far range and near range materials, recoloured per mood. */
  rn?: T.MeshBasicMaterial;
  rf?: T.MeshBasicMaterial;
  cl?: T.Sprite[];
  water?: T.MeshPhongMaterial;
}

export interface TownDef {
  name: string;
  seed: number;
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
  build(ctx: TownCtx): void;
}
