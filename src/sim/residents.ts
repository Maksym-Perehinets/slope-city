/* The daily routine of the people in town. Plain rules without page code, run by the server. */
import type { Box } from '../engine';
import type { LoadedWorld } from '../world/load';
import { BODY_RADIUS, groundAt, stepWalker, type Walker } from './movement';
import { ELBOW_ROOM, findRoute, footing, type Position, type Waypoint } from './route';
import {
  buildWalkMap,
  contains,
  doorLeaves,
  frameOf,
  startInside,
  stairHeight,
  toLocal,
  toWorld,
  type WalkMap,
} from './walk-map';

/** Who lives where and works when. Fixture and building names come from the world data. */
export interface ResidentRecord {
  /** Permanent. Saved worlds refer to it. */
  id: string;
  name: string;
  building: string;
  bed: string;
  workplace: string;
  /** Whole hours of the day. A shift may run past midnight. */
  shift: { start: number; end: number };
  errands: Errand[];
}

/** A job away from the workplace. Saved worlds refer to its ID. */
export type Errand = DoorErrand | LampErrand;

/** Look at the front door from inside on the way to work. */
interface DoorErrand {
  id: string;
  kind: 'door';
}

/** Keep a lamp lit from dusk until the end of the shift. A lamp has at most one keeper. */
interface LampErrand {
  id: string;
  kind: 'lamp';
  lamp: string;
  /** Whole hour of the day. */
  dusk: number;
}

/** A lamp that residents can reach. */
export interface LampState {
  on: boolean;
  /** Residents leave a lamp alone unless its owner made it automatic. */
  auto: boolean;
  /** Clock time of the last change. */
  changedAt: number;
}
export type Lamps = Record<string, LampState>;

export const ACTIVITIES = [
  'asleep',
  'toWork',
  'opening',
  'working',
  'toErrand',
  'atErrand',
  'toBed',
] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** Everything about one resident that a save must keep. */
export interface ResidentState extends Walker {
  id: string;
  activity: Activity;
  /** ID of the errand they are on. */
  errand: string | null;
  /** Clock time when they are done at the place of the errand. */
  doneAt: number | null;
  /** Started work and not finished yet. Errands during the shift do not end it. */
  onShift: boolean;
  /** Yaw of the way they face, or from head to feet in bed. */
  heading: number;
  /** Corners still to pass. Empty when standing or lying. */
  route: Waypoint[];
  /** Steps in a row without getting closer to the next corner. */
  stalled: number;
  /** Clock time of the next try when no way is free. */
  retryAt: number | null;
}

/** Where a resident is seen at one moment. */
export interface Pose extends Position {
  time: number;
  heading: number;
  activity: Activity;
  errand: string | null;
}

/** One resident as the server shows them. */
export interface ResidentView extends Pose {
  id: string;
  name: string;
  building: string;
  /** No way is free right now. */
  waiting: boolean;
}

export interface ResidentEvent {
  time: number;
  text: string;
}

/** Called while time advances. */
export interface Observer {
  event(event: ResidentEvent): void;
  pose(id: string, pose: Pose): void;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** People move in fixed steps of clock time, so the size of a server tick changes nothing. */
const STEP = 3000;
/** One clock minute passes in one second on screen. */
const SECONDS = STEP / MINUTE;
/** In metres per second on screen. */
const WALK_SPEED = 1.3;
/** Horizontal speed on the steep stairs. */
const STAIR_SPEED = 0.7;
/** Up and out this long before the shift. The barman needs 39 minutes to the door and the bar. */
const GET_READY = 45 * MINUTE;
/** Time spent at the place of an errand. */
const STAY = 2 * MINUTE;
/** After the shift someone who cannot reach a lamp tries this long, then goes to bed. */
const CLOSING = HOUR;
/** A corner counts as reached within this distance. */
const ARRIVED = 0.02;
/** Look for another way after this many steps without progress. */
const STALLED = 20;
const RETRY = 5 * MINUTE;
/** Steps between two reported poses. */
const POSE_EVERY = 4;
/** After a long gap only this many days are walked in full. They still fill the whole history. */
const FULL_DAYS = 7;
/** Distance from furniture to someone who stands beside it. */
const BESIDE = BODY_RADIUS + 0.07;
/** Distance from a lamp to the feet of someone who reaches up to it. */
const REACH = 0.55;

const hours = (value: number) => String(value).padStart(2, '0') + ':00';
const distance = (from: Position, [x, z]: Waypoint) => Math.hypot(x - from.x, z - from.z);

/** Direction from the middle of a piece of furniture. */
type Side = [dx: number, dz: number];
const ALL_SIDES: Side[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** A spot in the town and the way someone faces there. */
interface Place {
  position: Position;
  heading: number;
}

interface Home {
  record: ResidentRecord;
  /** Lying in bed, standing beside it and standing at work. */
  bed: Place;
  bedside: Place;
  work: Place;
  errands: { errand: Errand; place: Place }[];
}

/** Time of day of a clock time or a difference between two. */
const timeOfDay = (value: number) => ((value % DAY) + DAY) % DAY;

/** What the clock asks for: free time, getting ready or the shift. */
function duty({ shift }: ResidentRecord, time: number): 'off' | 'early' | 'shift' {
  if (timeOfDay(time - shift.start * HOUR) < timeOfDay((shift.end - shift.start) * HOUR))
    return 'shift';
  return timeOfDay(shift.start * HOUR - time) <= GET_READY ? 'early' : 'off';
}

/** Whether an automatic lamp should burn. */
const isLit = ({ shift }: ResidentRecord, dusk: number, time: number) =>
  timeOfDay(time - dusk * HOUR) < timeOfDay((shift.end - dusk) * HOUR);

/** The next time the clock asks for something else. */
function nextChange({ shift, errands }: ResidentRecord, time: number): number {
  const changes = [shift.start * HOUR - GET_READY, shift.start * HOUR, shift.end * HOUR];
  for (const errand of errands) if (errand.kind === 'lamp') changes.push(errand.dusk * HOUR);
  return Math.min(...changes.map((at) => at + (Math.floor((time - at) / DAY) + 1) * DAY));
}

/** People asleep, at work and on their way between the two in one town. */
export function createResidents(world: LoadedWorld, records: ResidentRecord[]) {
  const { H } = world.land;
  const open = buildWalkMap(world.buildings, world.land);
  const map: WalkMap = {
    ...open,
    walls: [...open.walls, ...world.buildings.flatMap(doorLeaves)],
  };
  const homes = new Map(records.map((record) => [record.id, findHome(record)]));
  /** Routes already searched on each map, including the failed ones. */
  const searched = new WeakMap<WalkMap, Map<string, Waypoint[] | null>>();

  const residents = {
    /** Replace it when a wall changes. */
    map,

    /** Whether the schedule wants this lamp lit. */
    lit: (lamp: string, time: number): boolean =>
      records.some((record) =>
        record.errands.some(
          (errand) =>
            errand.kind === 'lamp' && errand.lamp === lamp && isLit(record, errand.dusk, time),
        ),
      ),

    /** Everyone where the schedule puts them, for a new world. */
    start: (time: number): ResidentState[] => records.map(({ id }) => settle(id, time)),

    /** Check saved residents. A world saved before they existed has none. */
    load(saved: unknown, time: number): ResidentState[] {
      if (saved === undefined) return residents.start(time);
      if (!Array.isArray(saved)) throw new Error('Invalid resident save: residents must be a list');
      const people = saved.map(checkResident);
      for (const { id } of people) {
        if (!homes.has(id)) throw new Error(`Invalid resident save: unknown resident ${id}`);
        if (people.filter((person) => person.id === id).length > 1)
          throw new Error(`Invalid resident save: ${id} appears twice`);
      }
      return records.map(({ id }) => {
        const person = people.find((entry) => entry.id === id);
        // The town may have changed since the save. Someone with no way home starts over.
        const lost =
          !person ||
          person.activity === 'asleep' ||
          (person.errand !== null &&
            !homes.get(id)!.errands.some(({ errand }) => errand.id === person.errand)) ||
          !route(person.position, homes.get(id)!.bedside.position);
        return lost ? settle(id, time) : person;
      });
    },

    /** What a viewer may know. */
    view(person: ResidentState, time: number): ResidentView {
      const { name, building } = homes.get(person.id)!.record;
      const waiting = person.retryAt !== null;
      return { id: person.id, name, building, waiting, ...poseOf(person, time) };
    },

    /**
     * Everyone at clock time `to`, from their state at `from`. The input stays as it is, but
     * `lamps` holds the new state of the lamps afterwards. Lamp settings may change between calls.
     */
    advance(
      people: ResidentState[],
      from: number,
      to: number,
      lamps: Lamps,
      observer: Observer,
    ): ResidentState[] {
      if (from === to) return people;
      const end = Math.floor(to / STEP) * STEP;
      return structuredClone(people).map((person) => {
        const { record } = homes.get(person.id)!;
        let time = Math.floor(from / STEP) * STEP;
        const think = () => {
          const before = person.activity;
          decide(person, time, lamps, observer);
          return person.activity !== before;
        };
        const report = () => observer.pose(person.id, poseOf(person, time));
        // Notice a new lamp setting now. Otherwise the size of the tick would decide when.
        if (think()) report();
        while (time < end) {
          if (person.route.length) {
            time += STEP;
            walk(person, time, observer);
          } else {
            // One full day brings the lamps to the same state every morning. After that every day
            // is the same, so skip most of a very long gap.
            if (person.activity === 'asleep')
              time += Math.max(0, Math.floor((end - time) / DAY) - FULL_DAYS) * DAY;
            const next = Math.min(
              nextChange(record, time),
              person.retryAt ?? Infinity,
              person.doneAt ?? Infinity,
            );
            time = Math.min(end, Math.max(time, next));
            if (person.retryAt !== null && time >= person.retryAt) plan(person, time, observer);
          }
          if (think() || (person.route.length && (time / STEP) % POSE_EVERY === 0)) report();
        }
        return person;
      });
    },
  };

  /** Shortest way on the current map. */
  function route(from: Position, to: Position): Waypoint[] | null {
    const { map } = residents;
    const routes = searched.get(map) ?? new Map<string, Waypoint[] | null>();
    searched.set(map, routes);
    const key = JSON.stringify([from, to]);
    let found = routes.get(key);
    if (found === undefined) routes.set(key, (found = findRoute(map, H, from, to)));
    return found && [...found];
  }

  function findHome(record: ResidentRecord): Home {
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
    const place = ({ room }: Furniture, x: number, z: number, dx: number, dz: number): Place => {
      const [wx, wz] = toWorld(frame, x, z);
      const y = groundAt(map, H, wx, wz, building.y + room.y);
      return { position: { x: wx, y, z: wz }, heading: building.ry + Math.atan2(dx, dz) };
    };
    /** The free spot closest to the middle of the item, on one of these sides. */
    const standBeside = (furniture: Furniture, sides: Side[]): Place => {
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
        ({ position: { x, y, z } }: Place) =>
          footing(map, H, x, z, y, room) !== null;
      return (
        places.find(free(ELBOW_ROOM)) ??
        places.find(free(0)) ??
        missing('free floor beside ' + item.id)
      );
    };

    const bed = furniture(record.bed);
    const { x, z } = centre(bed.item);
    const head = wallEnd(bed, long(bed));
    const lying = long(bed) === 'x' ? place(bed, x, z, -head, 0) : place(bed, x, z, 0, -head);
    const counter = furniture(record.workplace);
    const staff = long(counter) === 'x' ? 'z' : 'x';
    const back = wallEnd(counter, staff);
    /** On the ground floor, looking out of the building. */
    const facingOut = (x: number, z: number): Place => {
      const y = groundAt(map, H, x, z, building.y);
      return { position: { x, y, z }, heading: building.ry };
    };
    const placeOf = (errand: Errand): Place => {
      if (errand.kind === 'door') {
        const { x, z } = startInside(building).position;
        return facingOut(x, z);
      }
      const lamp = world.lamps.find(({ id }) => id === errand.lamp) ?? missing(errand.lamp);
      const [x, z] = toLocal(frame, lamp.x, lamp.z);
      return facingOut(...toWorld(frame, x, z - REACH));
    };
    return {
      record,
      errands: record.errands.map((errand) => ({ errand, place: placeOf(errand) })),
      bed: lying,
      bedside: standBeside(bed, ALL_SIDES),
      work: standBeside(counter, [staff === 'x' ? [back, 0] : [0, back]]),
    };
  }

  /** Put someone where the schedule wants them. Never use it on someone awake in a running world. */
  function settle(id: string, time: number): ResidentState {
    const { record, bed, work } = homes.get(id)!;
    const now = duty(record, time);
    const { position, heading } = now === 'off' ? bed : work;
    return {
      id,
      activity: now === 'off' ? 'asleep' : now === 'early' ? 'opening' : 'working',
      errand: null,
      doneAt: null,
      onShift: now === 'shift',
      position: { ...position },
      heading,
      verticalSpeed: 0,
      onGround: true,
      route: [],
      stalled: 0,
      retryAt: null,
    };
  }

  function plan(person: ResidentState, time: number, observer: Observer): void {
    const { record, bedside, work, errands } = homes.get(person.id)!;
    const target =
      errands.find(({ errand }) => errand.id === person.errand)?.place ??
      (person.activity === 'toBed' ? bedside : work);
    const found = route(person.position, target.position);
    if (!found && person.retryAt === null)
      observer.event({ time, text: `Way blocked · ${record.name} waiting` });
    person.route = found ?? [];
    person.retryAt = found ? null : time + RETRY;
    person.stalled = 0;
  }

  /** Whether an errand is worth starting or going on with at `time`. */
  function isDue(errand: Errand, person: ResidentState, time: number, lamps: Lamps): boolean {
    const { record } = homes.get(person.id)!;
    const now = duty(record, time);
    if (errand.kind === 'door') return now === 'early';
    const { auto, on } = lamps[errand.lamp];
    const closing = now === 'off' && timeOfDay(time - record.shift.end * HOUR) < CLOSING;
    return auto && on !== isLit(record, errand.dusk, time) && (person.onShift || closing);
  }

  /**
   * Follow the clock at `time`: get up, set out, arrive, do an errand, start or stop work.
   * A second call at the same time changes nothing.
   */
  function decide(person: ResidentState, time: number, lamps: Lamps, observer: Observer): void {
    const { record, bed, bedside, work, errands } = homes.get(person.id)!;
    const now = duty(record, time);
    const tell = (cause: string, what: string) =>
      observer.event({ time, text: `${cause} · ${record.name} ${what}` });
    const setOut = (activity: Activity, errand: string | null = null) => {
      person.activity = activity;
      person.errand = errand;
      person.doneAt = person.retryAt = null;
      plan(person, time, observer);
    };
    /** Start the first errand of this kind that is due. Without one do `otherwise`. */
    const setOutFor = (kind: Errand['kind'], otherwise?: Activity) => {
      const next = errands.find(
        ({ errand }) => errand.kind === kind && isDue(errand, person, time, lamps),
      );
      if (next) setOut('toErrand', next.errand.id);
      else if (otherwise) setOut(otherwise);
    };
    const settleAt = (activity: Activity, { position, heading }: Place) => {
      person.activity = activity;
      person.position = { ...position };
      person.heading = heading;
    };

    if (now === 'off' && person.onShift) {
      person.onShift = false;
      tell('Shift end', 'finished work');
    }

    const current = errands.find(({ errand }) => errand.id === person.errand);
    if (current) {
      const { errand, place } = current;
      const going = person.activity === 'toErrand';
      if (going && isDue(errand, person, time, lamps)) {
        if (person.route.length || person.retryAt !== null) return;
        settleAt('atErrand', place);
        person.doneAt = time + STAY;
        if (errand.kind === 'lamp') {
          const lamp = lamps[errand.lamp];
          lamp.on = !lamp.on;
          lamp.changedAt = time;
          const isDusk = timeOfDay(time - errand.dusk * HOUR) < HOUR;
          if (lamp.on) tell(isDusk ? 'Dusk' : 'After dark', 'lit the lamp');
          else tell(now === 'off' ? 'Closing' : 'Daylight', 'put out the lamp');
        }
        return;
      }
      if (!going && time < person.doneAt!) return;
      setOutFor('lamp', now === 'off' ? 'toBed' : 'toWork');
      return;
    }

    if (now === 'off') {
      if (person.activity !== 'asleep' && person.activity !== 'toBed') setOutFor('lamp', 'toBed');
    } else if (person.activity === 'asleep') {
      settleAt('toWork', bedside);
      tell(`Shift at ${hours(record.shift.start)}`, 'got up');
      setOutFor('door', 'toWork');
    } else if (person.activity === 'toBed') setOutFor('door', 'toWork');

    const arrived = !person.route.length && person.retryAt === null;
    if (arrived && person.activity === 'toWork') settleAt('opening', work);
    if (person.activity === 'opening' && now === 'shift') {
      person.activity = 'working';
      if (!person.onShift) tell('Shift start', 'started work');
      person.onShift = true;
    }
    if (person.activity === 'working') setOutFor('lamp');
    if (arrived && person.activity === 'toBed') {
      settleAt('asleep', bed);
      tell('After work', 'went to bed');
    }
  }

  /** One step along the route, ending at `time`. */
  function walk(person: ResidentState, time: number, observer: Observer): void {
    const { position } = person;
    const [x, z] = person.route[0];
    const before = distance(position, person.route[0]);
    const onStairs = stairHeight(residents.map, position.x, position.z) !== null;
    const speed = Math.min(onStairs ? STAIR_SPEED : WALK_SPEED, before / SECONDS);
    if (before > ARRIVED) {
      const direction = { x: (x - position.x) / before, z: (z - position.z) / before };
      person.heading = Math.atan2(direction.x, direction.z);
      stepWalker(person, { ...direction, speed, jump: false }, SECONDS, residents.map, H);
    }
    const left = distance(position, person.route[0]);
    if (left <= ARRIVED) {
      person.route.shift();
      person.stalled = 0;
    } else if (before - left > (speed * SECONDS) / 5) person.stalled = 0;
    else if (++person.stalled >= STALLED) plan(person, time, observer);
  }

  // Fail at the start when the town data cuts someone off. This also prepares the daily routes.
  for (const { record, bedside, work, errands } of homes.values()) {
    const connect = (from: Place, to: Place, what: string) => {
      if (!route(from.position, to.position))
        throw new Error(`${record.name} finds no way ${what}`);
    };
    connect(bedside, work, `from ${record.bed} to ${record.workplace}`);
    connect(work, bedside, `from ${record.workplace} to ${record.bed}`);
    for (const { errand, place } of errands) {
      const [start, end] = errand.kind === 'door' ? [bedside, work] : [work, bedside];
      connect(start, place, `to ${errand.id}`);
      connect(place, work, `from ${errand.id} to ${record.workplace}`);
      connect(place, end, `on from ${errand.id}`);
    }
  }
  return residents;
}

export type Residents = ReturnType<typeof createResidents>;

function poseOf({ position, heading, activity, errand }: ResidentState, time: number): Pose {
  return { time, ...position, heading, activity, errand };
}

const centre = ({ x0, x1, z0, z1 }: Box) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 });

/** Return the known fields of one saved resident, or throw with the name of the bad one. */
function checkResident(value: unknown): ResidentState {
  const saved = (value ?? {}) as Partial<ResidentState>;
  const { id, activity, position, heading, verticalSpeed, onGround, route, stalled, retryAt } =
    saved;
  // Saves from before the errands do not have these.
  const { errand = null, doneAt = null, onShift = activity === 'working' } = saved;
  const need = (ok: boolean, field: keyof ResidentState) => {
    if (!ok) throw new Error(`Invalid resident save: ${id}.${field}`);
  };
  need(typeof id === 'string', 'id');
  need(ACTIVITIES.includes(activity!), 'activity');
  need([position?.x, position?.y, position?.z].every(Number.isFinite), 'position');
  need(Number.isFinite(heading), 'heading');
  need(Number.isFinite(verticalSpeed), 'verticalSpeed');
  need(typeof onGround === 'boolean', 'onGround');
  need(
    Array.isArray(route) &&
      route.every((at) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite)),
    'route',
  );
  need(Number.isSafeInteger(stalled) && stalled! >= 0, 'stalled');
  need(retryAt === null || Number.isSafeInteger(retryAt), 'retryAt');
  need(typeof onShift === 'boolean', 'onShift');
  const onErrand = activity === 'toErrand' || activity === 'atErrand';
  need(onErrand ? typeof errand === 'string' : errand === null, 'errand');
  need(activity === 'atErrand' ? Number.isSafeInteger(doneAt) : doneAt === null, 'doneAt');
  // Someone on the way needs somewhere to go or a time to try again.
  const walking = ['toWork', 'toErrand', 'toBed'].includes(activity!);
  need(walking === (route!.length > 0 || retryAt !== null), 'route');
  const { x, y, z } = position!;
  return {
    id: id!,
    activity: activity!,
    errand,
    doneAt,
    onShift,
    position: { x, y, z },
    heading: heading!,
    verticalSpeed: verticalSpeed!,
    onGround: onGround!,
    route: route!,
    stalled: stalled!,
    retryAt: retryAt!,
  };
}
