import assert from 'node:assert/strict';
import console from 'node:console';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { launchBrowser, waitUntil } from './browser.mjs';
import { startWorld } from '../server/world.mjs';

const directory = mkdtempSync(join(tmpdir(), 'hollow-pine-'));
const file = join(directory, 'pine-knot-porch-lamp.json');
const id = 'pine-knot-barman';
const hour = 3600000;
const errors = [];
let elapsed = 0;
let clock = 17 * hour;
let tick;
const start = () =>
  startWorld(directory, 0, {
    now: () => elapsed,
    schedule(callback) {
      tick = callback;
      return () => {};
    },
  });
/** Let the server run at normal speed until the town clock shows `hours`. */
function until(hours) {
  elapsed += (hours * hour - clock) / 60;
  clock = hours * hour;
  tick();
}

const browser = await launchBrowser();
async function open(url) {
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  await page.goto(url);
  await page.locator('#msg[hidden]').waitFor({ state: 'attached' });
  return page;
}
const status = (page, text) => page.locator('#residentState').filter({ hasText: text }).waitFor();
/** What a page draws: place, turn, visibility and how far the body leans back. */
const drawn = (page) =>
  page.evaluate(async (id) => {
    const { town } = await import('/src/app/state.ts');
    const barman = town.scene.getObjectByName(id);
    const { x, y, z } = barman.position;
    const turn = barman.rotation.y;
    const [body] = barman.children;
    const lean = body.rotation.x;
    return { x, y, z, turn, visible: barman.visible, lean, drop: body.position.y };
  }, id);
const near = (a, b, distance = 0.01) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < distance;
/** Wait until both pages have replayed the last steps, then compare them with the server. */
async function agree(pages, url) {
  const [barman] = (await (await globalThis.fetch(url + 'api/residents')).json()).residents;
  for (const page of pages)
    await waitUntil(
      page,
      async ([id, x, y, z]) => {
        const { town } = await import('/src/app/state.ts');
        const { position } = town.scene.getObjectByName(id);
        return Math.hypot(position.x - x, position.y - y, position.z - z) < 0.01;
      },
      [id, barman.x, barman.y, barman.z],
    );
  return barman;
}

let world;
try {
  // A save from before the barman existed.
  const old = { time: clock, mode: 'auto', paused: false, fast: false, history: [] };
  writeFileSync(file, JSON.stringify(old));
  world = await start();
  const api = world.observer + 'api/residents';
  const [one, two] = await Promise.all([open(world.observer), open(world.owner)]);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Behind the bar')));
  const work = await agree([one, two], world.observer);
  const first = await drawn(one);
  assert(first.visible && near(first, work) && first.lean === 0);
  assert(Math.abs(first.turn - work.heading) < 0.001);

  // Drawing him takes nothing from the seeded random numbers.
  assert(
    await one.evaluate(async () => {
      const { R, figure, grp, seed } = await import('/src/engine/index.ts');
      const { BARMAN } = await import('/src/app/live-residents.ts');
      const next = (draw) => {
        seed(5);
        draw();
        return R();
      };
      return next(() => {}) === next(() => figure(grp(null), 0, 0, 0, 0, BARMAN));
    }),
  );

  // Nobody can move him from outside.
  for (const method of ['put', 'post', 'delete'])
    assert.equal((await two.request[method](api, { data: '{}' })).status(), 405);

  // Dusk. The lamp must not change before both pages show him under it.
  const lamps = () =>
    Promise.all(
      [one, two].map((page) =>
        page.evaluate(async () => {
          const { town } = await import('/src/app/state.ts');
          return town.ctx.lamps.find(({ l }) => l.name === 'pine-knot-porch-lamp').b > 0;
        }),
      ),
    );
  until(18);
  until(18 + 19 / 60);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Walking to the porch lamp')));
  await agree([one, two], world.observer);
  assert.deepEqual(await lamps(), [false, false]);
  const seen = [one, two].map((page) =>
    page.evaluate(async (id) => {
      const { town } = await import('/src/app/state.ts');
      const lamp = town.ctx.lamps.find(({ l }) => l.name === 'pine-knot-porch-lamp');
      const { position } = town.scene.getObjectByName(id);
      return new Promise((resolve) => {
        town.ctx.anim.push(() => {
          if (lamp.b)
            resolve(Math.hypot(position.x - lamp.l.position.x, position.z - lamp.l.position.z));
        });
      });
    }, id),
  );
  // On a slow connection the lamp's news comes before his.
  for (const page of [one, two])
    await page.route('**/api/residents', async (route) => {
      await setTimeout(1200);
      await route.continue();
    });
  await setTimeout(3000);
  until(18 + 21.5 / 60);
  for (const distance of await Promise.all(seen)) assert(distance < 0.6, `lit from ${distance} m`);
  await Promise.all([one, two].map((page) => page.unrouteAll({ behavior: 'wait' })));
  await Promise.all([one, two].map((page) => status(page, 'Barman · At the porch lamp')));
  // From inside, the front wall would hide him.
  await one.getByRole('button', { name: 'Show' }).click();
  assert.equal(await one.locator('#cap').innerText(), 'Barman\nAt the porch lamp.');
  assert.equal(
    await one.evaluate(async () => (await import('/src/app/state.ts')).town.ins ?? null),
    null,
  );

  // A meal on the chair. Both pages see how he feels.
  until(18 + 37 / 60);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Cooking')));
  const needs = (page) =>
    page.getByRole('meter').evaluateAll((all) => all.map((meter) => meter.innerText.trim()));
  assert.deepEqual(await needs(one), ['Hungry', 'A bit tired']);
  until(18 + 50 / 60);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Eating in the kitchen')));
  await agree([one, two], world.observer);
  for (const page of [one, two]) {
    const { visible, drop } = await drawn(page);
    assert(visible && drop < -0.2, `not seated: ${drop}`);
    assert.deepEqual(await needs(page), ['A bit hungry', 'A bit tired']);
  }
  until(19 + 10 / 60);
  await status(one, 'Barman · Behind the bar');
  await agree([one, two], world.observer);
  // His legs come to rest just after the last step.
  await waitUntil(
    one,
    async (id) => {
      const { town } = await import('/src/app/state.ts');
      return Math.abs(town.scene.getObjectByName(id).children[0].position.y) < 0.01;
    },
    id,
  );
  assert.deepEqual(await needs(one), ['Full', 'A bit tired']);

  // Closing and the way to bed, on both pages. The upper floor hides him until he is there.
  until(25);
  until(25 + 4 / 60);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Walking to the porch lamp')));
  until(26 + 5 / 60);
  await Promise.all([one, two].map((page) => status(page, 'Barman · Walking to bed')));
  const inside = await agree([one, two], world.observer);
  assert(!near(inside, work, 1));
  assert.deepEqual(await lamps(), [false, false]);
  await one.getByRole('button', { name: 'Show' }).click();
  assert.equal(await one.locator('[data-fl="0"]').getAttribute('aria-pressed'), 'true');
  assert.equal((await drawn(one)).visible, true);
  until(26 + 14.5 / 60);
  const upstairs = await agree([one, two], world.observer);
  assert(upstairs.y - work.y > 3);
  assert.equal((await drawn(one)).visible, false);
  assert.equal((await drawn(two)).visible, true);
  await one.getByRole('button', { name: 'Show' }).click();
  await waitUntil(
    one,
    async (id) => {
      const { town } = await import('/src/app/state.ts');
      return town.ins.fl === 1 && town.scene.getObjectByName(id).visible;
    },
    id,
  );

  // He walks on with every page closed, and a restart keeps his place.
  await Promise.all([one.close(), two.close()]);
  until(26 + 17.5 / 60);
  const alone = (await (await globalThis.fetch(api)).json()).residents[0];
  assert(!near(alone, upstairs, 1));
  assert.equal(alone.activity, 'toBed');
  await world.close();
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).residents[0].id, id);
  elapsed += 24 * hour;
  world = await start();
  const again = await open(world.observer);
  assert(near(await agree([again], world.observer), alone));
  until(27);
  await status(again, 'Barman · Asleep in bed');
  await waitUntil(
    again,
    async (id) => {
      const { town } = await import('/src/app/state.ts');
      return town.scene.getObjectByName(id).children[0].rotation.x < -1.5;
    },
    id,
  );
  assert.deepEqual((await again.locator('#porchHistory').textContent()).split('\n'), [
    'Day 2 · 02:19 · Tired · Barman went to bed',
    'Day 2 · 01:42 · Hungry · Barman sat down to eat',
    'Day 2 · 01:20 · Closing · Barman put out the lamp',
    'Day 2 · 01:00 · Shift end · Barman finished work',
    'Day 1 · 18:42 · Hungry · Barman sat down to eat',
    'Day 1 · 18:20 · Dusk · Barman lit the lamp',
  ]);

  // The next morning.
  until(34 + 28 / 60);
  await status(again, 'Barman · Washing');
  assert.deepEqual(await needs(again), ['Very hungry', 'Rested']);
  until(35 + 50 / 60);
  await status(again, 'Barman · Getting some air on the porch');
  until(36 + 40 / 60);
  await status(again, 'Barman · Warming up at the stove');
  until(37 + 18 / 60);
  await status(again, 'Barman · Walking to the front door');
  until(37 + 22 / 60);
  await status(again, 'Barman · Checking the front door');
  await again.close();
  await world.close();
  world = undefined;

  assert.deepEqual(errors, []);
  console.log(
    'Barman, his needs and his errands on two pages, floors, no viewers and restart passed',
  );
} finally {
  await browser.close();
  await world?.close();
  rmSync(directory, { recursive: true, force: true });
}
