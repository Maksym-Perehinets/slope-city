/** Wall segment for walk mode, in building-local metres: [ax, az, bx, bz, y0, y1]. */
export type ColSeg = [number, number, number, number, number, number];
/** Walkable rectangle, building-local: [x0, x1, z0, z1, y, upperFloor (0 | 1)]. */
export type Surf = [number, number, number, number, number, number];

/** Building-local barriers and surfaces from the layout and solid fixtures. */
export interface Collector {
  col: ColSeg[];
  surf: Surf[];
}
