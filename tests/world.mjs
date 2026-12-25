import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runnerImport } from 'vite';
import { assertCurrent, compareWorlds, formatWorld } from '../scripts/world-file.mjs';
import { loadTown, worldFile } from '../server/town.mjs';

const saved = () => JSON.parse(readFileSync(worldFile, 'utf8'));
const find = (world, id) => world.buildings.find((building) => building.id === id);
const sum = (items, value) => items.reduce((total, item) => total + value(item), 0);

test('Node loads every building, room and sleeping place', async () => {
  const { buildings, land } = await loadTown();
  const rooms = buildings.flatMap((building) => building.data.rooms);
  const cells = rooms.filter((room) => room.n.startsWith('Cell '));
  assert.equal(buildings.length, 15);
  // The walk test counts the same 55 open rooms and two locked cells.
  assert.deepEqual([rooms.length - cells.length, cells.length], [55, 2]);
  const sleeps = (building) => sum(building.data.fixtures, (fixture) => fixture.sleeps);
  assert.equal(sum(buildings, sleeps), 37);
  assert.deepEqual([land.wsurf.length, land.wcol.length, land.obst.length], [1, 442, 4]);
  assert(land.trees.length > 300);
});

test('the Pine Knot has its bar, beds and stairs', async () => {
  const { o, data } = find(await loadTown(), 'pine-knot-saloon');
  const room = (fixture) =>
    data.rooms.find(({ fi, ri, ci }) => [fi, ri, ci].join('-') === fixture.room).n;
  const fixture = (name) => data.fixtures.find(({ id }) => id === 'pine-knot-saloon-' + name);
  assert.equal(room(fixture('counter-01')), 'Bar room');
  assert.deepEqual(
    ['bed-01', 'bed-02', 'bed-03'].map((id) => room(fixture(id))),
    ['Owner’s room', 'Barman’s room', 'Cook’s room'],
  );
  assert.equal(o.fl, 2);
  assert.equal(data.stair.h, o.h);
});

test('the ground meets every foundation and the river', async () => {
  const { buildings, land } = await loadTown();
  for (const { id, x, y, z } of buildings) {
    const step = y - land.H(x, z);
    assert(step > 0.4 && step < 0.7, `${id} floor is ${step} m above the ground`);
  }
  const river = 8;
  assert(land.H(river, 0) < land.W(river, 0));
});

test('a bad file fails with the field and the command', async () => {
  const { module } = await runnerImport('./src/world/load.ts');
  const bed = (world) => find(world, 'pine-knot-saloon').data.fixtures.find((f) => f.sleeps);
  const cases = [
    [(world) => (world.version = 2), /version is 2, expected 1/],
    [(world) => (find(world, 'chapel').y = null), /buildings\.chapel\.y must be a number/],
    [(world) => delete bed(world).x0, /pine-knot-saloon-bed-01\.x0 must be a number/],
    [(world) => (bed(world).room = '9-9-9'), /bed-01\.room is 9-9-9, which does not exist/],
    [(world) => (bed(world).sleeps = 0), /pine-knot-saloon\.beds is 3, but the fixtures sleep 2/],
    [(world) => (bed(world).id = 'pine-knot-saloon-bed-02'), /bed-02 appears twice/],
    [(world) => world.land.wcol[0].pop(), /land\.wcol\.0 must have 6 numbers/],
    [(world) => delete world.land.spawn, /land\.spawn must be an object/],
  ];
  for (const [damage, message] of cases) {
    const world = saved();
    damage(world);
    assert.throws(() => module.loadWorld(world), message);
    assert.throws(() => module.loadWorld(world), /Run npm run world:export/);
  }
  await assert.rejects(loadTown('missing.json'), /Cannot read missing\.json\. Run npm run world/);
});

test('the freshness check ignores float noise and names real changes', () => {
  const fresh = saved();
  const pineKnot = find(fresh, 'pine-knot-saloon');
  pineKnot.x += 0.00002;
  assertCurrent(saved(), fresh);
  pineKnot.data.fixtures[0].x0 += 0.01;
  const removed = find(fresh, 'chapel').data.fixtures.pop();
  fresh.land.trees.pop();
  const issues = compareWorlds(saved(), fresh);
  assert.equal(issues.length, 3);
  assert(
    issues[0].startsWith(
      `buildings.pine-knot-saloon.data.fixtures.${pineKnot.data.fixtures[0].id}.x0 is `,
    ),
  );
  assert.match(
    issues[1],
    new RegExp(`chapel.data.fixtures.${removed.id} is no longer in the town`),
  );
  assert.match(issues[2], /land\.trees has 380 items, the town has 379/);
  assert.throws(() => assertCurrent(saved(), fresh), /out of date[^]*npm run world:export/);
});

test('the file is stored exactly as the exporter writes it', () => {
  assert.equal(formatWorld(saved()) + '\n', readFileSync(worldFile, 'utf8'));
});
