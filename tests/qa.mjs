import assert from 'node:assert/strict';
import { launchBrowser, readTown, serveTown } from './browser.mjs';
import { assertCurrent } from '../scripts/world-file.mjs';
import { loadTown, worldFile } from '../server/town.mjs';
import console from 'node:console';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';

const server = await serveTown([
  {
    name: 'observe-town',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'module', src: '/tests/placements.ts' },
          injectTo: 'head-prepend',
        },
      ];
    },
  },
]);
let browser;
const errors = [];
try {
  browser = await launchBrowser();
  const page = await browser.newPage();
  page.setDefaultTimeout(45000);
  const asset = 'pine-knot-woodpile.glb';
  let injected = false;
  let reported = false;
  page.on('pageerror', (error) => errors.push(error.stack));
  page.on('console', (msg) => {
    if (msg.text().startsWith('Overlap QA:')) console.log(msg.text());
    if (msg.type() !== 'error') return;
    if (injected && !reported && msg.text().includes(asset)) {
      reported = true;
      return;
    }
    errors.push(msg.text() + ' ' + msg.location().url);
  });
  page.on('requestfailed', (req) => errors.push(req.url() + ' ' + req.failure().errorText));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
  });
  async function checkTown() {
    await page.locator('#msg[hidden]').waitFor({ state: 'attached' });
    const issues = await page.evaluate(async () => (await import('/tests/placements.ts')).issues);
    assert.deepEqual(issues, []);
    const bridge = await page.evaluate(async () =>
      (await import('/tests/bridge.ts')).checkBridgeApproach(),
    );
    assert.deepEqual(bridge, []);
    await page.waitForFunction(async () => {
      const { view } = await import('/src/app/state.ts');
      return view.r.info.render.frame > 0 && !view.r.getContext().isContextLost();
    });
  }
  const calls = [];
  page.on('request', (req) => req.url().includes('/api/') && calls.push(req.url()));
  await page.goto(server.resolvedUrls.local[0]);
  await checkTown();
  const counts = await page.evaluate(async () => (await import('/tests/placements.ts')).siteCounts);
  console.log(JSON.stringify({ verifiedSites: counts }));
  const saved = await loadTown();
  assertCurrent(JSON.parse(readFileSync(worldFile, 'utf8')), await readTown(page));
  const spots = [];
  for (let x = -110; x <= 110; x += 1.3) for (let z = -110; z <= 110; z += 1.3) spots.push([x, z]);
  const heights = await page.evaluate(async (spots) => {
    const { town } = await import('/src/app/state.ts');
    return spots.map(([x, z]) => town.ctx.H(x, z));
  }, spots);
  spots.forEach(([x, z], i) =>
    assert(
      Math.abs(saved.land.H(x, z) - heights[i]) < 0.001,
      `Server ground at ${x}, ${z} is ${saved.land.H(x, z)}, the town has ${heights[i]}`,
    ),
  );
  console.log('Saved world data matches the town');
  // Vite also serves a JavaScript wrapper at the same path with ?import&url.
  const isModel = (url) => !url.search && url.pathname.endsWith('/' + asset);
  await page.route(
    isModel,
    (route) => {
      injected = true;
      return route.fulfill({ status: 200, body: 'invalid GLB' });
    },
    { times: 1 },
  );
  await page.reload();
  const retry = page.locator('#msg button');
  await retry.waitFor();
  assert(injected && reported, 'Expected one model load error');
  await Promise.all([page.waitForResponse('**/' + asset), retry.click()]);
  await checkTown();
  console.log('Reload, failed GLB and Retry passed');
  async function expectSnow(visible) {
    await page.waitForFunction(async (expected) => {
      const { town } = await import('/src/app/state.ts');
      const snow = town.scene.getObjectByName('Snowfall');
      return snow?.visible === expected && (!expected || snow.geometry.drawRange.count > 0);
    }, visible);
  }
  await expectSnow(false);
  await page.locator('#mood [data-v="b"]').click();
  await expectSnow(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectSnow(false);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expectSnow(true);
  await page.locator('#mood [data-v="a"]').click();
  await expectSnow(false);
  console.log('Snowfall mood and reduced motion passed');
  if (process.argv.includes('--screenshots')) {
    // The walk test changes the camera. Capture both views before it starts.
    const shots = mkdtempSync(join(tmpdir(), 'hollow-pine-qa-'));
    console.log('Visual review files in ' + shots);
    for (const mood of ['b', 'a']) {
      await page.locator('#mood [data-v="' + mood + '"]').click();
      await expectSnow(mood === 'b');
      await page.locator('#cv').screenshot({ path: join(shots, mood + '.png') });
    }
  }
  for (const mood of ['b', 'a']) {
    await page.locator('#mood [data-v="' + mood + '"]').click();
    const result = await page.evaluate(async () => {
      const { town } = await import('/src/app/state.ts');
      const { checkWalk } = await import('/tests/walk.ts');
      return { mood: town.mood, ...checkWalk() };
    });
    console.log(result);
    assert.equal(result.mood, mood);
    assert.deepEqual(result.issues, []);
  }
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 360, height: 800 });
  const box = (id) => page.locator(id).boundingBox();
  const canvas = await box('#cv');
  assert((await box('#cap')).y >= canvas.y + canvas.height, 'Caption covers mobile view');
  await page.locator('#walkb').click();
  const stop = await box('#walkx');
  assert(stop.y + stop.height <= (await box('#joy')).y, 'Stop overlaps joystick');
  await page.locator('#fsb').click();
  await page.locator('#stage.fs').waitFor();
  assert(await page.locator('#walkx').isHidden(), 'Duplicate fullscreen stop');
  const joy = await box('#joy');
  const x = joy.x + joy.width / 2;
  const y = joy.y + joy.height / 2;
  const touch = (type, touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
  const pushForward = async () => {
    await touch('touchStart', [{ x, y }]);
    await touch('touchMove', [{ x, y: y - 40 }]);
  };
  const forward = () => page.evaluate(async () => (await import('/src/app/walk.ts')).WK.joy.y);
  const knob = () => page.locator('#joy span').evaluate((el) => el.style.transform);
  for (const action of ['blur', 'stop']) {
    await pushForward();
    assert((await forward()) > 0, 'Fullscreen joystick did not move');
    assert(await knob());
    await page.keyboard.down('w');
    await page.locator('#cv').dispatchEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 99,
      clientX: 300,
      clientY: 400,
    });
    await page.evaluate(async (action) => {
      const { WK, walkStop } = await import('/src/app/walk.ts');
      if (!WK.keys.KeyW || WK.lookId !== 99) throw new Error('Walk inputs did not activate');
      WK.drag = true;
      if (action === 'blur') globalThis.dispatchEvent(new globalThis.Event('blur'));
      else walkStop();
    }, action);
    assert.equal(await forward(), 0, action + ' left the joystick active');
    assert.equal(await knob(), '');
    assert(
      await page.evaluate(async () => {
        const { WK } = await import('/src/app/walk.ts');
        return !WK.keys.KeyW && !WK.drag && WK.lookId === null;
      }),
      action + ' left keyboard, mouse or look input active',
    );
    await page.keyboard.up('w');
    if (action === 'blur')
      await page.evaluate(() => globalThis.dispatchEvent(new globalThis.Event('focus')));
    else await page.locator('#fsWalk').evaluate((button) => button.click());
    await touch('touchMove', [{ x, y: y - 20 }]);
    assert.equal(await forward(), 0, 'Old touch resumed after ' + action);
    await touch('touchEnd', []);
    await pushForward();
    assert((await forward()) > 0, 'Fresh touch failed after ' + action);
    await touch('touchEnd', []);
    assert.equal(await forward(), 0);
  }
  console.log('Mobile caption and fullscreen joystick passed');
  // Residents need the shared world. The plain town has none and never asks for them.
  assert.deepEqual(calls, []);
  assert(await page.locator('#resident').isHidden(), 'Resident line without a server');
  assert(
    await page.evaluate(async () => {
      const { town } = await import('/src/app/state.ts');
      return !town.scene.getObjectByName('pine-knot-barman');
    }),
    'Barman without a server',
  );
  assert.deepEqual(errors, []);
} finally {
  if (errors.length) console.error(errors);
  await Promise.all([browser?.close(), server.close()]);
}
