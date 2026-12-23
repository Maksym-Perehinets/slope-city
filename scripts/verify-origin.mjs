import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const login = 'Maksym-Perehinets';
const repo = login + '/slope-city';
const expected = 'https://github.com/' + repo + '.git';

function run(command, args, optional = false) {
  const env = { ...process.env };
  delete env.GH_TOKEN;
  delete env.GITHUB_TOKEN;
  const result = spawnSync(command, args, { env, encoding: 'utf8', timeout: 10000 });
  if (optional && result.status === 1 && !result.stdout) return '';
  if (result.status !== 0 || !result.stdout.trim())
    throw new Error(command + ' verification failed');
  return result.stdout.trimEnd();
}

async function verify() {
  const urls = [
    run('git', ['config', '--get-all', 'remote.origin.url']),
    run('git', ['config', '--get-all', 'remote.origin.pushurl'], true) || expected,
    run('git', ['remote', 'get-url', '--all', 'origin']),
    run('git', ['remote', 'get-url', '--push', '--all', 'origin']),
  ];
  if (!urls.every((url) => url === expected)) throw new Error('Unverified origin. Stopping.');
  if (process.argv[2] === '--local')
    return console.log('Local URLs match. Login and ownership unchecked.');
  if (process.argv.length !== 2) throw new Error('Only --local is supported.');

  const token = run('gh', ['auth', 'token', '--hostname', 'github.com', '--user', login]);
  async function get(path) {
    const response = await globalThis.fetch('https://api.github.com/' + path, {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: globalThis.AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('GitHub verification failed (' + response.status + ')');
    return response.json();
  }
  const user = await get('user');
  if (user.login !== login || user.type !== 'User') throw new Error('Unverified login.');
  const target = await get('repos/' + repo);
  if (target.full_name !== repo || target.owner?.login !== login || target.owner.type !== 'User')
    throw new Error('Unverified personal repository.');
  console.log('Verified named CLI login and personal origin ' + repo);
}

verify().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
