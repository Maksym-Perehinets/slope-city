import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';
import { clearInterval, setInterval } from 'node:timers';
import { createServer as createViewer } from 'vite';
import porch from '../src/towns/hollow-pine/porch.json' with { type: 'json' };
import { advance, commands, lampOn, loadClock } from './clock.mjs';
import { loadResidents } from './town.mjs';

const host = '127.0.0.1';
/** Viewers ask every second. They get the steps of the last three, so nobody jumps on screen. */
const trailTime = 3000;
const trailLimit = 200;

function everySecond(tick) {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}

export async function startWorld(
  directory,
  port,
  { now = () => Math.floor(performance.now()), schedule = everySecond } = {},
) {
  mkdirSync(directory, { recursive: true });
  const file = join(directory, porch.id + '.json');
  let saved = porch.on;
  try {
    saved = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const residents = await loadResidents();
  let clock = loadClock(saved);
  clock = { ...clock, residents: residents.load(clock.residents, clock.time) };
  let trail = [];
  let last = now();
  let checkpoint = last;
  let failed = false;

  function update(command, closing = false) {
    const time = now();
    const poses = [];
    const next = advance(clock, time - last, command, residents, (id, pose) =>
      poses.push({ at: time, id, pose }),
    );
    if (
      next.history !== clock.history ||
      (!clock.paused && (closing || time - checkpoint >= 30000))
    ) {
      // Only publish transitions once the clock, setting and history are saved together.
      writeFileSync(file + '.tmp', JSON.stringify(next));
      renameSync(file + '.tmp', file);
      checkpoint = time;
    }
    clock = next;
    trail = [...trail, ...poses].filter(({ at }) => time - at < trailTime).slice(-trailLimit);
    last = time;
    failed = false;
  }

  function lampView(owner) {
    const { time, mode, paused, fast, history } = clock;
    return { time, mode, paused, fast, history, on: lampOn(clock), owner };
  }

  function residentsView() {
    const { time, paused, fast } = clock;
    const people = clock.residents.map((person) => ({
      ...residents.view(person, time),
      trail: trail.filter(({ id }) => id === person.id).map(({ pose }) => pose),
    }));
    return { time, paused, fast, residents: people };
  }

  const token = randomUUID();
  const api = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const send = (body) => {
      if (failed) return res.writeHead(503).end();
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body()));
    };
    if (req.url === '/api/residents') {
      if (req.method !== 'GET') return res.writeHead(405).end();
      return send(residentsView);
    }
    if (req.url !== '/api/lamps/' + porch.id) return res.writeHead(404).end();
    const owner = req.headers.authorization === 'Bearer ' + token;
    if (req.method === 'PUT') {
      if (!owner) return res.writeHead(403).end();
      let value = '';
      try {
        for await (const chunk of req) {
          value += chunk;
          if (value.length > 16) return res.writeHead(400).end();
        }
        const command = commands.find((item) => JSON.stringify(item) === value.trim());
        if (command === undefined) return res.writeHead(400).end();
        update(command);
      } catch {
        return res.writeHead(500).end();
      }
    } else if (req.method !== 'GET') return res.writeHead(405).end();
    send(() => lampView(owner));
  });
  api.listen(0, host);
  await once(api, 'listening');
  const target = 'http://' + host + ':' + api.address().port;
  const viewer = await createViewer({
    mode: 'world',
    server: {
      host,
      port,
      strictPort: true,
      hmr: false,
      watch: null,
      forwardConsole: false,
      proxy: { '/api/': target },
    },
  });
  try {
    await viewer.listen();
  } catch (error) {
    api.close();
    throw error;
  }
  const stop = schedule(() => {
    try {
      update();
    } catch {
      failed = true;
    }
  });
  const observer = viewer.resolvedUrls.local[0];
  return {
    observer,
    owner: observer + '#owner=' + token,
    async close() {
      stop();
      api.close();
      try {
        update(undefined, true);
      } finally {
        await viewer.close();
      }
    },
  };
}
