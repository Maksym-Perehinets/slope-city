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
  lampTexts,
  worldAt,
  barmanAt,
  minutes,
} from './people.mjs';

test('a new lamp setting acts at the same moment with every tick', () => {
  const start = 17 * hour + 1234;
  const before = worldAt(start, { ...auto(true), auto: false });
  const whole = run([before.barman], start, 20 * hour, undefined, auto(true));
  assert.deepEqual(lampTexts(whole), [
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
    [18, 38],
    [18, 42],
    [18, 50],
    [19, 4],
    [25, 5],
    [25, 21],
    [25, 50],
    [26, 11],
    [30, 0],
    [34, 21],
    [34, 28],
    [34, 40],
    [35, 30],
    [35, 50],
    [36, 15],
    [36, 40],
    [37, 18],
    [37, 22],
    [37, 30],
    [37, 45],
  ]) {
    const time = minutes(hours, value);
    const { barman, lamp } = worldAt(time);
    activities.add(barman.activity + barman.errand + barman.stop);
    const loaded = residents.load(JSON.parse(JSON.stringify([barman])), time);
    assert.deepEqual(loaded, [barman]);
    const end = 40 * hour;
    assert.deepEqual(
      run(loaded, time, end, undefined, lamp),
      run([barman], time, end, undefined, lamp),
    );
  }
  assert.equal(activities.size, 18);
  const { y } = onPlan(barmanAt(minutes(26, 11)).position);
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
  // During the shift, by day and after dark.
  assert.deepEqual(lampTexts(from(15 * hour + 2 * day, true, 16 * hour + 2 * day)), [
    'Daylight · Barman put out the lamp',
  ]);
  assert.deepEqual(lampTexts(from(21 * hour, false, 22 * hour)), [
    'After dark · Barman lit the lamp',
  ]);
  assert.deepEqual(lampTexts(from(21 * hour, true, 22 * hour)), []);
  // Still up after closing he goes back out. On the way to bed and asleep he leaves it.
  assert.deepEqual(lampTexts(from(minutes(25, 10), true, 27 * hour)), [
    'Closing · Barman put out the lamp',
  ]);
  for (const time of [minutes(25, 45), 27 * hour]) {
    assert.deepEqual(from(time, true, 38 * hour).lamp, auto(true));
    assert.deepEqual(lampTexts(from(time, true, 39 * hour)), [
      'Daylight · Barman put out the lamp',
    ]);
  }
});

test('he turns back when the owner takes over', () => {
  for (const [time, end, activity] of [
    [minutes(18, 10), minutes(19, 0), 'working'],
    [minutes(25, 10), minutes(26, 10), 'asleep'],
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
  const unlit = 'Way blocked · Barman could not reach the lamp';
  const meal = 'Hungry · Barman sat down to eat';
  residents.map = porchClosed;
  try {
    // He goes on with his evening and tells it once.
    const evening = run([barman], time, 20 * hour);
    assert.deepEqual(texts(evening), [unlit, meal]);
    assert.equal(evening.lamp.on, false);
    assert.equal(evening.people[0].activity, 'working');
    const night = run([barman], time, 27 * hour);
    assert.deepEqual(texts(night).slice(2), [
      'Shift end · Barman finished work',
      meal,
      'Tired · Barman went to bed',
    ]);
    // Free again: he goes at the next try.
    residents.map = openTown;
    const later = run(evening.people, 20 * hour, 21 * hour, undefined, evening.lamp);
    assert.deepEqual(texts(later), ['After dark · Barman lit the lamp']);
    assert(later.lamp.changedAt < 20.5 * hour);

    // Blocked at closing: he eats and tries for an hour. Then the lamp burns until the next shift.
    residents.map = porchClosed;
    const closing = run([late.barman], 24 * hour, 26.5 * hour, undefined, late.lamp);
    assert.deepEqual(texts(closing), [
      'Shift end · Barman finished work',
      unlit,
      meal,
      'Tired · Barman went to bed',
    ]);
    assert.deepEqual(closing.lamp, late.lamp);
    assert(closing.events[3].time > 26 * hour);

    // Blocked on the way there. He turns around.
    const stopped = run([halfway.barman], minutes(18, 5), 20 * hour, undefined, halfway.lamp);
    assert.deepEqual(texts(stopped), [unlit, meal]);
    assert.equal(stopped.people[0].activity, 'working');

    // The front door is no reason to be late.
    residents.map = blockedBy(wall(-5, 4, 5, 4, 0, 3));
    const morning = run([asleep], 30 * hour, minutes(38, 30));
    assert.equal(morning.people[0].activity, 'working');
    assert.deepEqual(
      texts(morning).filter((text) => text.startsWith('Way blocked')),
      ['Way blocked · Barman could not reach the front door'],
    );
  } finally {
    residents.map = openTown;
  }
});

test('residents saved before the errands or the needs carry on', () => {
  const needs = ['stop', 'ateAt', 'restedAt', 'done', 'blocked'];
  const older = ({ barman }, fields) => {
    const saved = { ...barman, retryAt: null };
    for (const field of fields) delete saved[field];
    return [saved];
  };
  const errands = [...needs, 'errand', 'doneAt', 'onShift'];
  for (const fields of [needs, errands]) {
    const evening = residents.load(older(worldAt(20 * hour), fields), 20 * hour);
    const { events } = run(evening, 20 * hour, 26 * hour, undefined, auto(true));
    assert.equal(events.at(-3).text, 'Shift end · Barman finished work');
    assert.equal(events.at(-2).text, 'Closing · Barman put out the lamp');
  }
  // On the stairs, asleep, and waiting for a free way.
  const time = minutes(26, 13);
  const walking = worldAt(time);
  const [loaded] = residents.load(older(walking, errands), time);
  assert.deepEqual(
    [loaded.position, loaded.route],
    [walking.barman.position, walking.barman.route],
  );
  assert.equal(run([loaded], time, 27 * hour).people[0].activity, 'asleep');
  const [night] = residents.load(older(worldAt(30 * hour), needs), 30 * hour);
  assert.deepEqual([night.activity, night.restedAt], ['asleep', 34 * hour]);
  const [stuck] = older(walking, needs);
  const [waiting] = residents.load([{ ...stuck, route: [], retryAt: time + 1000 }], time);
  assert.equal(run([waiting], time, 28 * hour).people[0].activity, 'asleep');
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
  assert(lamps.length >= 8);
  // At least four days.
  assert(times[0] - times.at(-1) > 4 * day);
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
