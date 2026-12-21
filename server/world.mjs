import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer as createViewer } from 'vite';
import porch from '../src/towns/hollow-pine/porch.json' with { type: 'json' };

const host = '127.0.0.1';

export async function startWorld(directory, port) {
  mkdirSync(directory, { recursive: true });
  const file = join(directory, porch.id + '.json');
  let on = porch.on;
  try {
    on = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof on !== 'boolean') throw new Error('Invalid lamp save');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const token = randomUUID();
  const api = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.url !== '/api/lamps/' + porch.id) return res.writeHead(404).end();
    const owner = req.headers.authorization === 'Bearer ' + token;
    if (req.method === 'PUT') {
      if (!owner) return res.writeHead(403).end();
      let value = '';
      try {
        for await (const chunk of req) {
          value += chunk;
          if (value.length > 5) return res.writeHead(400).end();
        }
        if (value !== 'true' && value !== 'false') return res.writeHead(400).end();
        // One tiny synchronous replace keeps simultaneous writes in commit order.
        writeFileSync(file + '.tmp', value);
        renameSync(file + '.tmp', file);
        on = value === 'true';
      } catch {
        return res.writeHead(500).end();
      }
    } else if (req.method !== 'GET') return res.writeHead(405).end();
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ on, owner }));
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
  const observer = viewer.resolvedUrls.local[0];
  return {
    observer,
    owner: observer + '#owner=' + token,
    async close() {
      api.close();
      await viewer.close();
    },
  };
}
