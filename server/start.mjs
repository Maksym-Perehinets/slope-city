import console from 'node:console';
import { mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { startWorld } from './world.mjs';

const demo = process.argv.includes('--demo');
const directory = demo
  ? mkdtempSync(join(tmpdir(), 'hollow-pine-'))
  : join(homedir(), '.hollow-pine');
if (demo) {
  process.once('exit', () => rmSync(directory, { recursive: true, force: true }));
  console.log('Temporary world. Ctrl+C discards this run.');
}
const world = await startWorld(directory, demo ? 0 : 5360);
console.log('Observer', world.observer);
console.log('Owner (keep private)', world.owner);

// npm can forward the same terminal interrupt a second time during shutdown.
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  return world.close();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
