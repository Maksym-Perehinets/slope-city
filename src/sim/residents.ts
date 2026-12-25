/* The people of the town and their day. Plain rules without page code, run by the server. */
import type { LoadedWorld } from '../world/load';
import { allowed, choose, goalOf, isLampDue, type Goal } from './choice';
import { stepWalker, type Walker } from './movement';
import { awakeSince, hunger, needChanges, sleepUntil, tiredness } from './needs';
import { findHome, type Place, type Spot, type Stop } from './places';
import { cut, findRoute, type MapAt, type Position, type Waypoint } from './route';
import { DAY, HOUR, MINUTE, changesOf, duty, isLit, lastAt, nextAt } from './schedule';
import { buildWalkMap, doorLeaves, stairHeight, type WalkMap } from './walk-map';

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

/**
 * Something to do away from bed and work. Saved worlds refer to its ID, which is not `bed` or
 * `work`. The first free one of a kind comes first.
 */
export type Errand = { id: string } & (
  | {
      /** Look at the front door from inside before the shift. */
      kind: 'door';
    }
  | {
      /** Keep a lamp lit from dusk until the end of the shift. A lamp has at most one keeper. */
      kind: 'lamp';
      lamp: string;
      /** Whole hour of the day. */
      dusk: number;
    }
  | {
      /** Right after getting up, when hungry, or once a day in free time. */
      kind: 'wash' | 'meal' | 'quiet';
      stops: Stop[];
    }
);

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
  'idle',
] as const;
export type Activity = (typeof ACTIVITIES)[number];

/** Everything about one resident that a save must keep. */
export interface ResidentState extends Walker {
  id: string;
  activity: Activity;
  /** ID of the errand they are on. */
  errand: string | null;
  /** Which place of the errand, from 0. */
  stop: number;
  /** Clock time when they are done at this place. */
  doneAt: number | null;
  /** Started work and not finished yet. Errands during the shift do not end it. */
  onShift: boolean;
  /** Clock time of the last meal. */
  ateAt: number;
  /** Clock time without any tiredness: behind them when awake, ahead when asleep. */
  restedAt: number;
  /** Errands done since they got up. */
  done: string[];
  /** Clock time of the next try for everything they had no way to. */
  blocked: Record<Goal, number>;
  /** Yaw of the way they face, or from head to feet in bed. */
  heading: number;
  /** Corners still to pass. Empty unless walking. */
  route: Waypoint[];
  /** Steps in a row without getting closer to the next corner. */
  stalled: number;
}

/** Where a resident is seen at one moment. */
export interface Pose extends Position {
  time: number;
  heading: number;
  activity: Activity;
  errand: string | null;
  stop: number;
}

/** One resident as the server shows them. */
export interface ResidentView extends Pose {
  id: string;
  name: string;
  building: string;
  /** No way is free right now. */
  waiting: boolean;
  /** Whole percent. */
  hunger: number;
  tiredness: number;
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

/** People move in fixed steps of clock time, so the size of a server tick changes nothing. */
const STEP = 3000;
/** One clock minute passes in one second on screen. */
const SECONDS = STEP / MINUTE;
/** In metres per second on screen. */
const WALK_SPEED = 1.3;
/** Horizontal speed on the steep stairs. */
const STAIR_SPEED = 0.7;
/** A corner counts as reached within this distance. */
const ARRIVED = 0.02;
/** Look for another way after this many steps without progress. */
const STALLED = 20;
const RETRY = 5 * MINUTE;
/** Steps between two reported poses. */
const POSE_EVERY = 4;
/** The last days of a long gap are always walked in full. They fill the whole history. */
const FULL_DAYS = 10;

const WALKING: Activity[] = ['toWork', 'toErrand', 'toBed'];
const hours = (value: number) => String(value).padStart(2, '0') + ':00';
const distance = (from: Position, [x, z]: Waypoint) => Math.hypot(x - from.x, z - from.z);

/** A usual day for someone whose needs were never saved. */
function usualNeeds({ shift }: ResidentRecord, time: number, asleep: boolean) {
  const bedtime = lastAt(shift.end * HOUR, time);
  const morning = lastAt((shift.start - 4) * HOUR, time);
  return asleep
    ? { ateAt: Math.min(time, bedtime + HOUR), restedAt: Math.min(time, bedtime + HOUR) + 8 * HOUR }
    : { ateAt: Math.min(time, morning + 1.5 * HOUR), restedAt: morning };
}

/** People asleep, at work, on errands and on their way in one town. */
export function createResidents(world: LoadedWorld, records: ResidentRecord[]) {
  const { H } = world.land;
  const open = buildWalkMap(world.buildings, world.land);
  const map: WalkMap = {
    ...open,
    walls: [...open.walls, ...world.buildings.flatMap(doorLeaves)],
  };
  const homes = new Map(records.map((record) => [record.id, findHome(world, map, record)]));
  /** Routes already searched on each map, including the failed ones. */
  const searched = new WeakMap<WalkMap, Map<string, Waypoint[] | null>>();
  /** Each map in small squares, for walking. */
  const squares = new WeakMap<WalkMap, MapAt>();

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
      const people = saved.map((value: unknown) => {
        const id = (value as Partial<ResidentState> | null)?.id;
        if (typeof id !== 'string') throw new Error(`Invalid resident save: ${id}.id`);
        const home = homes.get(id);
        if (!home) throw new Error(`Invalid resident save: unknown resident ${id}`);
        return checkResident(value as Partial<ResidentState>, home.record, time);
      });
      for (const { id } of people)
        if (people.filter((person) => person.id === id).length > 1)
          throw new Error(`Invalid resident save: ${id} appears twice`);
      return records.map(({ id }) => {
        const person = people.find((entry) => entry.id === id);
        if (!person) return settle(id, time);
        const { position, heading } = placeOf(id, 'bed').pose;
        if (person.activity === 'asleep') return { ...person, position: { ...position }, heading };
        // The town may have changed since the save. Someone with no way home starts over.
        const place = homes.get(id)!.places.get(goalOf(person) ?? 'work')?.[person.stop];
        if (!place) return settle(id, time);
        const from = person.activity === 'atErrand' ? place.stand.position : person.position;
        return route(from, placeOf(id, 'bed').stand.position) ? person : settle(id, time);
      });
    },

    /** What a viewer may know. */
    view(person: ResidentState, time: number): ResidentView {
      const { record, places } = homes.get(person.id)!;
      const { name, building, errands } = record;
      const waiting =
        person.activity === 'idle' && Object.values(person.blocked).some((at) => at > time);
      // The needs go down during the last part of a meal.
      const stops = places.get(person.errand ?? '');
      const isEating =
        person.doneAt !== null &&
        person.stop === stops!.length - 1 &&
        errands.some(({ id, kind }) => id === person.errand && kind === 'meal');
      const left = isEating ? (person.doneAt! - time) / stops![person.stop].stay : 1;
      return {
        id: person.id,
        name,
        building,
        waiting,
        hunger: Math.round(100 * hunger(person, time) * left),
        tiredness: Math.round(100 * tiredness(person, time)),
        ...poseOf(person, time),
      };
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
        const daily = changesOf(record);
        /** States at the start of the shift, with their clock times. */
        const seen = new Map<string, number>();
        let time = Math.floor(from / STEP) * STEP;
        const think = () => {
          const { activity, errand } = person;
          decide(person, time, lamps, observer);
          return person.activity !== activity || person.errand !== errand;
        };
        const report = () => observer.pose(person.id, poseOf(person, time));
        // Notice a new lamp setting now. Otherwise the size of the tick would decide when.
        if (think()) report();
        while (time < end) {
          if (person.route.length) {
            time += STEP;
            walk(person, time, observer);
          } else time = Math.min(end, nextChange(person, daily, time));
          if (think() || (person.route.length && (time / STEP) % POSE_EVERY === 0)) report();

          // The same state at the same time of day means that the days since then repeat for ever.
          const rest = end - time - FULL_DAYS * DAY;
          if (rest <= 0 || lastAt(record.shift.start * HOUR, time) !== time) continue;
          const state = stateKey(person, record, lamps, time);
          const before = seen.get(state);
          seen.set(state, time);
          if (before === undefined) continue;
          const skip = Math.floor(rest / (time - before)) * (time - before);
          moveOn(person, record, lamps, before, skip);
          time += skip;
        }
        return person;
      });
    },
  };

  const placeOf = (id: string, goal: Goal, stop = 0): Place =>
    homes.get(id)!.places.get(goal)![stop];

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

  /** Put someone where the schedule wants them. Never use it on someone awake in a running world. */
  function settle(id: string, time: number): ResidentState {
    const { record } = homes.get(id)!;
    const now = duty(record, time);
    const asleep = now === 'off';
    const { position, heading } = placeOf(id, asleep ? 'bed' : 'work').pose;
    return {
      id,
      activity: asleep ? 'asleep' : now === 'early' ? 'opening' : 'working',
      errand: null,
      stop: 0,
      doneAt: null,
      onShift: now === 'shift',
      ...usualNeeds(record, time, asleep),
      done: asleep ? [] : record.errands.map((errand) => errand.id),
      blocked: {},
      position: { ...position },
      heading,
      verticalSpeed: 0,
      onGround: true,
      route: [],
      stalled: 0,
    };
  }

  const takePose = (person: ResidentState, { position, heading }: Spot) => {
    person.position = { ...position };
    person.heading = heading;
  };

  function stopHere(person: ResidentState): void {
    person.activity = 'idle';
    person.errand = person.doneAt = null;
    person.stop = person.stalled = 0;
    person.route = [];
  }

  /** Remember that there is no way to `goal` and tell it once. */
  function block(person: ResidentState, goal: Goal, time: number, observer: Observer): void {
    const { name, errands } = homes.get(person.id)!.record;
    const kindOf = (goal: Goal) => errands.find(({ id }) => id === goal)?.kind ?? goal;
    const kind = kindOf(goal);
    const missed: Record<string, string> = {
      lamp: 'reach the lamp',
      door: 'reach the front door',
      meal: 'get to a meal',
      work: 'get to work',
      bed: 'get to bed',
    };
    const isKnown = Object.keys(person.blocked).some((other) => kindOf(other) === kind);
    if (!isKnown && missed[kind])
      observer.event({ time, text: `Way blocked · ${name} could not ${missed[kind]}` });
    person.blocked[goal] = time + RETRY;
  }

  /** Step 3. Start with `goal` unless a part of the way is blocked. */
  function setOut(person: ResidentState, goal: Goal, time: number, observer: Observer): boolean {
    const stops = homes
      .get(person.id)!
      .places.get(goal)!
      .map(({ stand }) => stand.position);
    const found = route(person.position, stops[0]);
    if (!found || stops.some((stop, i) => i > 0 && !route(stops[i - 1], stop))) {
      block(person, goal, time, observer);
      return false;
    }
    delete person.blocked[goal];
    stopHere(person);
    person.activity = goal === 'work' ? 'toWork' : goal === 'bed' ? 'toBed' : 'toErrand';
    if (person.activity === 'toErrand') person.errand = goal;
    person.route = found;
    return true;
  }

  /** Walk on to the place they are heading for, or give up. */
  function walkOn(person: ResidentState, time: number, observer: Observer): void {
    const goal = goalOf(person)!;
    const found = route(person.position, placeOf(person.id, goal, person.stop).stand.position);
    person.stalled = 0;
    if (found) person.route = found;
    else {
      stopHere(person);
      block(person, goal, time, observer);
    }
  }

  /** Finish what is over at `time`: a walk, a stay, a night or a shift. */
  function finish(person: ResidentState, time: number, lamps: Lamps, observer: Observer): void {
    const { record, places } = homes.get(person.id)!;
    const now = duty(record, time);
    const tell = (cause: string, what: string) =>
      observer.event({ time, text: `${cause} · ${record.name} ${what}` });

    if (now !== 'shift' && person.onShift) {
      person.onShift = false;
      tell('Shift end', 'finished work');
    }
    const errand = record.errands.find(({ id }) => id === person.errand);
    const goal = goalOf(person);
    const place = goal ? places.get(goal)![person.stop] : null;
    if (WALKING.includes(person.activity)) {
      if (person.route.length) return;
      if (errand?.kind === 'lamp' && !isLampDue(record, errand, person, time, lamps)) return;
      takePose(person, place!.pose);
      if (person.activity === 'toBed') {
        person.restedAt = sleepUntil(person, time);
        person.activity = 'asleep';
        tell('Tired', 'went to bed');
      } else if (person.activity === 'toWork') person.activity = 'opening';
      else {
        person.activity = 'atErrand';
        person.doneAt = time + place!.stay;
        if (errand!.kind === 'meal' && person.stop === places.get(goal!)!.length - 1)
          tell('Hungry', place!.pose === place!.stand ? 'ate at work' : 'sat down to eat');
        if (errand!.kind === 'lamp') {
          const lamp = lamps[errand!.lamp];
          lamp.on = !lamp.on;
          lamp.changedAt = time;
          const isDusk = time - lastAt(errand!.dusk * HOUR, time) < HOUR;
          if (lamp.on) tell(isDusk ? 'Dusk' : 'After dark', 'lit the lamp');
          else tell(now === 'off' ? 'Closing' : 'Daylight', 'put out the lamp');
        }
      }
    } else if (person.activity === 'atErrand' && time >= person.doneAt!) {
      takePose(person, place!.stand);
      if (person.stop < places.get(goal!)!.length - 1) {
        person.stop++;
        person.doneAt = null;
        person.activity = 'toErrand';
        walkOn(person, time, observer);
      } else {
        if (errand!.kind === 'meal') person.ateAt = time;
        if (!person.done.includes(goal!)) person.done.push(goal!);
        stopHere(person);
      }
    } else if (person.activity === 'asleep' && (now !== 'off' || time >= person.restedAt)) {
      takePose(person, place!.stand);
      tell(now === 'off' ? 'Rested' : `Shift at ${hours(record.shift.start)}`, 'got up');
      person.restedAt = awakeSince(person, time);
      person.done = [];
      stopHere(person);
    }

    if (person.activity === 'opening' && now === 'shift') {
      person.activity = 'working';
      if (!person.onShift) tell('Shift start', 'started work');
      person.onShift = true;
    }
  }

  /** A second call at the same time changes nothing. */
  function decide(person: ResidentState, time: number, lamps: Lamps, observer: Observer): void {
    const { record } = homes.get(person.id)!;
    finish(person, time, lamps, observer);
    for (;;) {
      const goal = choose(record, person, allowed(record, person, time, lamps), time);
      if (goal === goalOf(person)) return;
      if (goal === null) return stopHere(person);
      // A blocked goal is not allowed for a while, so the next best one gets its turn.
      if (setOut(person, goal, time, observer)) return;
    }
  }

  /** One step along the route, ending at `time`. */
  function walk(person: ResidentState, time: number, observer: Observer): void {
    const { position } = person;
    const [x, z] = person.route[0];
    const before = distance(position, person.route[0]);
    let mapAt = squares.get(residents.map);
    if (!mapAt) squares.set(residents.map, (mapAt = cut(residents.map)));
    const map = mapAt(position.x, position.z);
    const onStairs = stairHeight(map, position.x, position.z) !== null;
    const speed = Math.min(onStairs ? STAIR_SPEED : WALK_SPEED, before / SECONDS);
    if (before > ARRIVED) {
      const direction = { x: (x - position.x) / before, z: (z - position.z) / before };
      person.heading = Math.atan2(direction.x, direction.z);
      stepWalker(person, { ...direction, speed, jump: false }, SECONDS, map, H);
    }
    const left = distance(position, person.route[0]);
    if (left <= ARRIVED) {
      person.route.shift();
      person.stalled = 0;
    } else if (before - left > (speed * SECONDS) / 5) person.stalled = 0;
    else if (++person.stalled >= STALLED) walkOn(person, time, observer);
  }

  // Fail at the start when the town data cuts someone off.
  for (const { record, places } of homes.values()) {
    const work = placeOf(record.id, 'work').stand.position;
    for (const [goal, stops] of places)
      for (const { stand } of stops)
        if (
          stand.position !== work &&
          !(route(work, stand.position) && route(stand.position, work))
        )
          throw new Error(`${record.name} finds no way between ${record.workplace} and ${goal}`);
  }
  return residents;
}

export type Residents = ReturnType<typeof createResidents>;

function poseOf({ position, heading, activity, errand, stop }: ResidentState, time: number): Pose {
  return { time, ...position, heading, activity, errand, stop };
}

/** The next clock time when someone who stands still may want something else. */
function nextChange(person: ResidentState, daily: number[], time: number): number {
  const changes = [
    ...daily.map((at) => nextAt(at, time)),
    ...needChanges(person),
    ...Object.values(person.blocked),
    person.doneAt ?? Infinity,
  ];
  // Stay on the grid of steps, also with an odd time in a save.
  return Math.ceil(Math.min(...changes.filter((at) => at > time)) / STEP) * STEP;
}

/** The lamps someone keeps. */
const lampsOf = ({ errands }: ResidentRecord, lamps: Lamps): LampState[] =>
  errands.flatMap((errand) => (errand.kind === 'lamp' ? [lamps[errand.lamp]] : []));

/**
 * Everything that decides what happens next. Times count from now. Those more than a day ago
 * are all the same: no need grows for longer and every retry is due.
 */
function stateKey(person: ResidentState, record: ResidentRecord, lamps: Lamps, time: number) {
  const { doneAt, ateAt, restedAt, blocked, ...rest } = person;
  const since = (at: number) => Math.max(at - time, -DAY);
  return JSON.stringify([
    rest,
    doneAt && since(doneAt),
    since(ateAt),
    since(restedAt),
    Object.entries(blocked)
      .map(([goal, at]) => [goal, since(at)])
      .sort(),
    lampsOf(record, lamps).map(({ on, auto }) => [on, auto]),
  ]);
}

/** Let `skip` pass for someone whose days repeat since `from`. What did not change then never does. */
function moveOn(
  person: ResidentState,
  record: ResidentRecord,
  lamps: Lamps,
  from: number,
  skip: number,
): void {
  const move = (at: number) => (at > from ? at + skip : at);
  person.ateAt = move(person.ateAt);
  person.restedAt = move(person.restedAt);
  if (person.doneAt !== null) person.doneAt = move(person.doneAt);
  for (const [goal, at] of Object.entries(person.blocked)) person.blocked[goal] = move(at);
  for (const lamp of lampsOf(record, lamps)) lamp.changedAt = move(lamp.changedAt);
}

/** Return the known fields of one saved resident, or throw with the name of the bad one. */
function checkResident(
  saved: Partial<ResidentState> & { retryAt?: number | null },
  record: ResidentRecord,
  time: number,
): ResidentState {
  const { id, position, heading, verticalSpeed, onGround, route, stalled } = saved;
  let { activity } = saved;
  const need = (ok: boolean, field: keyof ResidentState) => {
    if (!ok) throw new Error(`Invalid resident save: ${id}.${field}`);
  };
  const isPlain = (value: unknown) =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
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
  // Saves from before the errands do not have these.
  let { errand = null } = saved;
  const { doneAt = null, onShift = activity === 'working' } = saved;
  need(typeof onShift === 'boolean', 'onShift');
  const onErrand = activity === 'toErrand' || activity === 'atErrand';
  need(onErrand ? typeof errand === 'string' : errand === null, 'errand');
  need(activity === 'atErrand' ? Number.isSafeInteger(doneAt) : doneAt === null, 'doneAt');
  // Before the needs someone without a free way kept waiting where they were.
  if (WALKING.includes(activity!) && Number.isSafeInteger(saved.retryAt)) {
    activity = 'idle';
    errand = null;
  }
  need(WALKING.includes(activity!) === route!.length > 0, 'route');
  // Saves from before the needs do not have these.
  const isAsleep = activity === 'asleep';
  const {
    ateAt,
    restedAt,
    stop = 0,
    done = isAsleep ? [] : record.errands.map((errand) => errand.id),
    blocked = {},
  } = { ...usualNeeds(record, time, isAsleep), ...saved };
  need(Number.isSafeInteger(ateAt) && ateAt <= time, 'ateAt');
  // Nobody sleeps longer than eight hours.
  need(Number.isSafeInteger(restedAt) && restedAt <= time + (isAsleep ? 8 * HOUR : 0), 'restedAt');
  need(Number.isSafeInteger(stop) && stop >= 0, 'stop');
  need(Array.isArray(done) && done.every((id) => typeof id === 'string'), 'done');
  need(isPlain(blocked) && Object.values(blocked).every(Number.isSafeInteger), 'blocked');
  const { x, y, z } = position!;
  return {
    id: id!,
    activity: activity!,
    errand,
    stop,
    doneAt,
    onShift,
    ateAt,
    restedAt,
    done,
    blocked,
    position: { x, y, z },
    heading: heading!,
    verticalSpeed: verticalSpeed!,
    onGround: onGround!,
    route: route!,
    stalled: stalled!,
  };
}
