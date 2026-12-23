import assert from 'node:assert/strict';
import console from 'node:console';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launchBrowser } from './browser.mjs';
import { startWorld } from '../server/world.mjs';

const directory = mkdtempSync(join(tmpdir(), 'hollow-pine-'));
const id = 'pine-knot-porch-lamp';
const browser = await launchBrowser();
const errors = [];
async function open(url) {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', (error) => errors.push(error));
  await page.goto(url);
  await page
    .locator('#porchState')
    .filter({ hasText: /On|Off/ })
    .waitFor();
  return page;
}

async function check(page, on) {
  await page
    .locator('#porchState')
    .filter({ hasText: on ? 'On' : 'Off' })
    .waitFor();
  const actual = await page.evaluate(async (id) => {
    const { town } = await import('/src/app/state.ts');
    const { tick } = await import('/src/app/scene.ts');
    const lamp = town.ctx.lamps.find((entry) => entry.l.name === id);
    tick(town, 2);
    return [lamp.l.intensity > 0, lamp.glass.color.getHex() === 0xffa040];
  }, id);
  assert.deepEqual(actual, [on, on]);
}

const file = join(directory, id + '.json');
const saved = () => JSON.parse(readFileSync(file, 'utf8'));
// The barman writes to the same history. See barman.mjs and residents.mjs.
const lampEvents = ({ history }) => history.filter(({ text }) => !text.includes('Barman'));
const hour = 3600000;
let elapsed = 0;
let tick;
const start = () =>
  startWorld(directory, 0, {
    now: () => elapsed,
    schedule(callback) {
      assert.equal(tick, undefined);
      tick = callback;
      return () => {
        tick = undefined;
      };
    },
  });
function pass(seconds) {
  elapsed += seconds * 1000;
  tick();
}
async function press(page, name) {
  const button = page.locator('#porch').getByRole('button', { name, exact: true });
  const result = page.waitForResponse((response) => response.request().method() === 'PUT');
  await button.click();
  const response = await result;
  assert.equal(response.status(), 200);
  return response.json();
}

let world;
try {
  world = await start();
  const owner = await open(world.owner);
  const observer = await open(world.observer);
  await check(owner, true);
  await check(observer, true);
  assert.equal(await observer.locator('#porch .seg .seg button:visible').count(), 0);
  const api = world.observer + 'api/lamps/' + id;
  const read = async () => (await globalThis.fetch(world.observer + 'api/lamps/' + id)).json();
  const initial = await read();
  assert.equal(initial.owner, false);
  assert.equal(initial.time, 17 * hour);
  for (const command of [false, 'auto', 'pause', 'fast']) {
    const denied = await observer.request.put(api, { data: JSON.stringify(command) });
    assert.equal(denied.status(), 403);
  }
  assert.deepEqual(await read(), initial);

  const toggle = owner.locator('#porchMode [data-v="false"]');
  const obstacle = join(directory, id + '.json.tmp');
  mkdirSync(obstacle);
  await toggle.click();
  await owner.getByText(/Save failed/).waitFor();
  await check(owner, true);
  await check(observer, true);
  assert.deepEqual(await read(), initial);
  rmSync(obstacle, { recursive: true });

  await toggle.click();
  await owner.getByText(/Saved\./).waitFor();
  await check(observer, false);
  await observer.locator('#shots button').filter({ hasText: 'Pine Knot porch lamp' }).click();
  assert.equal(await observer.locator('#mood [data-v="b"]').getAttribute('aria-pressed'), 'true');
  await check(observer, false);
  await check(owner, false);
  assert.equal(await owner.locator('#mood [data-v="a"]').getAttribute('aria-pressed'), 'true');
  await observer.reload();
  await check(observer, false);
  await owner.close();
  await observer.close();
  await world.close();

  world = await start();
  const reopened = await open(world.observer);
  await check(reopened, false);
  const editor = await open(world.owner);
  await editor.locator('#fsb').click();
  await editor.locator('#fst #porchMode [data-v="true"]').press('Enter');
  await check(reopened, true);
  await check(editor, true);

  const automatic = await press(editor, 'Automatic');
  assert.equal(automatic.on, false);
  assert.deepEqual(await press(editor, 'Automatic'), automatic);
  const paused = await press(editor, 'Pause');
  pass(3600);
  assert.deepEqual(await press(editor, 'Automatic'), paused);
  await press(editor, 'Fast');
  const evening = await press(editor, 'Resume');
  await check(reopened, false);
  await editor.close();
  await reopened.close();

  // No requests or open pages. Inspect disk before reconnecting.
  pass(6);
  const dusk = { time: 18 * hour, text: 'Dusk · Lamp on' };
  const dawn = { time: 30 * hour, text: 'Dawn · Lamp off' };
  assert.deepEqual(saved().history[0], dusk);
  pass(72);
  const morning = saved();
  assert.equal(morning.time - evening.time, 13 * hour);
  assert.deepEqual(lampEvents(morning), [dawn, dusk, ...evening.history]);
  await world.close();
  elapsed += 24 * hour;
  world = await start();
  const viewer = await open(world.observer);
  const host = await open(world.owner);
  await check(viewer, false);
  await check(host, false);
  await viewer.locator('#porch summary').click();
  assert.match(
    await viewer.locator('#porchHistory').innerText(),
    /06:00 · Dawn · Lamp off\n[^]*18:00 · Dusk · Lamp on/,
  );
  const town = { ...morning };
  delete town.residents;
  assert.deepEqual(await read(), { ...town, on: false, owner: false });

  // Two actual viewers, the same 78 seconds, and a delayed tick across two boundaries.
  pass(78);
  await check(viewer, true);
  await check(host, true);
  assert.equal((await read()).time - morning.time, 13 * hour);
  mkdirSync(obstacle);
  pass(144);
  rmSync(obstacle, { recursive: true });
  assert.equal(saved().time, morning.time + 13 * hour);
  pass(0); // Retry both transitions after a failed automatic save.
  assert.deepEqual(lampEvents(await read()).slice(0, 3), [
    { ...dusk, time: 66 * hour },
    { ...dawn, time: 54 * hour },
    { ...dusk, time: 42 * hour },
  ]);
  const manual = await press(host, 'On');
  pass(72);
  assert.equal((await read()).on, true);
  assert.deepEqual(lampEvents(await read()), lampEvents(manual));
  assert.equal((await press(host, 'Automatic')).on, false);
  await press(host, 'Off');
  pass(72);
  assert.equal((await read()).on, false);
  assert.equal((await press(host, 'Automatic')).on, true);
  const normal = await press(host, 'Fast');
  pass(60);
  assert.equal((await read()).time - normal.time, hour);
  const stopped = await press(host, 'Pause');
  await host.close();
  await viewer.close();
  await world.close();
  world = await start();
  pass(120);
  assert.deepEqual(await read(), { ...stopped, owner: false });
  await world.close();
  world = undefined;

  for (const value of [true, false]) {
    writeFileSync(file, JSON.stringify(value));
    world = await start();
    pass(780);
    await world.close();
    world = undefined;
    assert.equal(saved().mode, value);
    assert.deepEqual(lampEvents(saved()), []);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Shared lamp, failed save, denial, moods, no viewers, two viewers, overrides and restart passed',
  );
} finally {
  await browser.close();
  await world?.close();
  rmSync(directory, { recursive: true, force: true });
}
