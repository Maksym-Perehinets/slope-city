import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import test from 'node:test';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'pine-workflow-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.invalid',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '--allow-empty',
    '-m',
    'test',
  );
  const run = (cwd, script, ...args) =>
    spawnSync(process.execPath, [resolve('scripts', script + '.mjs'), ...args], {
      cwd,
      encoding: 'utf8',
    });
  const task =
    (cwd) =>
    (...args) =>
      run(cwd, 'task', ...args);
  return { dir, git, task, verify: () => run(dir, 'verify-origin', '--local'), run };
}

function output(result) {
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('linked worktrees share two slots, path claims and reports', (t) => {
  const { dir, git, task } = fixture(t);
  const linked = join(dir, 'linked');
  git('worktree', 'add', '-q', '--detach', linked);
  const first = task(dir);
  const second = task(linked);
  assert.equal(output(first('start', 'one', 'asset', 'art', 'docs/DESIGN.md')).effort, 'medium');
  assert.match(second('start', 'two', 'docs', 'docs/./design.md').stderr, /overlaps one/);
  assert.match(second('start', 'two', 'asset', 'art/lamp').stderr, /overlaps one/);
  assert.match(second('start', 'two', 'docs', '../outside').stderr, /repo-relative/);
  assert.equal(output(second('start', 'two', 'docs', 'artwork')).effort, 'low');
  assert.match(second('extend', 'two', 'docs').stderr, /overlaps one/);
  assert.match(first('start', 'three', 'geometry', 'src').stderr, /occupied/);
  assert.notEqual(first('finish', 'one', 'incomplete').status, 0);
  assert.equal(output(first('status')).active.length, 2);
  const report = output(first('finish', 'one', 'lamp', '21/21', 'QA passed', 'none', 'local'));
  assert.deepEqual(output(second('status')).reports, [report]);
  assert.equal(output(first('start', 'three', 'geometry', 'art')).effort, 'high');
});

test('one watch owner until explicit release', (t) => {
  const { task, dir } = fixture(t);
  const run = task(dir);
  output(run('watch', 'lead', '42'));
  assert.match(run('watch', 'other', '42').stderr, /owned by lead/);
  assert.match(run('unwatch', 'other', '42').stderr, /owned by lead/);
  output(run('unwatch', 'lead', '42'));
  output(run('watch', 'other', '42'));
  assert.deepEqual(output(run()).watches, { 42: 'other' });
});

test('a failed build records failure and skipped steps in the handoff', (t) => {
  const { dir, task, run } = fixture(t);
  const local = task(dir);
  output(local('start', 'broken', 'code', 'src'));
  // This empty fixture has no build script.
  assert.notEqual(run(dir, 'qa', 'broken').status, 0);
  const report = output(local('finish', 'broken', 'blocked', '0/1', 'none', 'build', 'retry'));
  assert.equal(report.lastQA.steps.build, 'failed');
  assert.equal(report.lastQA.steps.town, 'skipped');
});

test('local origin verification rejects alternate push destinations and URL rewrites', (t) => {
  const { git, verify } = fixture(t);
  const origin = 'https://github.com/Maksym-Perehinets/slope-city.git';
  git('remote', 'add', 'origin', origin);
  assert.equal(verify().status, 0);
  git('config', 'remote.origin.pushurl', 'https://example.invalid/elsewhere');
  assert.notEqual(verify().status, 0);
  git('config', '--unset', 'remote.origin.pushurl');
  git('config', 'url.https://example.invalid/.insteadOf', origin);
  assert.notEqual(verify().status, 0);
});
