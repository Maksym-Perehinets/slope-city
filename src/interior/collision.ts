/** Wall segment for walk mode, in building-local metres: [ax, az, bx, bz, y0, y1]. */
export type ColSeg = [number, number, number, number, number, number];
/** Walkable rectangle, building-local: [x0, x1, z0, z1, y, upperFloor (0 | 1)]. */
export type Surf = [number, number, number, number, number, number];

/** Where `fitout` collects collision data for the building it is fitting out. */
export interface Collector {
  col: ColSeg[];
  surf: Surf[];
}

/** The collector of the building being fitted out, or null outside `fitout`. */
export let CUR: Collector | null = null;

export const setCollector = (c: Collector | null): void => {
  CUR = c;
};
