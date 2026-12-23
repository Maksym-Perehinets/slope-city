import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { runnerImport } from 'vite';

const path = (name) => fileURLToPath(new URL('../src/world/' + name, import.meta.url));

export const worldFile = path('hollow-pine.json');

/**
 * Walls, floors, rooms, furniture and ground heights of the town.
 * @returns {Promise<import('../src/world/load').LoadedWorld>}
 */
export async function loadTown(file = worldFile) {
  let saved;
  try {
    saved = JSON.parse(readFileSync(file, 'utf8'));
  } catch (cause) {
    throw new Error(`Cannot read ${file}. Run npm run world:export.`, { cause });
  }
  // Vite compiles the shared TypeScript, because Node 20 cannot import it.
  const { module } = await runnerImport(path('load.ts'));
  return module.loadWorld(saved);
}

/** The people of the town and the rules of their day. */
export async function loadResidents(file = worldFile) {
  const world = await loadTown(file);
  const { module } = await runnerImport(path('residents.ts'));
  return module.residentsOf(world);
}
