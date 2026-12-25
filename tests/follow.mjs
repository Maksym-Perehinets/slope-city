import assert from 'node:assert/strict';
import console from 'node:console';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { launchBrowser, waitUntil } from './browser.mjs';
import { startWorld } from '../server/world.mjs';

const directory = mkdtempSync(join(tmpdir(), 'hollow-pine-'));
const id = 'pine-knot-barman';
const hour = 3600000;
const errors = [];
const sent = [];
let elapsed = 0;
let clock = 17 * hour;
let tick;
/** Let the server run at normal speed until the town clock shows `hours`. */
function until(hours) {
  elapsed += (hours * hour - clock) / 60;
  clock = hours * hour;
  tick();
}

// Only one page draws, so the test steps need little room between frames.
const browser = await launchBrowser(20);
async function open(url, pixels, options) {
  const context = await browser.newContext(options);
  // Software graphics needs seconds to start drawing. Only `visible` looks at pixels.
  if (!pixels)
    await context.addInitScript(() => {
      const { prototype } = globalThis.WebGL2RenderingContext;
      for (const name of ['drawArrays', 'drawElements'])
        prototype[name] = prototype[name + 'Instanced'] = () => {};
    });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror', (error) => errors.push(error));
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()));
  await page.goto(url);
  await page.locator('#msg[hidden]').waitFor({ state: 'attached' });
  await page.locator('#residentFollow').waitFor();
  return page;
}
const button = (page) => page.locator('#residentFollow');
const pressed = (page) => button(page).getAttribute('aria-pressed');

/** Camera, cutaway and limits of a page. `gap` is the distance from the view centre to his middle. */
const look = (page) =>
  page.evaluate(async (id) => {
    const { town, cam, oc, state } = await import('/src/app/state.ts');
    const { sinking } = await import('/src/app/see-through.ts');
    const body = town.scene.getObjectByName(id).children[0];
    const middle = body.localToWorld(oc.target.clone().set(0, 1, 0));
    const { roof, up } = town.list.find((p) => p.n === 'Pine Knot saloon').model;
    const shown = (layer) => layer.userData.baked.every((mesh) => mesh.visible);
    return {
      gap: oc.target.distanceTo(middle),
      camera: cam.position.toArray(),
      distance: cam.position.distanceTo(oc.target),
      angle: oc.getAzimuthalAngle(),
      floor: town.ins?.fl ?? null,
      roof: shown(roof),
      upper: shown(up),
      limits: [oc.minDistance, oc.maxDistance, oc.minPolarAngle, oc.enablePan],
      sunk: sinking.sinkHeight.value < 1e9,
      flying: !!state.tw,
    };
  }, id);

/** Share of his pixels that nothing covers. */
const visible = (page) =>
  page.evaluate(async (id) => {
    const { town, view, cam } = await import('/src/app/state.ts');
    const parts = [];
    town.scene.getObjectByName(id).children[0].traverse((o) => o.isMesh && parts.push(o));
    const looks = parts.map((part) => part.material);
    // Software graphics needs minutes for a new shader with lights.
    let plain;
    town.scene.traverse((o) => {
      if (o.material?.type === 'MeshBasicMaterial') plain = o.material.constructor;
    });
    const paint = new plain({ color: 0xff00ff, fog: false, toneMapped: false });
    const count = (covered) => {
      paint.depthTest = covered;
      // Drawn last, over everything.
      paint.transparent = !covered;
      parts.forEach((part) => {
        part.material = paint;
        part.renderOrder = covered ? 0 : 999;
      });
      view.draw(town.scene, cam);
      const { width, height } = view.rt;
      const pixels = new Uint8Array(width * height * 4);
      view.r.readRenderTargetPixels(view.rt, 0, 0, width, height, pixels);
      let n = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] > 200 && pixels[i + 1] < 40 && pixels[i + 2] > 200) n++;
      return n;
    };
    const share = count(true) / count(false);
    parts.forEach((part, i) => {
      part.material = looks[i];
      part.renderOrder = 0;
    });
    return share;
  }, id);

/** Wait until the page shows him where the server has him, and the camera is on him if it follows. */
async function arrived(page, url, follows = true) {
  const [{ x, y, z }] = (await (await globalThis.fetch(url + 'api/residents')).json()).residents;
  await waitUntil(
    page,
    async ([id, x, y, z, follows]) => {
      const { town, oc } = await import('/src/app/state.ts');
      const root = town.scene.getObjectByName(id);
      const { position } = root;
      const there = Math.hypot(position.x - x, position.y - y, position.z - z) < 0.01;
      const [body] = root.children;
      // A page that has not drawn yet still has the old place in its matrices.
      body.updateWorldMatrix(true, false);
      const middle = body.localToWorld(oc.target.clone().set(0, 1, 0));
      return there && (!follows || oc.target.distanceTo(middle) < 0.1);
    },
    [id, x, y, z, follows],
  );
}
/** Wait until camera and walls rest for some frames, longer than the time between two wall checks. */
const atRest = (page) =>
  page.evaluate(async () => {
    const { cam, oc } = await import('/src/app/state.ts');
    const { sinking } = await import('/src/app/see-through.ts');
    const now = () => [...cam.position.toArray(), ...oc.target.toArray(), sinking.sinkHeight.value];
    let last = now();
    for (let same = 0; same < 5;) {
      await new Promise((done) => globalThis.requestAnimationFrame(done));
      const next = now();
      same = next.every((value, i) => Math.abs(value - last[i]) < 0.001) ? same + 1 : 0;
      last = next;
    }
  });
async function settled(page, url) {
  await arrived(page, url);
  await atRest(page);
  return look(page);
}
/** End the flight of Show at once. Only the view at its end matters. */
const landed = (page) =>
  waitUntil(page, async () => {
    const { state } = await import('/src/app/state.ts');
    if (state.tw) state.tw.s = 0;
    return !state.tw;
  });
const FREE = [2, 320, 0, true];
const between = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
async function ended(page, name) {
  assert.equal(await pressed(page), 'false', name);
  const now = await look(page);
  assert.deepEqual(now.limits, FREE, name);
  assert.equal(now.sunk, false, name);
  return now;
}

let world;
try {
  writeFileSync(
    join(directory, 'pine-knot-porch-lamp.json'),
    JSON.stringify({ time: clock, mode: 'auto', paused: false, fast: false, history: [] }),
  );
  world = await startWorld(directory, 0, {
    now: () => elapsed,
    schedule(callback) {
      tick = callback;
      return () => {};
    },
  });
  const url = world.observer;
  const [one, two, still] = await Promise.all([
    open(url, true),
    open(url, false),
    open(url, false, {
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    }),
  ]);
  const untouched = await look(two);

  // At the bar.
  assert.equal(await pressed(one), 'false');
  await button(still).click();
  await button(one).click();
  assert.equal(await pressed(one), 'true');
  let now = await settled(one, url);
  assert.deepEqual([now.floor, now.roof, now.upper], [0, false, false]);
  assert(Math.abs(now.distance - 8.5) < 0.01);
  assert((await visible(one)) > 0.7);

  // Turn and zoom around him. A right-drag does not lose him.
  const canvas = await one.locator('#cv').boundingBox();
  const drag = async (mouseButton) => {
    await one.mouse.move(canvas.x + 300, canvas.y + 200);
    await one.mouse.down({ button: mouseButton });
    await one.mouse.move(canvas.x + 420, canvas.y + 200, { steps: 4 });
    await one.mouse.up({ button: mouseButton });
    await one.waitForTimeout(100);
    return look(one);
  };
  const turned = await drag('left');
  assert(Math.abs(turned.angle - now.angle) > 0.3);
  const pushed = await drag('right');
  assert(pushed.gap < 0.01);
  await one.mouse.wheel(0, -300);
  await one.waitForTimeout(100);
  const zoomed = await look(one);
  assert(zoomed.gap < 0.01 && zoomed.distance < turned.distance - 0.2);
  await one.mouse.wheel(0, 9000);
  await one.waitForTimeout(100);
  assert((await look(one)).distance <= 16.01);

  // Every way to end it.
  const endings = {
    shot: () => one.locator('#shots button').first().click(),
    building: () => one.locator('#map .bg[data-n="1"]').click(),
    show: () => one.locator('#residentShow').click(),
    inside: () => one.locator('#insbar [data-act="eye"]').click(),
    walk: () => one.locator('#walkb').click(),
    again: () => button(one).click(),
  };
  for (const [name, end] of Object.entries(endings)) {
    if ((await pressed(one)) === 'false') await button(one).click();
    const { camera } = (await arrived(one, url), await look(one));
    await end();
    if (name === 'inside') {
      assert.equal(await pressed(one), 'false');
      assert.equal((await look(one)).limits[0], 0.05);
      continue;
    }
    now = await ended(one, name);
    const cutaway = name === 'show';
    assert.deepEqual(
      [now.floor, now.roof, now.upper],
      cutaway ? [0, false, false] : [null, true, true],
      name,
    );
    // A slow computer may only look after the flight.
    if (name !== 'walk') assert(now.flying || between(now.camera, camera) > 1, name);
    else {
      assert.equal(now.flying, false);
      assert.equal(await one.locator('#walkb').innerText(), 'Stop walking');
      await button(one).click();
      assert.equal(await one.locator('#walkb').innerText(), 'Walk around (WASD)');
    }
  }
  // Off again before the camera has arrived.
  await button(one).click();
  await one.waitForTimeout(200);
  await button(one).click();
  await ended(one, 'flight');

  // The front wall must not hide him at the door.
  await button(one).click();
  until(18.28);
  now = await settled(one, url);
  assert.equal(now.floor, 0);
  assert(now.sunk);
  assert((await visible(one)) > 0.6);

  // Out of the door on a slow connection, without a jump of the camera.
  await one.route('**/api/residents', async (route) => {
    await setTimeout(1200);
    await route.continue();
  });
  await one.evaluate(async () => {
    const { oc, town } = await import('/src/app/state.ts');
    const last = oc.target.clone();
    let before = globalThis.performance.now();
    globalThis.most = 0;
    // Metres in one frame beyond a brisk walk.
    town.ctx.anim.push(() => {
      const now = globalThis.performance.now();
      const walked = (2 * (now - before)) / 1000;
      globalThis.most = Math.max(globalThis.most, oc.target.distanceTo(last) - walked);
      last.copy(oc.target);
      before = now;
    });
  });
  for (let step = 1; step <= 4; step++) {
    until(18.28 + step / 60);
    await setTimeout(1000);
  }
  now = await settled(one, url);
  assert.deepEqual([now.floor, now.roof, now.upper], [null, true, true]);
  assert((await visible(one)) > 0.6);
  assert((await one.evaluate(() => globalThis.most)) < 0.6);
  await one.unrouteAll({ behavior: 'wait' });
  // Off on the porch: the camera stays.
  const before = await look(one);
  await button(one).click();
  now = await ended(one, 'porch');
  now.camera.forEach((value, i) => assert(Math.abs(value - before.camera[i]) < 0.001));

  // Up the stairs and in bed.
  await button(one).click();
  until(26 + 11 / 60);
  now = await settled(one, url);
  assert.equal(now.floor, 0);
  assert((await visible(one)) > 0.6);
  until(26 + 13.5 / 60);
  now = await settled(one, url);
  assert.deepEqual([now.floor, now.roof, now.upper], [1, false, true]);
  assert((await visible(one)) > 0.6);
  until(27);
  now = await settled(one, url);
  assert.equal(now.floor, 1);
  // The blanket covers the rest of him.
  assert((await visible(one)) > 0.05);
  await button(one).click();
  now = await ended(one, 'bed');
  assert.deepEqual([now.floor, now.roof, now.upper], [null, true, true]);

  now = await settled(still, url);
  assert.equal(now.floor, 1);

  // Show and Follow at every place of his morning.
  for (const [name, hours, floor, least] of [
    ['washstand', 34 + 28 / 60, 1, 0.5],
    ['range', 34 + 57 / 60, 0, 0.5],
    // The table covers his legs.
    ['table', 35 + 12 / 60, 0, 0.3],
    ['porch', 35 + 50 / 60, null, 0.6],
    ['stove', 36 + 40 / 60, 0, 0.5],
  ]) {
    until(hours);
    await button(one).click();
    now = await settled(one, url);
    const followed = await visible(one);
    await one.locator('#residentShow').click();
    await landed(one);
    const shown = await visible(one);
    assert.equal(now.floor, floor, name);
    assert.equal((await look(one)).floor, floor, name);
    assert(followed > least && shown > least, `${name}: ${followed} followed, ${shown} shown`);
  }

  // With reduced motion the camera rests while he stays near the middle, and cuts when he leaves it.
  until(37.3);
  await settled(still, url);
  const cameras = new Set();
  for (let step = 0; step < 4; step++) {
    until(37.3 + (0.3 * step) / 60);
    await arrived(still, url, false);
    await atRest(still);
    const { gap, camera } = await look(still);
    assert(gap <= 2.5);
    cameras.add(camera.join());
  }
  assert(cameras.size <= 2);

  // Show looks from the back at the front door, so the front wall does not hide him.
  until(37 + 22 / 60);
  await button(one).click();
  await arrived(one, url);
  await one.locator('#residentShow').click();
  await landed(one);
  assert((await visible(one)) > 0.6);

  // Full screen on the phone has the same button.
  await still.locator('#fsb').click();
  const inBar = still.locator('#fst #residentFollow');
  assert.equal(await inBar.getAttribute('aria-pressed'), 'true');
  await inBar.click();
  await ended(still, 'full screen');

  // Following is only a view. The other page and the server know nothing of it.
  const other = await look(two);
  assert.deepEqual(other.camera, untouched.camera);
  assert.deepEqual([other.floor, other.limits, other.sunk], [null, FREE, false]);
  assert.deepEqual(sent, []);
  assert.deepEqual(errors, []);
  console.log(
    'Follow at the bar, door, porch, stairs, bed and every place of the morning, every way to end it passed',
  );
} finally {
  await browser.close();
  await world?.close();
  rmSync(directory, { recursive: true, force: true });
}
