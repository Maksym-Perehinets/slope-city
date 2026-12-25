import assert from 'node:assert/strict';
import test from 'node:test';
import {
  minute,
  hour,
  day,
  building,
  residents,
  openTown,
  onPlan,
  wall,
  blockedBy,
  kitchenClosed,
  porchClosed,
  auto,
  run,
  texts,
  lampTexts,
  worldAt,
  barmanAt,
  minutes,
} from './people.mjs';

const manual = (on) => ({ ...auto(on), auto: false });
const meals = ({ events }) => events.filter(({ text }) => text.startsWith('Hungry'));
const isOnShift = ({ time }) => (time - 14 * hour) % day < 11 * hour;
/** The barman with other needs, in hours since the last meal and the last rest. */
const hungry = (person, time, ate, rested = 6) => ({
  ...person,
  ateAt: time - ate * hour,
  restedAt: person.activity === 'asleep' ? time + rested * hour : time - rested * hour,
});
/** Everything that decides what he does next, with times from now. */
const shape = ({ ateAt, restedAt, blocked, ...rest }, time) => ({
  ...rest,
  ateAt: Math.max(ateAt - time, -day),
  restedAt: Math.max(restedAt - time, -day),
  blocked: Object.entries(blocked).map(([goal, at]) => [goal, Math.max(at - time, -day)]),
});
/** What he set out for, one after another. */
const plans = ({ poses }) =>
  poses
    .map(({ activity, errand }) => errand ?? { toWork: 'work', toBed: 'bed' }[activity])
    .filter((goal, i, all) => goal && goal !== all[i - 1]);

function withMap(map, check) {
  residents.map = map;
  try {
    return check();
  } finally {
    residents.map = openTown;
  }
}

test('after three days every day is the same, whatever the start, the lamp or a blocked way', () => {
  const starts = [17, 27, 38].flatMap((at) =>
    [
      [0, 0],
      [5, 2],
      [30, 8],
    ].map(([ate, rested]) => [at * hour, hungry(barmanAt(at * hour), at * hour, ate, rested)]),
  );
  // The stairs close while he is downstairs.
  const cases = [
    [openTown, starts],
    [porchClosed, starts.slice(1, 4)],
    [kitchenClosed, starts.slice(1, 4)],
    [blockedBy(wall(4, -3, 5.4, -3, 0, 6)), starts.slice(7)],
  ];
  for (const [map, people] of cases)
    withMap(map, () => {
      for (const lamp of [auto(false), auto(true), manual(false)])
        for (const [from, person] of people) {
          const settled = 38 * hour + 3 * day;
          const before = run([person], from, settled, undefined, lamp);
          const next = run(before.people, settled, settled + day, undefined, before.lamp);
          assert.deepEqual(
            shape(next.people[0], settled + day),
            shape(before.people[0], settled),
            JSON.stringify([map === openTown, lamp, from / hour]),
          );
          const eaten = meals(next);
          assert.equal(eaten.length, 3, texts(next).join());
          assert.equal(eaten.filter(isOnShift).length, 1);
          // One plan after the other, without going back and forth.
          assert(plans(next).length <= 14, plans(next).join());
        }
    });
});

test('hunger and tiredness rise with the clock and fall with food and sleep', () => {
  const view = (hours, value = 0) => {
    const time = minutes(hours, value);
    const { hunger, tiredness } = residents.view(barmanAt(time), time);
    return [hunger, tiredness];
  };
  // Awake since 10:00, last meal at 11:30.
  assert.deepEqual(view(17), [69, 44]);
  assert.deepEqual(view(18), [81, 50]);
  // Halfway through the meal, right after it and at the end of the shift.
  const [half] = view(18, 52);
  assert(half > 40 && half < 50, String(half));
  assert(view(19, 5)[0] <= 1);
  assert.deepEqual(view(25), [74, 94]);
  // Asleep from 02:19 to 10:19.
  assert.deepEqual(view(26, 20)[1], 100);
  assert.deepEqual(view(30, 19)[1], 50);
  assert.deepEqual(view(34, 20), [100, 0]);
});

test('he sits on the chair and faces the table', () => {
  const { position, heading } = barmanAt(minutes(18, 50));
  const chair = building.data.fixtures.find(({ id }) => id.endsWith('chair-17'));
  const seat = onPlan(position);
  assert(Math.abs(seat.x - (chair.x0 + chair.x1) / 2) < 0.001);
  assert(Math.abs(seat.z - (chair.z0 + chair.z1) / 2) < 0.001);
  assert(Math.abs(seat.y - 0.04) < 0.001);
  assert.equal(heading, building.ry);
});

test('he sleeps about eight hours after a late night and gets up for the shift', () => {
  const asleep = barmanAt(27 * hour);
  // Eight hours from 04:00. Six from 07:30 are not enough, but the shift comes first.
  const late = run([{ ...asleep, restedAt: 36 * hour }], 28 * hour, 38 * hour);
  assert.deepEqual(texts(late).slice(0, 1), ['Rested · Barman got up']);
  assert.equal(late.events[0].time, 36 * hour);
  const later = run([{ ...asleep, restedAt: 39.5 * hour }], 31.5 * hour, 38 * hour);
  assert.deepEqual(texts(later), [
    'Shift at 14:00 · Barman got up',
    'Shift start · Barman started work',
  ]);
  assert.equal(residents.view(later.people[0], 38 * hour).tiredness, 33);
});

test('the lamp comes before a meal, and a meal is never broken off', () => {
  // Hungry shortly before dusk.
  const time = minutes(17, 5);
  const before = hungry(barmanAt(time), time, 5.5);
  const dusk = run([before], time, 20 * hour);
  assert.deepEqual(texts(dusk), ['Dusk · Barman lit the lamp', 'Hungry · Barman sat down to eat']);
  // Hungry shortly before closing, after a break and without one.
  for (const ate of [5.6, 12]) {
    const late = minutes(24, 10);
    const { barman, lamp } = worldAt(late);
    const closing = run([hungry(barman, late, ate, 14)], late, 28 * hour, undefined, lamp);
    assert.deepEqual(texts(closing), [
      'Shift end · Barman finished work',
      'Closing · Barman put out the lamp',
      'Hungry · Barman sat down to eat',
      'Tired · Barman went to bed',
    ]);
  }
  // The owner wants the lamp lit in the middle of the meal.
  const meal = minutes(18, 50);
  const { barman } = worldAt(meal, manual(false));
  const eating = hungry({ ...worldAt(meal).barman }, meal, 7);
  assert.equal(barman.activity, 'working');
  const result = run([eating], meal, 20 * hour, undefined, auto(false));
  assert.deepEqual(plans(result), ['porch-lamp', 'work']);
  assert.deepEqual(lampTexts(result), ['After dark · Barman lit the lamp']);
  assert.equal(result.people[0].ateAt, eating.doneAt);
});

test('without a way to the kitchen he eats at the bar', () => {
  const time = 17.5 * hour;
  const before = barmanAt(time);
  const closed = withMap(kitchenClosed, () => {
    const whole = run([before], time, 4 * day);
    for (const tick of [7777, 10 * minute])
      assert.deepEqual(run([before], time, 4 * day, tick), whole);
    return whole;
  });
  const told = texts(closed);
  assert.equal(told.filter((text) => text.startsWith('Way blocked')).length, 1);
  assert(told.includes('Way blocked · Barman could not get to a meal'));
  assert.equal(meals(closed).length, 10);
  assert(meals(closed).every(({ text }) => text === 'Hungry · Barman ate at work'));
  // Back to the table when it is free.
  const open = run(closed.people, 4 * day, 5 * day, undefined, closed.lamp);
  assert(meals(open).every(({ text }) => text === 'Hungry · Barman sat down to eat'));

  // Closed while he is cooking.
  const cooking = worldAt(minutes(18, 38));
  withMap(kitchenClosed, () => {
    const { people, events } = run(
      [cooking.barman],
      minutes(18, 38),
      19.5 * hour,
      undefined,
      cooking.lamp,
    );
    // The wall stands right on him, so there is no way out either.
    assert.equal(people[0].activity, 'idle');
    assert.equal(events.length, 2);
  });
});

test('blocked quiet places cost him nothing', () => {
  const night = 30 * hour;
  const asleep = barmanAt(night);
  const washstand = blockedBy(wall(3.4, 4, 3.4, 5.9, 3.4, 6.8), wall(3.4, 4, 5.4, 4, 3.4, 6.8));
  withMap(washstand, () => {
    const result = run([asleep], night, 39 * hour);
    assert.deepEqual(plans(result), ['kitchen-meal', 'porch', 'stove', 'front-door', 'work']);
    assert(!texts(result).some((text) => text.startsWith('Way blocked')));
  });
});
