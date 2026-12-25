/* Where people sleep, work and do their errands. Worked out from the furniture in the world data. */
import type { Box } from '../engine';
import type { LoadedWorld } from '../world/load';
import type { Goal } from './choice';
import { BODY_RADIUS, groundAt } from './movement';
import type { Errand, ResidentRecord } from './residents';
import { ELBOW_ROOM, footing, type Position } from './route';
import { MINUTE } from './schedule';
import { contains, frameOf, startInside, toLocal, toWorld, type WalkMap } from './walk-map';

/** Someone's place for a while. Seats and spots come from the world data. */
export type Stop = { minutes: number } & (
  { beside: string } | { chair: string; table: string } | { at: 'work' | 'porch' }
);

/** A spot in the town and the way someone faces there. */
export interface Spot {
  position: Position;
  heading: number;
}

/** Walk to `stand`, then take the `pose`. They differ for a bed and a chair. */
export interface Place {
  stand: Spot;
  pose: Spot;
  /** Clock time spent there. Unused for bed and work. */
  stay: number;
}

export interface Home {
  record: ResidentRecord;
  /** One or more places for everything they do. */
  places: Map<Goal, Place[]>;
}

/** Distance from furniture to someone who stands beside it. */
const BESIDE = BODY_RADIUS + 0.07;
/** Distance from a lamp to the feet of someone who reaches up to it. */
const REACH = 0.55;
/** Time to look at the door or to reach for a lamp. */
const LOOK = 2 * MINUTE;
/** From the middle of the front door along the porch. */
const PORCH_SIDE = 1.7;

/** Direction from the middle of a piece of furniture. */
type Side = [dx: number, dz: number];
const ALL_SIDES: Side[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const centre = ({ x0, x1, z0, z1 }: Box) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 });

/** Everything one person needs to know about the town. Throws when a piece of it is missing. */
export function findHome(world: LoadedWorld, map: WalkMap, record: ResidentRecord): Home {
  const { H } = world.land;
  const missing = (what: string): never => {
    throw new Error(`${record.name} (${record.id}) has no ${what} in the world data`);
  };
  const building =
    world.buildings.find(({ id }) => id === record.building) ?? missing(record.building);
  const frame = frameOf(building);
  const furniture = (name: string) => {
    const item = building.data.fixtures.find(({ id }) => id === name) ?? missing(name);
    const room = building.data.rooms.find(
      ({ fi, ri, ci }) => [fi, ri, ci].join('-') === item.room,
    )!;
    return { item, room };
  };
  type Furniture = ReturnType<typeof furniture>;
  type Axis = 'x' | 'z';
  const long = ({ item }: Furniture): Axis => (item.x1 - item.x0 > item.z1 - item.z0 ? 'x' : 'z');
  /** -1 or 1 for the end of the item that is closer to a wall of its room. */
  const wallEnd = ({ item, room }: Furniture, axis: Axis) =>
    item[`${axis}0`] - room[`${axis}0`] < room[`${axis}1`] - item[`${axis}1`] ? -1 : 1;
  const place = ({ room }: Furniture, x: number, z: number, dx: number, dz: number): Spot => {
    const [wx, wz] = toWorld(frame, x, z);
    const y = groundAt(map, H, wx, wz, building.y + room.y);
    return { position: { x: wx, y, z: wz }, heading: building.ry + Math.atan2(dx, dz) };
  };
  /** The free spot closest to the middle of the item, on one of these sides. */
  const standBeside = (furniture: Furniture, sides: Side[]): Spot => {
    const { item, room } = furniture;
    const { x, z } = centre(item);
    const halfX = (item.x1 - item.x0) / 2 + BESIDE,
      halfZ = (item.z1 - item.z0) / 2 + BESIDE;
    const spots = sides.flatMap(([dx, dz]) => {
      const steps = Math.floor((dx ? halfZ : halfX) / 0.1);
      return Array.from({ length: 2 * steps + 1 }, (_, i) => {
        const along = (i - steps) * 0.1;
        return {
          x: x + dx * halfX + Math.abs(dz) * along,
          z: z + dz * halfZ + Math.abs(dx) * along,
          dx,
          dz,
        };
      });
    });
    const places = spots
      .filter((at) => contains(room, at.x, at.z))
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      .map((at) => place(furniture, at.x, at.z, -at.dx, -at.dz));
    const free =
      (room: number) =>
      ({ position: { x, y, z } }: Spot) =>
        footing(map, H, x, z, y, room) !== null;
    return (
      places.find(free(ELBOW_ROOM)) ??
      places.find(free(0)) ??
      missing('free floor beside ' + item.id)
    );
  };

  /** On the ground floor, looking out of the building. Local coordinates. */
  const facingOut = (x: number, z: number): Spot => {
    const [wx, wz] = toWorld(frame, x, z);
    const y = groundAt(map, H, wx, wz, building.y);
    return { position: { x: wx, y, z: wz }, heading: building.ry };
  };
  const stay = (spot: Spot, stay: number, pose = spot): Place => ({ stand: spot, pose, stay });

  const counter = furniture(record.workplace);
  const staff = long(counter) === 'x' ? 'z' : 'x';
  const back = wallEnd(counter, staff);
  const work = standBeside(counter, [staff === 'x' ? [back, 0] : [0, back]]);

  const findBed = (): Place => {
    const bed = furniture(record.bed);
    const { x, z } = centre(bed.item);
    const head = wallEnd(bed, long(bed));
    const lying = long(bed) === 'x' ? place(bed, x, z, -head, 0) : place(bed, x, z, 0, -head);
    return stay(standBeside(bed, ALL_SIDES), 0, lying);
  };
  const findSeat = (chairId: string, tableId: string, minutes: number): Place => {
    const chair = furniture(chairId);
    const { x, z } = centre(chair.item);
    const table = centre(furniture(tableId).item);
    const dx = table.x - x,
      dz = table.z - z;
    const seat =
      Math.abs(dx) > Math.abs(dz) ? place(chair, x, z, dx, 0) : place(chair, x, z, 0, dz);
    return stay(standBeside(chair, ALL_SIDES), minutes, seat);
  };
  const findStop = (stop: Stop): Place => {
    const time = stop.minutes * MINUTE;
    if ('beside' in stop) return stay(standBeside(furniture(stop.beside), ALL_SIDES), time);
    if ('chair' in stop) return findSeat(stop.chair, stop.table, time);
    if (stop.at === 'work') return stay(work, time);
    const { d, door, porch } = building.o;
    return stay(facingOut((door ?? 0) + PORCH_SIDE, d / 2 + (porch?.d ?? 0) / 2), time);
  };
  const placesOf = (errand: Errand): Place[] => {
    if (errand.kind === 'door') {
      const { x, z } = startInside(building).position;
      return [stay(facingOut(...toLocal(frame, x, z)), LOOK)];
    }
    if (errand.kind !== 'lamp') return errand.stops.map(findStop);
    const lamp = world.lamps.find(({ id }) => id === errand.lamp) ?? missing(errand.lamp);
    const [x, z] = toLocal(frame, lamp.x, lamp.z);
    return [stay(facingOut(x, z - REACH), LOOK)];
  };
  return {
    record,
    places: new Map<Goal, Place[]>([
      ['work', [stay(work, 0)]],
      ['bed', [findBed()]],
      ...record.errands.map((errand): [Goal, Place[]] => [errand.id, placesOf(errand)]),
    ]),
  };
}
