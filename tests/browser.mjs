import process from 'node:process';
import { chromium } from 'playwright';
import { createServer } from 'vite';

export function launchBrowser() {
  const args = ['--enable-unsafe-swiftshader'];
  if (process.platform === 'darwin' && !process.env.CI) args.push('--enable-gpu');
  return chromium.launch({ args });
}

/** Serve the viewer from the source on a free loopback port. */
export async function serveTown(plugins = []) {
  const server = await createServer({
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, forwardConsole: false },
    plugins,
  });
  return server.listen();
}

/** Plain data of the town that `page` has open, for the server. */
export function readTown(page) {
  return page.evaluate(async () => {
    const { town } = await import('/src/app/state.ts');
    const { exportWorld } = await import('/src/world/export.ts');
    return exportWorld(town);
  });
}

/** Wait until `check(arg)` is true in the page. `waitForFunction` does not wait for async checks. */
export async function waitUntil(page, check, arg) {
  for (let tries = 0; tries < 300; tries++) {
    if (await page.evaluate(check, arg)) return;
    await page.waitForTimeout(50);
  }
  throw new Error('Never became true: ' + check);
}
