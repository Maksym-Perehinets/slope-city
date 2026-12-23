/* global document, performance */
/* How fast does the town run? `node scripts/speed.mjs [folder...]` measures the built game, in this
   checkout or in others. Compare versions in one call. They take turns, and separate calls differ
   by more than most changes. `--idle` measures the open page and the world server instead. */
import { execFileSync, spawn } from 'node:child_process';
import console from 'node:console';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { loadavg, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { build, preview } from 'vite';
import { launchBrowser } from '../tests/browser.mjs';

const { fetch } = globalThis;
const hour = 3600000;
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** Build the game with its state on `speed`, and serve it. `api` is a world server. */
export async function serveBuild(root, api) {
  const outDir = mkdtempSync(join(tmpdir(), 'hollow-pine-speed-'));
  const expose = {
    name: 'expose-state',
    transform: (code, id) =>
      id.endsWith('/src/main.ts')
        ? `import * as speedState from './app/state';
           import * as speedScene from './app/scene';
           import * as speedShots from './app/town-view';
           globalThis.speed = { ...speedScene, ...speedShots, now: speedState };
           ${code}`
        : null,
  };
  const options = { root, mode: api ? 'world' : 'production', logLevel: 'error' };
  await build({ ...options, plugins: [expose], build: { outDir } });
  const server = await preview({
    ...options,
    build: { outDir },
    preview: {
      host: '127.0.0.1',
      port: 0,
      // These two make performance.now() precise to 5 µs.
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
      },
      proxy: api ? { '/api/': api } : {},
    },
  });
  return {
    url: server.resolvedUrls.local[0],
    async close() {
      await server.close();
      rmSync(outDir, { recursive: true, force: true });
    },
  };
}

/** Runs in the page before the game. Times its frames, or holds them so that the script draws. */
function holdFrames() {
  const real = globalThis.requestAnimationFrame.bind(globalThis);
  const frames = (globalThis.frames = { held: false, next: null, cpu: [], gaps: [], last: 0 });
  globalThis.requestAnimationFrame = (callback) => {
    if (frames.held) {
      frames.next = callback;
      return 0;
    }
    return real((now) => {
      if (frames.held) {
        frames.next = callback;
        return;
      }
      const start = performance.now();
      callback(now);
      frames.cpu.push(performance.now() - start);
      frames.gaps.push(now - frames.last);
      frames.last = now;
    });
  };
  frames.release = () => {
    frames.held = false;
    globalThis.requestAnimationFrame(frames.next);
  };
}

export async function openGame(browser, url, options) {
  const page = await (await browser.newContext(options)).newPage();
  page.on('pageerror', (error) => console.error(error));
  await page.addInitScript(holdFrames);
  await page.goto(url);
  await page.locator('#msg[hidden]').waitFor({ state: 'attached' });
  await page.waitForTimeout(500);
  return page;
}

export const renderer = (page) =>
  page.evaluate(() => {
    const gl = globalThis.speed.now.view.r.getContext();
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });

/** Camera places on the ground, in metres above it. The moon stands in the north. */
export const views = {
  'Main Street': { shot: 'Main street, first light' },
  'Saloon front': { shot: 'Saloon and sheriff at dusk' },
  'River to moon': { p: [29, 3, 40], g: [22, 1, 0] },
  'River from moon': { p: [29, 3, -30], g: [32, 1, 20] },
  'Wide valley': { shot: 'Over the valley' },
  Cutaway: { shot: 'Inside the Pine Knot' },
};

/** Hold the game at a view and draw it once. */
export const look = (page, view, mood) =>
  page.evaluate(
    ([{ shot, p, g }, mood]) => {
      const { speed, frames } = globalThis;
      const { town, state } = speed.now;
      frames.held = true;
      const shots = town.ctx.shots;
      speed.shot(shot ? shots.findIndex(({ n }) => n === shot) : 0);
      if (p) speed.fly(speed.vec(town, p), speed.vec(town, g));
      // End the flight at once.
      if (state.tw) state.tw.s = -1e9;
      speed.setMood(town, mood);
    },
    [view, mood],
  );

/** Draw held frames by hand. Reading a pixel back waits until the graphics chip is done. */
export const drawFrames = (page, count = 60) =>
  page.evaluate(async (count) => {
    const { frames, speed } = globalThis;
    const { r, rt } = speed.now.view;
    frames.held = true;
    while (!frames.next) await new Promise((done) => globalThis.setTimeout(done, 5));
    const pixel = new Uint8Array(4);
    const step = (time) => frames.next(time);
    const wait = () => r.readRenderTargetPixels(rt, 0, 0, 1, 1, pixel);
    r.info.autoReset = false;
    // The first frames compile shaders and draw the shadows.
    for (let i = 0; i < 5; i++) step(20000 + i * 16);
    wait();
    r.info.reset();
    step(20100);
    const { calls, triangles } = r.info.render;
    wait();
    const cpu = [];
    const start = performance.now();
    for (let i = 0; i < count; i++) {
      const before = performance.now();
      step(20200 + i * 16);
      cpu.push(performance.now() - before);
    }
    wait();
    const total = (performance.now() - start) / count;
    cpu.sort((a, b) => a - b);
    return { cpu: cpu[count >> 1], total, calls, triangles };
  }, count);

/** Median and half the range of the runs. */
function summary(runs) {
  const show = (key) => {
    const all = runs.map((run) => run[key]);
    const range = Math.max(...all) - Math.min(...all);
    return median(all).toFixed(2) + ' ±' + (range / 2).toFixed(2);
  };
  const { calls, triangles } = runs[0];
  return { 'CPU ms': show('cpu'), 'Drawn ms': show('total'), calls, triangles };
}

/** Processor time in seconds that a process has used so far. */
function used(pid) {
  const time = execFileSync('ps', ['-o', 'time=', '-p', String(pid)], { encoding: 'utf8' });
  return time
    .trim()
    .split(':')
    .reduce((sum, part) => sum * 60 + Number(part), 0);
}

/** Percent of one core that `read()` seconds grow by. */
async function load(read, seconds) {
  const [from, start] = [await read(), performance.now()];
  await setTimeout(seconds * 1000);
  return (((await read()) - from) / (performance.now() - start)) * 1e5;
}

/** CPU time of the page and of the graphics process, in seconds. */
export async function pageUse(browser) {
  const session = await browser.newBrowserCDPSession();
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  await session.detach();
  const sum = (type) =>
    processInfo.filter((p) => p.type === type).reduce((total, p) => total + p.cpuTime, 0);
  return { page: sum('renderer'), gpu: sum('GPU') };
}

/** The built game of a checkout, open in the browser with a world of its own. */
async function openVersion(browser, root) {
  const { startWorld } = await import(pathToFileURL(join(root, 'server/world.mjs')));
  const directory = mkdtempSync(join(tmpdir(), 'hollow-pine-'));
  const save = { time: 17 * hour, mode: 'auto', paused: false, fast: false, history: [] };
  writeFileSync(join(directory, 'pine-knot-porch-lamp.json'), JSON.stringify(save));
  let clock = 0;
  let tick;
  const world = await startWorld(directory, 0, {
    now: () => clock,
    schedule(callback) {
      tick = callback;
      return () => {};
    },
  });
  // 18:17. The barman stands behind the front wall, on his way to the porch lamp.
  clock = (1.28 * hour) / 60;
  tick();
  const game = await serveBuild(root, world.observer);
  return {
    page: await openGame(browser, game.url),
    async close() {
      await game.close();
      await world.close();
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

async function follow(page) {
  await page.bringToFront();
  await page.evaluate(() => globalThis.frames.release());
  await page.locator('#residentFollow').click();
  await page.waitForTimeout(2500);
  await page.evaluate(() => (globalThis.frames.held = true));
}

async function measureViews(roots) {
  const browser = await launchBrowser();
  const versions = [];
  try {
    for (const root of roots) versions.push(await openVersion(browser, root));
    const { page } = versions[0];
    console.log('Renderer', await renderer(page));
    const runs = {};
    const time = async (name, mood, prepare) => {
      const row = name + (mood === 'a' ? ', morning' : ', evening');
      for (const [i, { page }] of versions.entries()) {
        await page.bringToFront();
        if (!(await prepare(page))) continue;
        const key = versions.length > 1 ? row + ' (' + (i + 1) + ')' : row;
        (runs[key] ??= []).push(await drawFrames(page));
      }
    };
    const all = async (rounds, names, prepare) => {
      for (let round = 0; round < rounds; round++)
        for (const name of names)
          for (const mood of ['a', 'b'])
            await time(name, mood, (page) => prepare(page, name, mood));
    };
    await all(7, Object.keys(views), async (page, name, mood) => {
      await look(page, views[name], mood);
      return true;
    });
    const followers = new Set();
    for (const { page } of versions)
      if (await page.locator('#residentFollow').count()) {
        await follow(page);
        followers.add(page);
      }
    await all(7, ['Following'], async (page, _, mood) => {
      if (!followers.has(page)) return false;
      await page.evaluate((mood) => {
        globalThis.speed.setMood(globalThis.speed.now.town, mood);
      }, mood);
      return true;
    });
    roots.forEach((root, i) => roots.length > 1 && console.log('(' + (i + 1) + ')', root));
    console.table(Object.fromEntries(Object.entries(runs).map(([k, v]) => [k, summary(v)])));
  } finally {
    await browser.close();
    for (const version of versions) await version.close();
  }
}

async function measureIdle(root) {
  const rows = {};
  const server = spawn(process.execPath, ['server/start.mjs', '--demo'], { cwd: root });
  const browser = await launchBrowser();
  let game;
  try {
    let text = '';
    server.stdout.on('data', (data) => (text += data));
    while (!/Owner .*\n/.test(text)) await setTimeout(100);
    const [, observer, token] = text.match(/Owner \(keep private\) (.*)#owner=(.*)/);
    const serverLoad = () => load(() => used(server.pid), 5);
    const speed = async (command) => {
      const headers = { Authorization: 'Bearer ' + token };
      const body = JSON.stringify(command);
      const response = await fetch(observer + 'api/lamps/pine-knot-porch-lamp', {
        method: 'PUT',
        headers,
        body,
      });
      if (!response.ok) throw new Error('Clock: ' + response.status);
    };
    await setTimeout(3000);
    const serverRow = (rows['World server, % of a core'] = {});
    serverRow['no viewer'] = await serverLoad();
    await speed('fast');
    serverRow['no viewer, Fast'] = await serverLoad();
    await speed('normal');

    game = await serveBuild(root, observer);
    const page = await openGame(browser, game.url);
    await setTimeout(2000);
    serverRow['one viewer'] = await serverLoad();
    await speed('fast');
    serverRow['one viewer, Fast'] = await serverLoad();
    await speed('normal');

    const pageLoad = async (name) => {
      const from = await pageUse(browser);
      await page.evaluate(() => (globalThis.frames.cpu.length = 0));
      const start = performance.now();
      await setTimeout(4000);
      const to = await pageUse(browser);
      const seconds = (performance.now() - start) / 1000;
      const percent = (key) => ((to[key] - from[key]) / seconds) * 100;
      const drawn = await page.evaluate(() => globalThis.frames.cpu.length);
      rows['Page, ' + name] = {
        'page %': percent('page'),
        'graphics process %': percent('gpu'),
        'frames per second': drawn / seconds,
      };
    };
    const mood = (mood) =>
      page.evaluate((mood) => globalThis.speed.setMood(globalThis.speed.now.town, mood), mood);
    await pageLoad('morning');
    await mood('b');
    await pageLoad('evening');
    await page.evaluate(() => globalThis.scrollTo(0, document.body.scrollHeight));
    await setTimeout(500);
    await pageLoad('scrolled away');
    // Headless tabs always count as visible. A hidden tab gets no frames, so hold them.
    await page.evaluate(() => (globalThis.frames.held = true));
    await pageLoad('no frames, like a hidden tab');
    for (const [name, row] of Object.entries(rows)) {
      const values = Object.entries(row).map(([key, value]) => key + ' ' + value.toFixed(1));
      console.log(name + ': ' + values.join(', '));
    }
  } finally {
    await browser.close();
    await game?.close();
    server.kill();
  }
}

if (process.argv[1] === import.meta.filename) {
  const args = process.argv.slice(2);
  const roots = args.filter((arg) => !arg.startsWith('--')).map((arg) => resolve(arg));
  if (!roots.length) roots.push(resolve('.'));
  console.log('Load of this machine', loadavg()[0].toFixed(1));
  await (args.includes('--idle') ? measureIdle(roots[0]) : measureViews(roots));
}
