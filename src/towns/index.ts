/* All towns the page can show. The page opens the town in the URL hash, or Hollow Pine. */
import hollow from './hollow-pine/town';
import type { TownDef } from './types';

export const towns: TownDef[] = [hollow];
export type * from './types';
