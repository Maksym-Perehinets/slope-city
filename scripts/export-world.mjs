/* Build the town in isolated Chromium and save its plain data for the server. */
import console from 'node:console';
import { writeFileSync } from 'node:fs';
import { worldFile } from '../server/town.mjs';
import { launchBrowser, readTown, serveTown } from '../tests/browser.mjs';
import { formatWorld } from './world-file.mjs';

const server = await serveTown();
let browser;
try {
  browser = await launchBrowser();
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text());
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('#msg[hidden], #msg button').waitFor({ state: 'attached', timeout: 45000 });
  // The button offers a retry after a failed load.
  if (await page.locator('#msg button').count()) throw new Error('The town did not load');
  const text = formatWorld(await readTown(page)) + '\n';
  writeFileSync(worldFile, text);
  console.log(`Saved ${worldFile} (${Math.round(text.length / 1000)} kB)`);
} finally {
  await Promise.all([browser?.close(), server.close()]);
}
