/* State of one built town on the page. */
import type * as T from 'three';
import type * as E from '../engine';
import type { ColorFn, Place, TownCtx, TownDef } from '../towns';
import type { WalkData } from './walk';

export type Sky = ReturnType<typeof E.sky>;

/** The view inside a building: cutaway or stand inside, on floor `fl`. */
export interface InsideView {
  p: Place;
  mode: string;
  fl: number;
  L: { roof: T.Group; up: T.Group };
}

export interface TownState {
  snow: ReturnType<typeof import('./snow').snowfall>;
  v: TownDef;
  scene: T.Scene;
  ctx: TownCtx;
  sky: Sky;
  hemi: T.HemisphereLight;
  sun: T.DirectionalLight;
  /** Centre of the plan. */
  cx: number;
  cz: number;
  /** Point lights that light the rooms of the building you look into. */
  pool: T.PointLight[];
  mood?: string;
  /** Sun direction of the mood. */
  dir?: T.Vector3;
  /** Lamp level of the mood. */
  pl?: number;
  /** Buildings on the plan (places without marks), numbered from 1. */
  list?: Place[];
  /** Data URL of the plan relief image. */
  relief?: string;
  C?: ColorFn;
  /** Number of the selected building. */
  selB?: number;
  ins?: InsideView | null;
  walk?: WalkData;
}
