import assert from 'node:assert/strict';
import test from 'node:test';
import { advance, historyLimit, loadClock } from '../server/clock.mjs';
import { loadResidents, loadTown } from '../server/town.mjs';

const minute = 60000;
const hour = 60 * minute;
const day = 24 * hour;
const world = await loadTown();
const building = world.buildings.find(({ id }) => id === 'pine-knot-saloon');
const residents = await loadResidents();
const openTown = residents.map;
const id = 'pine-knot-barman';

/** Position on the floor plan of the saloon, with the height above its floor. */
function onPlan({ x, y, z }) {
  const dx = x - building.x;
  const dz = z - building.z;
  const c = Math.cos(building.ry);
  const s = Math.sin(building.ry);
  return { x: dx * c - dz * s, y: y - building.y, z: dx * s + dz * c };
}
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
/** World wall from two points on the plan. */
function wall(ax, az, bx, bz, y0, y1) {
  const c = Math.cos(building.ry);
  const s = Math.sin(building.ry);
  const at = (x, z) => [building.x + x * c + z * s, building.z - x * s + z * c];
  return [...at(ax, az), ...at(bx, bz), building.y + y0, building.y + y1];
}
const blockedBy = (...walls) => ({ ...openTown, walls: [...openTown.walls, ...walls] });

function run(people, from, to, tick = to - from) {
  const events = [];
  const poses = [];
  const observer = {
    event: (event) => events.push(event),
    pose: (_, pose) => poses.push(pose),
  };
  for (let time = from; time < to; time += tick)
    people = residents.advance(people, time, Math.min(to, time + tick), observer);
  return { people, events, poses };
}
/** The one resident at `time`, from the start of a new world. */
const barmanAt = (time) => run(residents.start(17 * hour), 17 * hour, time).people[0];

test('a full day has the right activity at the right hours', () => {
  const at = (hours) => barmanAt(hours * hour).activity;
  assert.deepEqual(
    [17, 24.9, 25.1, 25.4, 37.6, 37.7, 37.98, 38, 48].map(at),
    'working working toBed asleep asleep toWork opening working working'.split(' '),
  );
  const { events } = run(residents.start(17 * hour), 17 * hour, 41 * hour);
  assert.deepEqual(
    events.map(({ text }) => text),
    [
      'Shift end · Barman finished work',
      'After work · Barman went to bed',
      'Shift at 14:00 · Barman got up',
      'Shift start · Barman started work',
    ],
  );
  assert.deepEqual(
    [events[0].time, events[2].time, events[3].time],
    [25, 37 + 2 / 3, 38].map((h) => h * hour),
  );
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
  let steps = 0;
  let climbed = 0;
  for (let time = 17 * hour; time < 41 * hour; time += step) {
    const before = people[0];
    people = residents.advance(people, time, time + step, { event() {}, pose() {} });
    const [now] = people;
    // Getting into and out of bed is the only move without a step.
    if ([before, now].some(({ activity }) => activity === 'asleep')) continue;
    const { x, y, z } = now.position;
    const moved = Math.hypot(x - before.position.x, z - before.position.z);
    if (!moved) continue;
    steps++;
    assert(moved < 0.07, `moved ${moved} m in 0.05 s`);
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
  assert(steps > 500 && climbed > 100, `${steps} steps, ${climbed} on the stairs`);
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
  const to = from + 10 * day;
  const before = globalThis.performance.now();
  const jump = run(start, from, from + 4000 * day);
  assert(globalThis.performance.now() - before < 5000);
  assert(jump.events.length >= historyLimit);
  assert.deepEqual(
    run(start, from, to).events.slice(-historyLimit),
    run(start, from, to, day).events.slice(-historyLimit),
  );
});

test('a save in the middle of the stairs continues exactly', () => {
  const time = 25 * hour + 9.5 * minute;
  const before = barmanAt(time);
  const { y } = onPlan(before.position);
  assert(y > 1 && y < 2.5, 'not on the stairs: ' + y);
  const loaded = residents.load(JSON.parse(JSON.stringify([before])), time);
  assert.deepEqual(loaded, [before]);
  assert.deepEqual(run(loaded, time, 40 * hour), run([before], time, 40 * hour));
});

test('he walks around a new obstacle', () => {
  const time = 25 * hour + 2 * minute;
  const before = barmanAt(time);
  // His own door, after he has set out. The way around leads through both other bedrooms.
  residents.map = blockedBy(wall(2, 0, 3.2, 0, 3.4, 6.8));
  try {
    const { people, events, poses } = run([before], time, 26 * hour);
    assert.equal(people[0].activity, 'asleep');
    assert.deepEqual(
      events.map(({ text }) => text),
      ['After work · Barman went to bed'],
    );
    assert(
      poses.some((pose) => onPlan(pose).x < -1 && onPlan(pose).z > 0),
      'no detour',
    );
  } finally {
    residents.map = openTown;
  }
});

test('he waits when every way is blocked and goes on when one opens', () => {
  const time = 25 * hour + 2 * minute;
  const before = barmanAt(time);
  // Across the whole stairs, in front of someone who is already on the way.
  residents.map = blockedBy(wall(4, -3, 5.4, -3, 0, 6));
  try {
    const waiting = run([before], time, 27 * hour);
    assert.deepEqual(
      waiting.events.map(({ text }) => text),
      ['Way blocked · Barman waiting'],
    );
    assert.equal(residents.view(waiting.people[0], 27 * hour).waiting, true);
    assert.deepEqual(residents.load(waiting.people, 27 * hour)[0].activity, 'asleep');
    residents.map = openTown;
    const { people, events } = run(waiting.people, 27 * hour, 27.5 * hour);
    assert.equal(people[0].activity, 'asleep');
    assert.deepEqual(
      events.map(({ text }) => text),
      ['After work · Barman went to bed'],
    );

    // Still blocked at the next shift. He turns around and is on time again the day after.
    residents.map = blockedBy(wall(4, -3, 5.4, -3, 0, 6));
    const nextDay = run([before], time, 38.5 * hour);
    assert.equal(nextDay.people[0].activity, 'working');
    residents.map = openTown;
    assert.equal(run(nextDay.people, 38.5 * hour, 50 * hour).people[0].activity, 'asleep');
  } finally {
    residents.map = openTown;
  }
});

test('old saves load and get their residents from the schedule', () => {
  for (const saved of [
    true,
    { time: 30 * hour, mode: 'auto', paused: true, fast: false, history: [{ time: 1, text: 'x' }] },
  ]) {
    const clock = loadClock(saved);
    const [barman] = residents.load(clock.residents, clock.time);
    assert.equal(barman.activity, saved === true ? 'working' : 'asleep');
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
    [[{ ...good, retryAt: 'soon' }], /pine-knot-barman\.retryAt/],
  ];
  for (const [saved, message] of cases) {
    assert.throws(() => residents.load(saved, 17 * hour), message);
    assert.throws(() => residents.load(saved, 17 * hour), /Invalid resident save/);
  }
  // Far away or cut off after a change of the town. He starts over instead of staying stuck.
  const lost = { ...good, position: { x: 1e6, y: 0, z: 0 } };
  assert.deepEqual(residents.load([lost], 17 * hour), [good]);
});

test('lamp and resident events share one history in order', () => {
  const start = { ...loadClock(true), mode: 'auto', residents: residents.start(17 * hour) };
  const poses = [];
  const clock = advance(start, (5 * 24 * 60 * minute) / 60, undefined, residents, (name, pose) =>
    poses.push([name, pose]),
  );
  assert.equal(clock.time, 17 * hour + 5 * day);
  assert.equal(clock.history.length, historyLimit);
  const times = clock.history.map(({ time }) => time);
  assert.deepEqual(
    times,
    times.toSorted((a, b) => b - a),
  );
  const lamps = clock.history.filter(({ text }) => text.includes('Lamp'));
  assert.equal(lamps.length, 8);
  assert(poses.every(([name]) => name === id));
  assert.deepEqual(loadClock(JSON.parse(JSON.stringify(clock))), clock);
  assert.throws(
    () => loadClock({ ...clock, history: [...clock.history, clock.history[0]] }),
    /Invalid lamp save/,
  );
});
