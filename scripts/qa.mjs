import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const steps = [
  ['build', 'npm', 'run', 'build'],
  ['lint', 'npm', 'run', 'lint'],
  ['format', 'npm', 'run', 'format:check'],
  ['workflow', 'node', '--test', 'tests/workflow.mjs'],
  ['world', 'node', '--test', 'tests/world.mjs'],
  ['residents', 'node', '--test', 'tests/residents.mjs', 'tests/errands.mjs', 'tests/needs.mjs'],
  ['town', 'node', 'tests/qa.mjs'],
  ['porch', 'node', 'tests/porch.mjs'],
  ['barman', 'node', 'tests/barman.mjs'],
  ['follow', 'node', 'tests/follow.mjs'],
];

const results = Object.fromEntries(steps.map(([name]) => [name, 'skipped']));
for (const [name, command, ...args] of steps) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) {
    results[name] = 'failed';
    console.error(result.error?.message ?? name + ' failed');
    process.exitCode = 1;
    break;
  }
  results[name] = 'passed';
}
console.log(JSON.stringify({ qa: results }));
const id = process.argv[2];
if (id) {
  const tool = fileURLToPath(new globalThis.URL('./task.mjs', import.meta.url));
  const saved = spawnSync(process.execPath, [tool, 'qa', id, JSON.stringify(results)], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (saved.status !== 0) {
    console.error('Could not attach QA to task ' + id);
    process.exitCode = 1;
  }
}
