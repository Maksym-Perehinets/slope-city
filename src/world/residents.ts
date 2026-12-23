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
    ],
  },
];

export const residentsOf = (world: LoadedWorld) => createResidents(world, records);
