/* The town as plain data, saved in hollow-pine.json. No Three.js here: the server loads this file too. */
import type { HouseOpts, Room } from '../engine/types';
import type { ColSeg, Surf } from '../interior/collision';
import type {
  BuildingData,
  BuildingPlace,
  Fixture,
  Pine,
  Point3,
  Stair,
  WorldData,
  WorldSurf,
} from '../towns/types';

/* Field names match the town's own types, so code written for those also takes this data. */

type WorldRoom = Pick<
  Room,
  'fi' | 'ri' | 'ci' | 'n' | 'beds' | 'x0' | 'x1' | 'z0' | 'z1' | 'y' | 'keep' | 'used'
>;

export interface WorldBuilding extends Pick<BuildingPlace, 'n' | 'beds' | 'x' | 'y' | 'z' | 'ry'> {
  /** Name of its GLB and layout, such as `pine-knot-saloon`. */
  id: string;
  /** Dimensions with the defaults filled in. */
  o: Required<Pick<HouseOpts, 'w' | 'd' | 'h' | 'fl' | 'door' | 'dw'>> & Pick<HouseOpts, 'porch'>;
  /** Building-local metres. */
  data: Pick<BuildingData, 'col' | 'surf' | 'stair' | 'fixtures'> & { rooms: WorldRoom[] };
}

/** The light of a lamp with a permanent ID, in world metres. */
export interface WorldLamp {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface World {
  version: 1;
  town: string;
  buildings: WorldBuilding[];
  /** Lamps that someone can switch. */
  lamps: WorldLamp[];
  /** World metres. The ground height comes from `pads` and the formulas in ground.ts. */
  land: Required<Pick<WorldData, 'pads' | 'trees' | 'obst' | 'wcol' | 'wsurf' | 'spawn'>>;
}

/** Return the known fields of `value`, or throw with the path `at` to the bad one. */
type Check<V> = (value: unknown, at: string) => V;

function fail(at: string, problem: string): never {
  throw new Error(`Invalid world data: ${at} ${problem}. Run npm run world:export.`);
}

const text: Check<string> = (value, at) =>
  typeof value === 'string' && value ? value : fail(at, 'must be text');
const num: Check<number> = (value, at) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fail(at, 'must be a number');
const count: Check<number> = (value, at) =>
  Number.isSafeInteger(value) && num(value, at) >= 0
    ? num(value, at)
    : fail(at, 'must be a whole number');

const optional =
  <V>(check: Check<V>): Check<V | undefined> =>
  (value, at) =>
    value === undefined ? undefined : check(value, at);

const list =
  <V>(check: Check<V>): Check<V[]> =>
  (value, at) =>
    Array.isArray(value)
      ? value.map((item, i) => check(item, `${at}.${item?.id ?? i}`))
      : fail(at, 'must be a list');

/** A fixed number of numbers. The caller names the tuple type of that length. */
const numbers =
  <V extends number[]>(length: V['length']): Check<V> =>
  (value, at) => {
    const items = list(num)(value, at);
    return items.length === length ? (items as V) : fail(at, `must have ${length} numbers`);
  };

const record =
  <V extends object>(fields: { [K in keyof V]-?: Check<V[K]> }): Check<V> =>
  (value, at) => {
    if (typeof value !== 'object' || value === null) return fail(at, 'must be an object');
    const result: Partial<V> = {};
    for (const key in fields) {
      const field = fields[key]((value as Partial<V>)[key], at ? `${at}.${key}` : key);
      if (field !== undefined) result[key] = field;
    }
    return result as V;
  };

const box = { x0: num, x1: num, z0: num, z1: num };
const boxes = optional(list(record(box)));
const stair = record<Stair>({ ...box, h: num });

const building = record<WorldBuilding>({
  id: text,
  n: text,
  beds: count,
  x: num,
  y: num,
  z: num,
  ry: num,
  o: record<WorldBuilding['o']>({
    w: num,
    d: num,
    h: num,
    fl: count,
    door: num,
    dw: num,
    porch: optional(record({ d: num })),
  }),
  data: record<WorldBuilding['data']>({
    rooms: list(
      record<WorldRoom>({
        fi: count,
        ri: count,
        ci: count,
        n: text,
        beds: count,
        ...box,
        y: num,
        keep: boxes,
        used: boxes,
      }),
    ),
    fixtures: list(
      record<Fixture>({ id: text, kind: text, room: text, fi: count, sleeps: count, ...box }),
    ),
    stair: (value, at) => (value === null ? null : stair(value, at)),
    col: list(numbers<ColSeg>(6)),
    surf: list(numbers<Surf>(6)),
  }),
});

const world = record<World>({
  version: (value) => (value === 1 ? value : fail('version', `is ${value}, expected 1`)),
  town: text,
  buildings: list(building),
  lamps: list(record<WorldLamp>({ id: text, x: num, y: num, z: num })),
  land: record<World['land']>({
    spawn: record({ x: num, z: num, yaw: num }),
    pads: list(
      record({
        x: num,
        z: num,
        w: num,
        d: num,
        ry: optional(num),
        y: optional(num),
        y0: optional(num),
        y1: optional(num),
        f: optional(num),
      }),
    ),
    wcol: list(numbers<ColSeg>(6)),
    wsurf: list(record<WorldSurf>({ x: num, z: num, w: num, d: num, y: num, c: num, s: num })),
    obst: list(numbers<Point3>(3)),
    trees: list(record<Pine>({ x: num, z: num, s: num })),
  }),
});

function checkUnique(items: { id: string }[], at: string) {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) fail(`${at}.${id}`, 'appears twice');
    seen.add(id);
  }
}

/** Check the data and drop fields that are not part of the format. */
export function parseWorld(value: unknown): World {
  const result = world(value, '');
  checkUnique(result.buildings, 'buildings');
  checkUnique(result.lamps, 'lamps');
  for (const { id, beds, data } of result.buildings) {
    const at = `buildings.${id}`;
    checkUnique(data.fixtures, `${at}.data.fixtures`);
    const rooms = new Set(data.rooms.map((room) => [room.fi, room.ri, room.ci].join('-')));
    for (const fixture of data.fixtures)
      if (!rooms.has(fixture.room))
        fail(`${at}.data.fixtures.${fixture.id}.room`, `is ${fixture.room}, which does not exist`);
    const sleeps = data.fixtures.reduce((sum, fixture) => sum + fixture.sleeps, 0);
    if (sleeps !== beds) fail(`${at}.beds`, `is ${beds}, but the fixtures sleep ${sleeps}`);
  }
  for (const [i, pad] of result.land.pads.entries())
    if (pad.y === undefined && (pad.y0 === undefined || pad.y1 === undefined))
      fail(`land.pads.${i}`, 'needs y, or y0 and y1');
  return result;
}
