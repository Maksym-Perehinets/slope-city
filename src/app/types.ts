/* State of one built town on the page. */
import type * as T from 'three';
import type * as E from '../engine';
import type { BuildingPlace, TownCtx, TownDef } from '../towns';
import type { WalkData } from './walk';

export type Sky = ReturnType<typeof E.sky>;

/** The view inside a building: cutaway or stand inside, on floor `fl`. */
export interface InsideView {
  p: BuildingPlace;
  mode: string;
  fl: number;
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
  /** Buildings in plan order, numbered from 1. */
  list: BuildingPlace[];
  /** Data URL of the plan relief image. */
  relief?: string;
  /** Number of the selected building. */
  selB?: number;
  ins?: InsideView | null;
  walk?: WalkData;
}
