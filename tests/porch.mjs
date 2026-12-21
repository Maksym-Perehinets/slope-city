import assert from 'node:assert/strict';
import console from 'node:console';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { startWorld } from '../server/world.mjs';

const directory = mkdtempSync(join(tmpdir(), 'hollow-pine-'));
const id = 'pine-knot-porch-lamp';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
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

let world;
try {
  world = await startWorld(directory, 0);
  const owner = await open(world.owner);
  const observer = await open(world.observer);
  await check(owner, true);
  await check(observer, true);
  assert(await observer.locator('#porchSwitch').isHidden());
  const api = world.observer + 'api/lamps/' + id;
  const denied = await observer.request.put(api, { data: 'false' });
  assert.equal(denied.status(), 403);
  assert.deepEqual(await (await observer.request.get(api)).json(), { on: true, owner: false });

  const toggle = owner.locator('#porchSwitch');
  const obstacle = join(directory, id + '.json.tmp');
  mkdirSync(obstacle);
  await toggle.click();
  await owner.getByText(/Save failed/).waitFor();
  await check(owner, true);
  await check(observer, true);
  assert.equal((await (await observer.request.get(api)).json()).on, true);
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

  world = await startWorld(directory, 0);
  const reopened = await open(world.observer);
  await check(reopened, false);
  const editor = await open(world.owner);
  await editor.locator('#fsb').click();
  await editor.locator('#fst #porchSwitch').press('Enter');
  await check(reopened, true);
  await check(editor, true);
  assert.deepEqual(errors, []);
  console.log('Shared lamp, denial, failed save, moods, reload and restart passed');
} finally {
  await browser.close();
  await world?.close();
  rmSync(directory, { recursive: true, force: true });
}
