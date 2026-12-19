/* Shared data shapes of the building kit and the interiors. Units are metres. */
import type { MatKey } from './materials';

/** A room: [name, width share of the row, contents text, beds]. Keywords in name and text pick the furniture. */
export type RoomSpec = [name: string, share: number, text: string, beds?: number];

/** One row of rooms across the building. `h` is the depth share of the floor; the front row comes first. */
export interface RoomRow {
  h: number;
  r: RoomSpec[];
}

export interface FloorSpec {
  /** Floor name, e.g. "Ground floor". */
  n: string;
  rows: RoomRow[];
}

/** Interior of one building, from `interiors.ts`. */
export interface Interior {
  building: string;
  role: string;
  why: string;
  fl: FloorSpec[];
}

/** Front porch. `two` gives it an upper deck. */
export interface Porch {
  d?: number;
  w?: number;
  h?: number;
  m?: MatKey;
  rail?: boolean;
  two?: boolean;
}

/** Lean-to shed on one side. */
export interface Lean {
  side?: 'L' | 'R';
  w?: number;
  d?: number;
  m?: MatKey;
}

export type RoofKind = 'gable' | 'flat' | 'hip' | 'shed' | 'false' | (string & {});

/** Options of `house`. Local origin is the floor centre; the front faces +z. */
export interface HouseOpts {
  /** Shared identifier for the building’s authored props. */
  assetId?: string;
  w: number;
  d: number;
  /** Storey height. */
  h: number;
  /** Number of floors. */
  fl: number;
  wall: MatKey;
  trim: MatKey;
  roofM: MatKey;
  roof: RoofKind;
  pitch: number;
  /** Roof overhang. */
  ov: number;
  base: MatKey | null;
  /** Height of the stone base above the pad. */
  bh: number;
  /** Chance that a window is lit. */
  lit: number;
  shut: MatKey | null;
  porch: Porch | null;
  /** False front height (0 = none). */
  ff: number;
  /** Chimney side: 'L', 'R', 'B' or centre. */
  chim: string | null;
  chimM: MatKey;
  side: boolean;
  /** Door x offset on the front. */
  door: number;
  sign: string | null;
  snow: boolean;
  logs: boolean;
  /** Pad lift above the ground. */
  gh: number;
  dw?: number;
  dh?: number;
  ww?: number;
  wh?: number;
  /** Windows on the front (default from width). */
  wf?: number;
  /** Windows per side (default from depth). */
  sw?: number;
  box?: MatKey;
  curt?: MatKey;
  doorM?: MatKey;
  transom?: boolean;
  floorM?: MatKey;
  ceilM?: MatKey;
  inner?: MatKey;
  back?: boolean;
  lean?: Lean;
  inside?: Interior;
  [extra: string]: unknown;
}

/** Window and door style taken from the house options. `inT` is the wall thickness when the house has an inside. */
export interface Style {
  trim: MatKey;
  shut: MatKey | null;
  box?: MatKey;
  wall: MatKey;
  doorM?: MatKey;
  transom?: boolean;
  ww?: number;
  wh?: number;
  dw?: number;
  dh?: number;
  curt?: MatKey;
  inT?: number;
  open?: number;
}

/** A room laid out in building-local coordinates by `rooms`. */
/** An axis-aligned box on the floor plan, in building-local metres. */
export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Room {
  fi: number;
  ri: number;
  ci: number;
  n: string;
  t: string;
  beds: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  frontRow: boolean;
  lastRow: boolean;
  nr: number;
  nrows: number;
  /** Floor that must stay clear: doorways, the front door, the stair foot and landing. */
  keep?: Box[];
  /** Floor taken by furniture that stands on it. */
  used?: Box[];
}
