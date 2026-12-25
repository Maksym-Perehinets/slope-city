/* People the server keeps alive in the town. Names of furniture come from hollow-pine.json. */
import { createResidents, type ResidentRecord } from '../sim/residents';
import porch from '../towns/hollow-pine/porch.json';
import type { LoadedWorld } from './load';

const records: ResidentRecord[] = [
  {
    id: 'pine-knot-barman',
    name: 'Barman',
    building: 'pine-knot-saloon',
    bed: 'pine-knot-saloon-bed-02',
    workplace: 'pine-knot-saloon-counter-01',
    shift: { start: 14, end: 1 },
    errands: [
      { id: 'front-door', kind: 'door' },
      { id: 'porch-lamp', kind: 'lamp', lamp: porch.id, dusk: 18 },
      { id: 'wash', kind: 'wash', stops: [{ beside: 'pine-knot-saloon-wash-02', minutes: 10 }] },
      {
        id: 'kitchen-meal',
        kind: 'meal',
        stops: [
          { beside: 'pine-knot-saloon-range-01', minutes: 6 },
          { chair: 'pine-knot-saloon-chair-17', table: 'pine-knot-saloon-table-03', minutes: 20 },
        ],
      },
      // A cold bite when the kitchen is out of reach, so he never starves.
      { id: 'bar-meal', kind: 'meal', stops: [{ at: 'work', minutes: 10 }] },
      { id: 'porch', kind: 'quiet', stops: [{ at: 'porch', minutes: 30 }] },
      {
        id: 'stove',
        kind: 'quiet',
        stops: [{ beside: 'pine-knot-saloon-stove-01', minutes: 180 }],
      },
    ],
  },
];

export const residentsOf = (world: LoadedWorld) => createResidents(world, records);
