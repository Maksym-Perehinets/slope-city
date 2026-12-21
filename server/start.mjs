import console from 'node:console';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { startWorld } from './world.mjs';

const world = await startWorld(join(homedir(), '.hollow-pine'), 5360);
console.log('Observer', world.observer);
console.log('Owner (keep private)', world.owner);
