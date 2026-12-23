/* Where the 15 buildings stand, their pads and door lamps. Rooms live in interiors.ts. */
import * as T from 'three';
import * as E from '../../engine';
import { STEP_HEIGHT } from '../../sim/movement';
import type { BuildingData, BuildingPlace, BuildingPlan, DoorLamp, TownCtx } from '../types';
import { authoredBuilding } from './buildings';
import { interiors } from './interiors';
import { addLamp, solidBox, solidLine, toWorld } from './kit';
import porch from './porch.json';
import { naturalHeight, riverCenterX, streetBend, streetCenterX } from './ground';
import { bridgeZ } from './terrain';

const PI = Math.PI;
const WEST = -1,
  EAST = 1;
type Side = typeof WEST | typeof EAST;

/* ---------- plan ---------- */
/** Pad height at a point, rounded to half a metre. */
const padHeight = (x: number, z: number) => Math.round(naturalHeight(x, z) * 2) / 2;

function planBuilding(
  name: string,
  beds: number,
  who: string,
  site: Pick<BuildingPlan, 'x' | 'z' | 'ry'>,
  house: E.HouseOpts,
  extra: Partial<BuildingPlan>,
): BuildingPlan {
  return { n: name, beds, who, ...site, o: { curt: 'flat:#8a3a30', ...house }, ...extra };
}

/** A building whose front faces the street at `z`, 8.5 m from the centre line. */
function streetBuilding(
  name: string,
  beds: number,
  who: string,
  side: Side,
  z: number,
  house: E.HouseOpts,
  extra: Partial<BuildingPlan> = {},
): BuildingPlan {
  const bend = streetBend(z),
    length = Math.hypot(1, bend),
    normalX = 1 / length,
    normalZ = -bend / length,
    toFront = 8.5,
    toCenter = toFront + house.d / 2;
  const site = {
    x: streetCenterX(z) + side * toCenter * normalX,
    z: z + side * toCenter * normalZ,
    ry: side === WEST ? Math.atan2(normalX, normalZ) : Math.atan2(-normalX, -normalZ),
  };
  const gy = padHeight(streetCenterX(z) + side * toFront * normalX, z + side * toFront * normalZ);
  return planBuilding(
    name,
    beds,
    who,
    site,
    { gh: 0.5, ...house },
    { gy, f: side === EAST ? 2 : 4, ...extra },
  );
}

/** A log cabin up the west slope. */
function slopeCabin(
  name: string,
  beds: number,
  who: string,
  x: number,
  z: number,
  ry: number,
  size: { w: number; d: number },
): BuildingPlan {
  return planBuilding(
    name,
    beds,
    who,
    { x, z, ry },
    { h: 2.9, porch: { d: 1.8 }, gh: 0.6, shut: 'plank:#5a3a2a', ...size },
    { gy: padHeight(x, z) },
  );
}

function chapel(): BuildingPlan {
  const x = riverCenterX(bridgeZ) + 30,
    z = 21;
  return planBuilding(
    'Chapel',
    2,
    'Pastor Nygaard and the old sexton live in the back rooms.',
    { x, z, ry: -PI / 2 - 0.25 },
    { w: 7, d: 12, h: 3.8, gh: 0.6 },
    {
      gy: padHeight(x, z),
      lamp: [0, 0.12, 2.73, 0xffc070, 0.9, 7],
      lampModel: 'pine-knot-lamp',
    },
  );
}

/** Every building in build order, which fixes the random sequence and the plan numbers. */
export function planBuildings(): BuildingPlan[] {
  return [
    /* west row: uphill side, faces east */
    streetBuilding(
      'Hollow Pine lodge',
      6,
      'Keeper Ma Lindqvist and five beds for miners and travellers.',
      WEST,
      -50,
      { w: 12, d: 13, h: 3.2, fl: 2, porch: { d: 2.6 }, shut: 'plank:#5a3a2a' },
      { lamp: [0, 1.6, 2.93, 0xffb050, 1.5, 11], lampModel: 'pine-knot-lamp' },
    ),
    streetBuilding(
      'Store and post office',
      3,
      'The Haugens and the grandmother live upstairs.',
      WEST,
      -34.5,
      { w: 9, d: 11, h: 3.2, fl: 2, ff: 1.6, porch: { d: 2.4 }, shut: 'plank:#3a5a48' },
      { lamp: [1.05, 0.1, 2.6, 0xffb050, 1.1, 9], lampModel: 'pine-knot-lamp' },
    ),
    streetBuilding(
      'Sheriff and jail',
      2,
      'Sheriff Bergman and his deputy. Two cells at the back.',
      WEST,
      -21,
      { w: 8, d: 10, h: 3.2, porch: { d: 2.2 }, shut: 'plank:#4a3a2a' },
      { lamp: [-1.05, 0.12, 2.6, 0xffa848, 1.1, 8], lampModel: 'pine-knot-lamp' },
    ),
    streetBuilding(
      'Doctor and barber',
      2,
      'Doc Ames and his wife. The barber chair is in the front room.',
      WEST,
      -9.5,
      { w: 7, d: 9, h: 3, door: -1.4, porch: { d: 2 } },
    ),
    streetBuilding('Schoolhouse', 1, 'Miss Holm, the teacher, lives in the back room.', WEST, 3, {
      w: 8,
      d: 12,
      h: 3.6,
      porch: { d: 1.8 },
    }),
    streetBuilding('Livery stable', 1, 'Old Lars, the hostler, sleeps in the back.', WEST, 18, {
      w: 12,
      d: 14,
      h: 4.2,
      door: 0,
      dw: 3.6,
    }),
    /* east row: river side, faces west */
    streetBuilding(
      'Pine Knot saloon',
      3,
      'Big Nils the owner, his barman and the cook live upstairs.',
      EAST,
      -50.5,
      { assetId: 'pine-knot', w: 11, d: 12, h: 3.4, fl: 2, ff: 2.2, porch: { d: 2.6 }, shut: null },
      { lamp: [0, 1.6, 3.13, 0xffa040, 1.8, 13], lampId: porch.id, lampModel: 'pine-knot-lamp' },
    ),
    streetBuilding(
      'Assay and mine office',
      1,
      'Mr. Dahl, the assayer, sleeps behind the office.',
      EAST,
      -36.5,
      { w: 7, d: 8, h: 3, porch: { d: 1.8 } },
    ),
    streetBuilding(
      'Smithy',
      2,
      'The smith and his son sleep in the loft above the forge.',
      EAST,
      -24,
      { w: 8, d: 10, h: 3, fl: 2, door: 0, dw: 2.6 },
      { lamp: [0, -0.8, 1.4, 0xff6a20, 2, 8] },
    ),
    streetBuilding('Bunkhouse', 5, 'Five sawmill hands in bunks.', EAST, -11.5, {
      w: 7,
      d: 12,
      h: 2.9,
      porch: { d: 2 },
    }),
    streetBuilding(
      'Sawmill',
      0,
      'Water-powered saw. The wheel turns in the river.',
      EAST,
      1,
      { w: 8, d: 12, h: 4, door: 0, dw: 3.4 },
      { f: 1.5 },
    ),
    streetBuilding(
      'Widow Carr\u2019s cabin',
      3,
      'Widow Carr, her grown son and his new wife.',
      EAST,
      22,
      { w: 6, d: 7, h: 2.9, porch: { d: 1.8 }, shut: 'plank:#5a3a2a' },
    ),
    /* slope cabins and the chapel */
    slopeCabin(
      'Cabin of the Olsens',
      4,
      'Olsen, his wife and two daughters.',
      streetCenterX(-22) - 34,
      -22,
      PI / 2 + 0.08,
      { w: 7, d: 8 },
    ),
    slopeCabin(
      'Cabin of Swede Pete',
      2,
      'Pete and his brother, both miners.',
      streetCenterX(-48) - 44,
      -48,
      PI / 2 + 0.15,
      { w: 5.5, d: 6.5 },
    ),
    chapel(),
  ];
}

/** Level pads under the buildings and porches, with a 2 m margin. */
export function buildingPads(buildings: BuildingPlan[]): E.Pad[] {
  return buildings
    .filter((building) => building.gy !== undefined && building.pad !== false)
    .map((building) => {
      const { w, d, porch } = building.o;
      const porchDepth = porch?.d ?? 0;
      const [x, z] = toWorld(building, 0, porchDepth / 2);
      return {
        x,
        z,
        w: w + 4,
        d: d + porchDepth + 4,
        ry: building.ry,
        y: building.gy,
        f: building.f ?? 4,
      };
    });
}

/* ---------- models ---------- */
export function placeBuildings(ctx: TownCtx, plans: BuildingPlan[]): BuildingPlace[] {
  return plans.map((plan, i) => {
    const y = plan.floor ?? (plan.gy ?? 0) + (plan.o.gh ?? E.HOUSE_DEFAULTS.gh);
    const interior = interiors.buildings[plan.n];
    if (!interior?.building || !interior.fl?.length)
      throw new Error('Missing interior data for ' + plan.n);
    const { data, model } = authoredBuilding(interior);
    const { group } = model;
    E.put(ctx.root, group, plan.x, plan.z, plan.ry, y, ctx.H, plan.piles ? plan.o : undefined);
    group.updateMatrixWorld(true);
    data.smoke.forEach((p) => ctx.smoke.push(group.localToWorld(new T.Vector3(...p))));
    addOuterBarriers(ctx, plan, data);
    if (plan.lamp) addDoorLamp(ctx, plan, plan.lamp, y);
    const building: BuildingPlace = { ...plan, kind: 'building', no: i + 1, y, data, model };
    ctx.places.push(building);
    return building;
  });
}

/** Chimneys and false fronts outside the walls, and porches too high to step onto from the side. */
function addOuterBarriers(ctx: TownCtx, plan: BuildingPlan, { smoke }: BuildingData) {
  const chimney = 0.5;
  for (const [x, , z] of smoke)
    solidBox(ctx, plan, {
      x0: x - chimney,
      x1: x + chimney,
      z0: z - chimney,
      z1: z + chimney,
    });
  const { w, d, ff, door = 0, dw = 1.3, porch, gh = E.HOUSE_DEFAULTS.gh } = plan.o;
  if (ff)
    for (const side of [-1, 1])
      solidLine(ctx, plan, [(side * w) / 2, d / 2 + 0.2], [door + (side * dw) / 2, d / 2 + 0.2], 3);
  if (!porch || gh <= STEP_HEIGHT) return;
  for (const x of [-w / 2, w / 2]) solidLine(ctx, plan, [x, d / 2], [x, d / 2 + porch.d], gh);
}

function addDoorLamp(ctx: TownCtx, building: BuildingPlan, spec: DoorLamp, floorY: number) {
  const [side, forward, height, color, intensity, distance] = spec;
  const front = building.o.d / 2 + (building.o.ff ? 0.4 : 0);
  const [x, z] = toWorld(building, side, front + forward);
  const lamp = addLamp(ctx, x, floorY + height, z, color, intensity, distance);
  if (building.lampId) lamp.l.name = building.lampId;
  if (!building.lampModel) return;
  // Keep Pine Knot's original west-facing lamp. Other doors follow their porch.
  const yaw = building.o.assetId === 'pine-knot' ? -PI / 2 : building.ry;
  const model = E.model(building.lampModel);
  // Give the switchable glass its own batch. Other lanterns share the palette.
  if (building.lampId === porch.id) {
    model.traverse((part) => {
      if (part instanceof T.Mesh && part.material instanceof T.MeshBasicMaterial) {
        lamp.glass ??= part.material.clone();
        part.material = lamp.glass;
      }
    });
  }
  E.add(lamp.l, model, 0, 0, 0, 0, yaw);
}
