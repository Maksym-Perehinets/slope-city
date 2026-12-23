import assert from 'node:assert/strict';
import test from 'node:test';
import { advance, commands, historyLimit, loadClock } from '../server/clock.mjs';
import {
  minute,
  hour,
  day,
  residents,
  openTown,
  id,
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

test('a new lamp setting acts at the same moment with every tick', () => {
  const start = 17 * hour + 1234;
  const before = worldAt(start, { ...auto(true), auto: false });
  const whole = run([before.barman], start, 20 * hour, undefined, auto(true));
  assert.deepEqual(texts(whole), [
    'Daylight · Barman put out the lamp',
    'Dusk · Barman lit the lamp',
  ]);
  for (const tick of [100 * 1000, minute])
    assert.deepEqual(run([before.barman], start, 20 * hour, tick, auto(true)), whole);
});

test('a restart in the middle of every walk and errand continues exactly', () => {
  const activities = new Set();
  for (const [hours, value] of [
    [18, 10],
    [18, 21],
    [18, 40],
    [25, 5],
    [25, 21],
    [25, 40],
    [37, 25],
    [37, 34],
    [37, 45],
  ]) {
    const time = minutes(hours, value);
    const { barman, lamp } = worldAt(time);
    activities.add(barman.activity + barman.errand);
    const loaded = residents.load(JSON.parse(JSON.stringify([barman])), time);
    assert.deepEqual(loaded, [barman]);
    const end = 40 * hour;
    assert.deepEqual(
      run(loaded, time, end, undefined, lamp),
      run([barman], time, end, undefined, lamp),
    );
  }
  assert.equal(activities.size, 6);
  const { y } = onPlan(barmanAt(minutes(25, 40)).position);
  assert(y > 1 && y < 2.5, 'not on the stairs: ' + y);
});

test('he never touches a lamp in manual mode', () => {
  for (const on of [true, false]) {
    const result = run(residents.start(17 * hour), 17 * hour, 65 * hour, undefined, {
      ...auto(on),
      auto: false,
    });
    assert.deepEqual([result.lamp.on, result.lamp.changedAt], [on, 0]);
    assert(!texts(result).some((text) => text.includes('lamp')));
    assert(result.poses.every(({ errand }) => errand !== 'porch-lamp'));
  }
});

test('with Automatic he corrects the lamp on his next chance', () => {
  const from = (time, on, to) =>
    run([worldAt(time, { ...auto(on), auto: false }).barman], time, to, undefined, auto(on));
  const lampTexts = (result) => texts(result).filter((text) => text.includes('lamp'));
  // During the shift, by day and after dark.
  assert.deepEqual(lampTexts(from(15 * hour + 2 * day, true, 16 * hour + 2 * day)), [
    'Daylight · Barman put out the lamp',
  ]);
  assert.deepEqual(lampTexts(from(21 * hour, false, 22 * hour)), [
    'After dark · Barman lit the lamp',
  ]);
  assert.deepEqual(lampTexts(from(21 * hour, true, 22 * hour)), []);
  // On the way to bed and asleep he leaves it for the next shift.
  for (const time of [minutes(25, 10), 27 * hour]) {
    assert.deepEqual(from(time, true, 38 * hour).lamp, auto(true));
    assert.deepEqual(lampTexts(from(time, true, 39 * hour)), [
      'Daylight · Barman put out the lamp',
    ]);
  }
});

test('he turns back when the owner takes over', () => {
  for (const [time, end, activity] of [
    [minutes(18, 10), minutes(18, 50), 'working'],
    [minutes(25, 10), minutes(25, 50), 'asleep'],
  ]) {
    const { barman, lamp } = worldAt(time);
    assert.equal(barman.errand, 'porch-lamp');
    const result = run([barman], time, end, undefined, { ...lamp, auto: false });
    assert.deepEqual(result.lamp, { ...lamp, auto: false });
    assert.equal(result.people[0].activity, activity);
    assert(!texts(result).some((text) => text.includes('lamp')));
  }
});

test('a blocked way leaves the lamp as it is', () => {
  const time = 17.5 * hour;
  const { barman } = worldAt(time);
  const late = worldAt(24 * hour);
  const halfway = worldAt(minutes(18, 5));
  const asleep = barmanAt(30 * hour);
  residents.map = porchClosed;
  try {
    const waiting = run([barman], time, 20 * hour);
    assert.deepEqual(texts(waiting), ['Way blocked · Barman waiting']);
    assert.equal(waiting.lamp.on, false);
    assert.equal(residents.view(waiting.people[0], 20 * hour).waiting, true);
    // Never free: he goes to bed as usual.
    const night = run([barman], time, 27 * hour);
    assert.deepEqual(texts(night).slice(1), [
      'Shift end · Barman finished work',
      'After work · Barman went to bed',
    ]);
    // Free again: he goes at the next try.
    residents.map = openTown;
    const later = run(waiting.people, 20 * hour, 21 * hour, undefined, waiting.lamp);
    assert.deepEqual(texts(later), ['After dark · Barman lit the lamp']);

    // Blocked at closing: he tries for an hour. Then the lamp burns until the next shift.
    residents.map = porchClosed;
    const closing = run([late.barman], 24 * hour, 26.5 * hour, undefined, late.lamp);
    assert.deepEqual(texts(closing), [
      'Shift end · Barman finished work',
      'Way blocked · Barman waiting',
      'After work · Barman went to bed',
    ]);
    assert.deepEqual(closing.lamp, late.lamp);
    assert(closing.events[2].time > 26 * hour);

    // Blocked on the way there. He waits where he is.
    const stopped = run([halfway.barman], minutes(18, 5), 19 * hour, undefined, halfway.lamp);
    assert.deepEqual(texts(stopped), ['Way blocked · Barman waiting']);
    assert(onPlan(stopped.people[0].position).z < 6.3);

    // The front door is no reason to be late.
    residents.map = blockedBy(wall(-5, 4, 5, 4, 0, 3));
    const morning = run([asleep], 30 * hour, minutes(38, 30));
    assert.equal(morning.people[0].activity, 'working');
    assert.equal(texts(morning).filter((text) => text.startsWith('Way blocked')).length, 1);
  } finally {
    residents.map = openTown;
  }
});

test('residents saved before the errands carry on', () => {
  const older = ({ barman }) => {
    const saved = { ...barman };
    for (const field of ['errand', 'doneAt', 'onShift']) delete saved[field];
    return [saved];
  };
  const evening = residents.load(older(worldAt(20 * hour)), 20 * hour);
  const { events } = run(evening, 20 * hour, 26 * hour, undefined, auto(true));
  assert.equal(events[0].text, 'Shift end · Barman finished work');
  assert.equal(events[1].text, 'Closing · Barman put out the lamp');
  // On the stairs.
  const time = minutes(25, 40);
  const walking = worldAt(time);
  assert.deepEqual(residents.load(older(walking), time), [walking.barman]);
});

test('the world keeps the lamp and one history in order', () => {
  const start = loadClock({ ...loadClock(false, residents), mode: 'auto' }, residents);
  const poses = [];
  const pose = (name, pose) => poses.push([name, pose]);
  const clock = advance(start, (5 * day) / 60, undefined, residents, pose);
  assert.equal(clock.time, 17 * hour + 5 * day);
  assert.equal(clock.history.length, historyLimit);
  const times = clock.history.map(({ time }) => time);
  assert.deepEqual(
    times,
    times.toSorted((a, b) => b - a),
  );
  const lamps = clock.history.filter(({ text }) => text.includes('lamp'));
  assert.equal(lamps.length, 8);
  assert.deepEqual([clock.on, clock.changedAt], [false, lamps[0].time]);
  assert(poses.every(([name]) => name === id));
  assert.deepEqual(loadClock(JSON.parse(JSON.stringify(clock)), residents), clock);
  for (const bad of [
    { history: [...clock.history, clock.history[0]] },
    { on: 'yes' },
    { changedAt: -1 },
  ])
    assert.throws(() => loadClock({ ...clock, ...bad }, residents), /Invalid lamp save/);
});

test('the owner switches at once and a stopped clock stops the barman', () => {
  let clock = loadClock(true, residents);
  const press = (command) => {
    assert(commands.includes(command));
    clock = advance(clock, 0, command, residents, () => {});
    return [clock.on, clock.history[0].text];
  };
  assert.deepEqual(press(false), [false, 'Owner · Manual · Lamp off']);
  assert.equal(clock.changedAt, clock.time);
  assert.deepEqual(press(true), [true, 'Owner · Manual · Lamp on']);
  press('pause');
  assert.deepEqual(press('auto'), [true, 'Owner · Automatic · Lamp on']);
  const { residents: still } = clock;
  clock = advance(clock, hour, undefined, residents, () => {});
  assert.equal(clock.residents, still);
  press('resume');
  clock = advance(clock, 0.5 * minute, undefined, residents, () => {});
  assert.deepEqual(
    [clock.on, clock.history[0].text],
    [false, 'Daylight · Barman put out the lamp'],
  );
});
