/* Runs in the browser, where the loader has measured the furniture. See scripts/export-world.mjs. */
import type { TownState } from '../app/types';
import { HOUSE_DEFAULTS } from '../engine/building';
import { parseWorld, type World } from './format';

/** Collect the plain data of a built town. `parseWorld` drops the rendering fields. */
export function exportWorld({ v, list, ctx }: Pick<TownState, 'v' | 'list' | 'ctx'>): World {
  return parseWorld({
    version: 1,
    town: v.name,
    buildings: list.map((place) => ({
      ...place,
      id: v.interiors.buildings[place.n].building,
      // The floor plan draws doors without a width at 1.3 m too.
      o: { h: HOUSE_DEFAULTS.h, fl: 1, door: 0, dw: 1.3, ...place.o },
    })),
    lamps: ctx.lamps
      .filter(({ l }) => l.name)
      .map(({ l }) => ({ id: l.name, x: l.position.x, y: l.position.y, z: l.position.z })),
    land: ctx,
  });
}
