/* Hollow Pine: description, moods, build order and camera shots. */
import { Vector3 } from 'three';
import type { BuildingPlace, Shot, TownDef, ViewShot } from '../types';
import {
  addAntlerCircle,
  addCoveredBridge,
  addGraveyard,
  addMine,
  addWaterWheel,
} from './landmarks';
import { interiors } from './interiors';
import { buildingPads, placeBuildings, planBuildings } from './placements';
import {
  addBackdrop,
  addHorses,
  addLiveryYard,
  addPeople,
  addStreetProps,
  addVegetation,
  addYards,
} from './scenery';
import { riverCenterX, streetCenterX } from './ground';
import { addGround, addRiver, addRoads, antlerCircle, bridgeZ, minePad } from './terrain';

export const assets = import.meta.glob<string>('./assets/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
});

const hollowPine: TownDef = {
  name: 'Hollow Pine',
  seed: 33,
  look: 'Square logs with crossed corners, painted clapboard on the bigger houses, snow on every roof, smoke from every chimney, warm lamps behind frosted glass, dark pines and a cold green river.',
  weird:
    'Up in the trees across the river stands a ring of stakes with antlers. In the middle is a tall pale figure made of bones. Nobody admits to building it. The snow around it is never marked.',
  elev: 'The river falls gently from north to south in a cut channel. The main street runs along a flat bench above the west bank, with a building row on each side and 12 m of clear street between the porches. Every building stands on its own levelled pad. Cabins higher up the slope have stone bases on the downhill side. The covered bridge is level from bank to bank.',
  ext: { x0: -95, z0: -82, size: 172 },
  sun: 120,
  mapWater: '#2a4e60',
  interiors,
  moods: {
    a: {
      n: 'Frost morning',
      top: '#5a86c0',
      hor: '#f4d6c4',
      low: '#8a90a0',
      fog: '#d4dceb',
      fn: 40,
      ff: 300,
      sun: '#ffd8b0',
      si: 1.05,
      sd: [0.85, 0.32, -0.3],
      hs: '#a8c0e8',
      hg: '#7a7a88',
      hi: 0.62,
      pl: 0.4,
      win: '#b8b8b8',
      disk: '#fff4d8',
      stars: 0,
      rn: '#7a8ca8',
      rf: '#aebdd4',
      cl: '#ffffff',
      lift: [0, 0.01, 0.03],
      sat: 0.92,
      lv: 8,
      dz: 0.5,
      water: '#2a4a52',
    },
    b: {
      n: 'Snowy evening',
      top: '#0e1430',
      hor: '#5a4468',
      low: '#2a2a3a',
      fog: '#34304a',
      fn: 18,
      ff: 205,
      sun: '#a8bcf0',
      si: 0.06,
      // Over the river, clear of the ridges seen from the bridge and both banks.
      sd: [-0.21, 0.375, -0.9],
      hs: '#5a5a8a',
      hg: '#3a3848',
      hi: 0.58,
      pl: 1.3,
      win: '#ffffff',
      disk: '#dfe8ff',
      stars: 1,
      rn: '#141a2e',
      rf: '#262a44',
      cl: '#4a3a58',
      lift: [0.01, 0, 0.02],
      sat: 1,
      lv: 8,
      dz: 0.55,
      water: '#101a2a',
    },
  },
  // Keep this order. It fixes the random sequence and the order textures are drawn in.
  build(ctx) {
    const plans = planBuildings();
    ctx.pads = [...buildingPads(plans), minePad()];
    addRoads(ctx, named(plans, 'Chapel'));
    addGround(ctx);
    addRiver(ctx);
    const buildings = placeBuildings(ctx, plans);
    const chapel = named(buildings, 'Chapel'),
      livery = named(buildings, 'Livery stable'),
      saloon = named(buildings, 'Pine Knot saloon');

    addWaterWheel(ctx);
    addCoveredBridge(ctx);
    addMine(ctx);
    addAntlerCircle(ctx);
    addGraveyard(ctx, chapel);

    addStreetProps(ctx);
    addYards(ctx, buildings);
    addLiveryYard(ctx, livery);
    addPeople(ctx, buildings, 12);
    addHorses(ctx, livery);
    addHorses(ctx, saloon);
    addVegetation(ctx);
    addBackdrop(ctx);

    ctx.spawn = { x: streetCenterX(-64), z: -64, yaw: Math.PI };
    ctx.shots = cameraShots();
    if (import.meta.env.MODE === 'world') ctx.shots.push(porchLampShot(saloon));
  },
};

function named<B extends { n: string }>(buildings: B[], name: string): B {
  const found = buildings.find((building) => building.n === name);
  if (!found) throw new Error('Missing building ' + name);
  return found;
}

function cameraShots(): Shot[] {
  return [
    {
      n: 'Main street, first light',
      t: 'Two rows of houses, 12 m of clear street between the porches, snow banks, lamp posts and smoke from every chimney.',
      p: [streetCenterX(27), 1.8, 27],
      g: [streetCenterX(-40), 4, -40],
      m: 'a',
    },
    {
      n: 'Saloon and sheriff at dusk',
      t: 'The Pine Knot faces the sheriff across the street. The lodge glows at the head of the street.',
      p: [streetCenterX(-14) + 1, 1.7, -14],
      g: [streetCenterX(-44), 3.5, -46],
      m: 'b',
    },
    {
      n: 'Inside the Pine Knot',
      t: 'Cutaway of the saloon: bar and bottles, round tables, the piano and the card table by the stove.',
      ins: { n: 'Pine Knot saloon', mode: 'cut', fl: 0 },
      m: 'b',
    },
    {
      n: 'The lodge dining hall',
      t: 'Eye level in the lodge: long table, antlers, the big stove and the stairs to the guest rooms.',
      ins: { n: 'Hollow Pine lodge', mode: 'eye', fl: 0 },
      m: 'b',
    },
    {
      n: 'Sheriff\u2019s office and cells',
      t: 'Cutaway of the jail: the desk and rifle rack in front, two barred cells and the quarters behind.',
      ins: { n: 'Sheriff and jail', mode: 'cut', fl: 0 },
      m: 'a',
    },
    {
      n: 'The covered bridge',
      t: 'A red covered bridge, level from bank to bank on stone abutments. The chapel waits on the far side.',
      p: [riverCenterX(27) - 6, 2, 27],
      g: [riverCenterX(bridgeZ), 3, bridgeZ],
      m: 'a',
    },
    {
      n: 'Sawmill and wheel',
      t: 'The wheel turns in the river and drives the saw through a shaft. Ice on the flume.',
      p: [riverCenterX(10) - 2, 2.2, 10],
      g: [riverCenterX(1) - 8, 3, 1],
      m: 'a',
    },
    {
      n: 'The antler circle',
      t: 'A ring of antler stakes in the pines above the river. The bone figure stands in the middle.',
      p: [antlerCircle.x - 7, 1.7, -40],
      g: [antlerCircle.x, 3.5, antlerCircle.z],
      m: 'b',
    },
    {
      n: 'Over the valley',
      t: 'River, bench, both rows of the street, the bridge and the cabins on their own pads up the slope.',
      p: [60, 48, 62],
      g: [-14, 4, -12],
      m: 'a',
    },
  ];
}

function porchLampShot({ model: { group } }: BuildingPlace): ViewShot {
  return {
    n: 'Pine Knot porch lamp',
    t: 'Looking up from the saloon steps.',
    p: group.localToWorld(new Vector3(-0.78, 1.72, 9.13)).toArray(),
    g: group.localToWorld(new Vector3(0, 2.61, 8)).toArray(),
    abs: true,
    m: 'b',
  };
}

export default hollowPine;
