import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import process from 'node:process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const root = git('rev-parse', '--show-toplevel');
const file = join(
  git('rev-parse', '--path-format=absolute', '--git-common-dir'),
  'pine-tasks.json',
);
const [command = 'status', id, ...args] = process.argv.slice(2);
const effort = {
  docs: 'low',
  routine: 'low',
  asset: 'medium',
  code: 'medium',
  qa: 'medium',
  geometry: 'high',
  architecture: 'high',
};

function scope(path) {
  const name = relative(root, resolve(root, path)).normalize().toLowerCase();
  if (!name || name === '..' || name.startsWith('../') || isAbsolute(path) || /[*?]/.test(name))
    throw new Error('Use literal repo-relative files or directories.');
  return name;
}

function update(state) {
  const { active, watches, reports } = state;
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id ?? ''))
    throw new Error('Supply a short task or owner ID.');
  const task = active.find((t) => t.id === id);
  if (command === 'watch' || command === 'unwatch') {
    const [pr] = args;
    if (args.length !== 1 || !/^[1-9]\d*$/.test(pr)) throw new Error('Supply one PR number.');
    if (watches[pr] && watches[pr] !== id) throw new Error('PR already owned by ' + watches[pr]);
    if (command === 'watch') watches[pr] = id;
    else delete watches[pr];
    return { command, id, pr, localOnly: true };
  }
  if (command === 'start' || command === 'extend') {
    if (command === 'start' && task) throw new Error('Already active. Resume the existing task.');
    if (command === 'extend' && !task) throw new Error('Unknown task.');
    const kind = task?.kind ?? args.shift();
    if (!Object.hasOwn(effort, kind) || !args.length)
      throw new Error('Supply a task kind and at least one path. See docs/workflows/tasks.md.');
    const paths = args.map(scope);
    for (const other of active) {
      if (other === task) continue;
      for (const a of paths) {
        if (other.paths.some((b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/')))
          throw new Error(a + ' overlaps ' + other.id);
      }
    }
    if (!task && active.length >= 2)
      throw new Error('Both implementation slots occupied. Queue this task.');
    const entry = task ?? { id, kind, effort: effort[kind], paths: [] };
    entry.paths = [...new Set([...entry.paths, ...paths])];
    if (!task) active.push(entry);
    return entry;
  }
  if (!task) throw new Error('Unknown task.');
  if (command === 'qa') {
    task.lastQA = {
      at: new Date().toISOString(),
      head: git('rev-parse', '--short', 'HEAD'),
      steps: JSON.parse(args[0]),
    };
    return task.lastQA;
  }
  const [change, coverage, checks, gaps, next] = args;
  if (command !== 'finish' || args.length !== 5 || args.some((s) => !s.trim()))
    throw new Error(
      'Expected finish ID "change" "coverage" "checks" "gaps" "delivery and next action".',
    );
  const report = {
    id,
    branch: git('branch', '--show-current') || 'detached',
    head: git('rev-parse', '--short', 'HEAD'),
    dirty: !!git('status', '--porcelain'),
    change,
    coverage,
    checks,
    lastQA: task.lastQA,
    gaps,
    next,
  };
  active.splice(active.indexOf(task), 1);
  reports.unshift(report);
  reports.length = Math.min(10, reports.length);
  return report;
}

function run() {
  const read = () =>
    existsSync(file)
      ? JSON.parse(readFileSync(file, 'utf8'))
      : { active: [], watches: {}, reports: [] };
  if (command === 'status') {
    const { active, watches, reports } = read();
    return { active, watches, reports: reports.slice(0, 3) };
  }
  // An exclusive temporary file serializes claims across linked worktrees.
  const lock = file + '.lock';
  writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
  try {
    const state = read();
    const result = update(state);
    writeFileSync(lock, JSON.stringify(state));
    renameSync(lock, file);
    return result;
  } catch (error) {
    unlinkSync(lock);
    throw error;
  }
}

try {
  console.log(JSON.stringify(run()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
