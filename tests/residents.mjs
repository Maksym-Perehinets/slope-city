import assert from 'node:assert/strict';
import test from 'node:test';
import { historyLimit, loadClock } from '../server/clock.mjs';
import {
  minute,
  hour,
  day,
  world,
  building,
  residents,
  openTown,
  lampId,
  onPlan,
  wall,
  blockedBy,
  porchClosed,
  auto,
  run,
  texts,
  worldAt,
  barmanAt,
  minutes,
} from './people.mjs';

// Open doors near his way, measured in the GLB: hinge, free edge and floor.
const doors = [
  [2.13, -1.3, 1.99, -0.35, 0],
  [0.08, -4.06, 1.03, -4.2, 0],
  [-3.12, -1.3, -3.26, -0.35, 0],
  [2.13, 0.08, 1.99, 1.03, 3.4],
  [0.08, 2.38, 1.03, 2.24, 3.4],
  [0.08, -3.37, 1.03, -3.51, 3.4],
];
/** Distance from a point to the line between two others. */
function gapTo(x, z, ax, az, bx, bz) {
  const along = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2);
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
}
test('a full day has the right activity at the right hours', () => {
  const at = (time) => {
    const { activity, errand, stop } = barmanAt(time);
    return errand ? `${activity} ${errand} ${stop}` : activity;
  };
  const day = [
    [17, 0, 'working'],
    [17, 59, 'working'],
    [18, 1, 'toErrand porch-lamp 0'],
    [18, 21, 'atErrand porch-lamp 0'],
    [18, 30, 'toErrand kitchen-meal 0'],
    [18, 38, 'atErrand kitchen-meal 0'],
    [18, 50, 'atErrand kitchen-meal 1'],
    [19, 4, 'toWork'],
    [19, 10, 'working'],
    [24, 59, 'working'],
    [25, 1, 'toErrand porch-lamp 0'],
    [25, 21, 'atErrand porch-lamp 0'],
    [25, 50, 'atErrand kitchen-meal 1'],
    [26, 10, 'toBed'],
    [26, 20, 'asleep'],
    [34, 18, 'asleep'],
    [34, 21, 'toErrand wash 0'],
    [34, 28, 'atErrand wash 0'],
    [35, 10, 'atErrand kitchen-meal 1'],
    [35, 30, 'toErrand porch 0'],
    [35, 50, 'atErrand porch 0'],
    [36, 15, 'toErrand stove 0'],
    [36, 40, 'atErrand stove 0'],
    [37, 14, 'atErrand stove 0'],
    [37, 16, 'toErrand front-door 0'],
    [37, 22, 'atErrand front-door 0'],
    [37, 30, 'toWork'],
    [37, 45, 'opening'],
    [38, 0, 'working'],
    [48, 0, 'working'],
  ];
  assert.deepEqual(
    day.map(([hours, value]) => at(minutes(hours, value))),
    day.map(([, , activity]) => activity),
  );
  const whole = run(residents.start(17 * hour), 17 * hour, 41 * hour);
  assert.deepEqual(
    whole.events.map(({ time, text }) => [Math.floor(time / minute), text]),
    [
      [18 * 60 + 20, 'Dusk · Barman lit the lamp'],
      [18 * 60 + 42, 'Hungry · Barman sat down to eat'],
      [25 * 60, 'Shift end · Barman finished work'],
      [25 * 60 + 20, 'Closing · Barman put out the lamp'],
      [25 * 60 + 42, 'Hungry · Barman sat down to eat'],
      [26 * 60 + 19, 'Tired · Barman went to bed'],
      [34 * 60 + 19, 'Rested · Barman got up'],
      [35 * 60 + 1, 'Hungry · Barman sat down to eat'],
      [38 * 60, 'Shift start · Barman started work'],
    ],
  );
  assert.equal(whole.lamp.changedAt, whole.events[3].time);
});

test('he looks out of the front door and stands under the lamp', () => {
  const door = barmanAt(minutes(37, 22));
  const inside = onPlan(door.position);
  assert(Math.abs(inside.x - building.o.door) < 0.01 && inside.z > 4.5 && inside.z < 5.875);
  const { barman, lamp } = worldAt(minutes(18, 21));
  const { x, y, z } = world.lamps.find(({ id }) => id === lampId);
  assert(Math.hypot(barman.position.x - x, barman.position.z - z) < 0.6);
  assert(y - barman.position.y > 2 && onPlan(barman.position).z > 6.4);
  assert(lamp.on);
  assert.deepEqual([door.heading, barman.heading], [building.ry, building.ry]);
  // Still dark a moment before he is there.
  const before = worldAt(lamp.changedAt - 3000);
  assert.deepEqual([before.barman.activity, before.lamp.on], ['toErrand', false]);
});

test('he works behind the counter and sleeps in his bed', () => {
  const fixture = (name) => building.data.fixtures.find((item) => item.id.endsWith(name));
  const work = barmanAt(17 * hour);
  const counter = fixture('counter-01');
  const spot = onPlan(work.position);
  assert(spot.x > counter.x0 && spot.x < counter.x1 && spot.z < counter.z0 && spot.z > -1.38);
  assert(Math.abs(spot.y - 0.04) < 0.001);
  // Facing the guests, away from the bottles.
  assert.equal(work.heading, building.ry);
  const bed = fixture('bed-02');
  const asleep = onPlan(barmanAt(30 * hour).position);
  assert(asleep.x > bed.x0 && asleep.x < bed.x1 && asleep.z > bed.z0 && asleep.z < bed.z1);
  assert(asleep.y > 3.4);
});

test('he walks at a normal pace and never through a wall, furniture or the air', () => {
  const { map } = residents;
  const step = 3000;
  let people = residents.start(17 * hour);
  const lamps = { [lampId]: auto(false) };
  let outside = 0;
  let steps = 0;
  let climbed = 0;
  for (let time = 17 * hour; time < 41 * hour; time += step) {
    const before = people[0];
    people = residents.advance(people, time, time + step, lamps, { event() {}, pose() {} });
    const [now] = people;
    // Getting into and out of bed and a chair are the only moves without a step.
    const isResting = ({ activity, stop }) =>
      activity === 'asleep' || (activity === 'atErrand' && stop === 1);
    if ([before, now].some(isResting)) continue;
    const { x, y, z } = now.position;
    const moved = Math.hypot(x - before.position.x, z - before.position.z);
    if (!moved) continue;
    steps++;
    // One step at walking speed, and up to 2 cm more to the exact place.
    assert(moved < 0.086, `moved ${moved} m in 0.05 s`);
    assert(Math.abs(y - before.position.y) < 0.15, `jumped from ${before.position.y} to ${y}`);
    const [ax, az, bx, bz] = [before.position.x, before.position.z, x, z];
    for (const [cx, cz, dx, dz, y0, y1] of map.walls) {
      if (y0 >= y + 1.75 || y1 <= y + 0.3) continue;
      const gap = gapTo(x, z, cx, cz, dx, dz);
      assert(gap > 0.37, `${gap} m from a wall at ${x}, ${z}`);
      const side = (px, pz) => Math.sign((dx - cx) * (pz - cz) - (dz - cz) * (px - cx));
      const across = (px, pz) => Math.sign((bx - ax) * (pz - az) - (bz - az) * (px - ax));
      assert(
        side(ax, az) === side(bx, bz) || across(cx, cz) === across(dx, dz),
        `crossed a wall at ${x}, ${z}`,
      );
    }
    const at = onPlan(now.position);
    if (at.z > 6) outside++;
    for (const [ax, az, bx, bz, floor] of doors) {
      if (at.y < floor - 1 || at.y > floor + 2) continue;
      const gap = gapTo(at.x, at.z, ax, az, bx, bz);
      assert(gap > 0.35, `${gap} m from the open door at ${ax}, ${az}`);
    }
    const { stair } = building.data;
    if (at.x > stair.x0 && at.x < stair.x1 && at.z > stair.z0 && at.z < stair.z1) {
      climbed++;
      const height = (stair.h * (stair.z1 - at.z)) / (stair.z1 - stair.z0);
      assert(Math.abs(at.y - Math.max(0.04, height)) < 0.02, `${at.y} on a stair of ${height}`);
    }
  }
  assert(steps > 3000 && climbed > 100, `${steps} steps, ${climbed} on the stairs`);
  assert(outside > 50, `${outside} steps on the porch`);
});

test('the size of a tick changes nothing', () => {
  const start = residents.start(17 * hour);
  const end = 65.123 * hour;
  const whole = run(start, 17 * hour, end);
  for (const tick of [minute, 10 * minute, 7777, 5 * hour])
    assert.deepEqual(run(start, 17 * hour, end, tick), whole, tick + ' ms');
  assert.equal(start[0].activity, 'working');
});

test('a very long gap is quick and ends like the full calculation', () => {
  const start = residents.start(17 * hour);
  const from = 17 * hour;
  const before = globalThis.performance.now();
  const jump = run(start, from, from + 4000 * day);
  assert(globalThis.performance.now() - before < 5000);
  assert(jump.events.length >= historyLimit);
  const ends = (result) => ({ ...result, events: result.events.slice(-historyLimit), poses: 0 });
  const night = 27 * hour;
  const { barman } = worldAt(night);
  const same = (people, time, lamp) => {
    const to = time + 15.6 * day;
    const jump = run(people, time, to, undefined, lamp);
    const full = run(people, time, to, day, lamp);
    assert(jump.poses.length < full.poses.length * 0.95, 'nothing skipped');
    assert.deepEqual(ends(jump), ends(full));
  };
  same(start, from, auto(false));
  same(start, from, { ...auto(true), auto: false });
  // The lamp burns while he sleeps, with the way to it free and blocked.
  same([barman], night, auto(true));
  residents.map = porchClosed;
  try {
    same([barman], night, auto(true));
    same([barman], night, auto(false));
  } finally {
    residents.map = openTown;
  }
});

test('he walks around a new obstacle', () => {
  const time = minutes(26, 4);
  const before = barmanAt(time);
  // His own door, after he has set out. The way around leads through both other bedrooms.
  residents.map = blockedBy(wall(2, 0, 3.2, 0, 3.4, 6.8));
  try {
    const { people, events, poses } = run([before], time, 27 * hour);
    assert.equal(people[0].activity, 'asleep');
    assert.deepEqual(
      events.map(({ text }) => text),
      ['Tired · Barman went to bed'],
    );
    assert(
      poses.some((pose) => onPlan(pose).x < -1 && onPlan(pose).z > 0),
      'no detour',
    );
  } finally {
    residents.map = openTown;
  }
});

test('he makes do without his bed until the way is free', () => {
  const time = minutes(26, 4);
  const before = barmanAt(time);
  // Across the whole stairs, in front of someone who is already on the way.
  residents.map = blockedBy(wall(4, -3, 5.4, -3, 0, 6));
  try {
    const waiting = run([before], time, 27 * hour);
    assert.deepEqual(texts(waiting), ['Way blocked · Barman could not get to bed']);
    assert.equal(waiting.people[0].activity, 'idle');
    assert.deepEqual(residents.load(waiting.people, 27 * hour)[0].activity, 'asleep');
    residents.map = openTown;
    const later = run(waiting.people, 27 * hour, 27.5 * hour);
    assert.equal(later.people[0].activity, 'asleep');
    assert.deepEqual(texts(later), ['Tired · Barman went to bed']);

    // Still blocked at the next shift. He works, and sleeps after it.
    residents.map = blockedBy(wall(4, -3, 5.4, -3, 0, 6));
    const nextDay = run([before], time, 38.5 * hour);
    assert.equal(nextDay.people[0].activity, 'working');
    assert.equal(residents.view(nextDay.people[0], 38.5 * hour).tiredness, 100);
    residents.map = openTown;
    assert.equal(run(nextDay.people, 38.5 * hour, 51 * hour).people[0].activity, 'asleep');
  } finally {
    residents.map = openTown;
  }
});

test('he waits when every way is blocked and goes on when one opens', () => {
  const time = minutes(37, 25);
  const before = barmanAt(time);
  const { x, z } = onPlan(before.position);
  const box = [
    [x - 0.6, z - 0.6, x + 0.6, z - 0.6],
    [x + 0.6, z - 0.6, x + 0.6, z + 0.6],
    [x + 0.6, z + 0.6, x - 0.6, z + 0.6],
    [x - 0.6, z + 0.6, x - 0.6, z - 0.6],
  ];
  residents.map = blockedBy(...box.map((line) => wall(...line, 0, 3)));
  try {
    const waiting = run([before], time, 39 * hour);
    assert.deepEqual(texts(waiting), ['Way blocked · Barman could not get to work']);
    assert.equal(waiting.people[0].activity, 'idle');
    assert.equal(residents.view(waiting.people[0], 39 * hour).waiting, true);
    residents.map = openTown;
    const later = run(waiting.people, 39 * hour, 40 * hour);
    assert.equal(later.people[0].activity, 'working');
    assert.deepEqual(texts(later), ['Shift start · Barman started work']);
  } finally {
    residents.map = openTown;
  }
});

test('old saves load and get their residents from the schedule', () => {
  const old = { paused: true, fast: false, history: [{ time: 1, text: 'x' }] };
  for (const [saved, on, activity] of [
    [true, true, 'working'],
    [false, false, 'working'],
    [{ ...old, time: 30 * hour, mode: 'auto' }, false, 'asleep'],
    [{ ...old, time: 20 * hour, mode: 'auto' }, true, 'working'],
    [{ ...old, time: 30 * hour, mode: true }, true, 'asleep'],
  ]) {
    const clock = loadClock(saved, residents);
    assert.deepEqual([clock.on, clock.residents[0].activity], [on, activity]);
  }
});

test('invalid residents are rejected by field', () => {
  const [good] = residents.start(17 * hour);
  const cases = [
    ['nobody', /residents must be a list/],
    [[null], /undefined\.id/],
    [[{ ...good, id: 'ghost' }], /unknown resident ghost/],
    [[good, good], /pine-knot-barman appears twice/],
    [[{ ...good, activity: 'flying' }], /pine-knot-barman\.activity/],
    [[{ ...good, position: { x: 1, y: null, z: 2 } }], /pine-knot-barman\.position/],
    [[{ ...good, heading: 'north' }], /pine-knot-barman\.heading/],
    [[{ ...good, route: [[1]] }], /pine-knot-barman\.route/],
    [[{ ...good, activity: 'toBed' }], /pine-knot-barman\.route/],
    [[{ ...good, stalled: -1 }], /pine-knot-barman\.stalled/],
    [[{ ...good, ateAt: 18 * hour }], /pine-knot-barman\.ateAt/],
    [[{ ...good, restedAt: 'never' }], /pine-knot-barman\.restedAt/],
    [[{ ...good, activity: 'asleep', restedAt: 26 * hour }], /pine-knot-barman\.restedAt/],
    [[{ ...good, stop: -1 }], /pine-knot-barman\.stop/],
    [[{ ...good, done: 'wash' }], /pine-knot-barman\.done/],
    [[{ ...good, blocked: { bed: 'soon' } }], /pine-knot-barman\.blocked/],
    [[{ ...good, onShift: 'yes' }], /pine-knot-barman\.onShift/],
    [[{ ...good, errand: 'porch-lamp' }], /pine-knot-barman\.errand/],
    [[{ ...good, activity: 'atErrand', errand: 'porch-lamp' }], /pine-knot-barman\.doneAt/],
  ];
  for (const [saved, message] of cases) {
    assert.throws(() => residents.load(saved, 17 * hour), message);
    assert.throws(() => residents.load(saved, 17 * hour), /Invalid resident save/);
  }
  // Far away or cut off after a change of the town. He starts over instead of staying stuck.
  const lost = { ...good, position: { x: 1e6, y: 0, z: 0 } };
  assert.deepEqual(residents.load([lost], 17 * hour), [good]);
  const forgotten = { ...good, activity: 'atErrand', errand: 'old-job', doneAt: 18 * hour };
  assert.deepEqual(residents.load([forgotten], 17 * hour), [good]);
  assert.deepEqual(residents.load([{ ...forgotten, errand: 'wash', stop: 1 }], 17 * hour), [good]);
});
