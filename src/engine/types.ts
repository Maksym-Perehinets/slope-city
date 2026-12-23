/* Shared data shapes of buildings and interiors. Units are metres. */
import type { MatKey } from './materials';

/** A room: [name, width share of the row, contents text, beds]. */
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

/** Placement and plan dimensions. The floor centre is the origin and +z faces the street. */
export interface HouseOpts {
  assetId?: string;
  w: number;
  d: number;
  /** Storey height and floor count. */
  h?: number;
  fl?: number;
  /** Pad lift above the ground. */
  gh?: number;
  porch?: { d: number };
  /** False front height. */
  ff?: number;
  /** Door offset and width. */
  door?: number;
  dw?: number;
  /** Material keys for detecting fixtures that overlap window panels. */
  curt?: MatKey;
  shut?: MatKey | null;
}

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
