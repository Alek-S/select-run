const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync, realpathSync } = require('node:fs');
const { basename, join } = require('node:path');
const { after } = require('node:test');
const { cliEnv } = require('./cli.cjs');
const { createProject } = require('./project.cjs');

function pnpmVersion() {
  const options = {
    cwd: createProject({ after }),
    env: cliEnv(),
    encoding: 'utf8',
    timeout: 10000,
  };
  const windows = process.platform === 'win32';
  if (windows) {
    const lookup = spawnSync('where.exe', ['pnpm'], options);
    if (lookup.status === 1 && !process.env.CI) return;
    assert.equal(lookup.status, 0, lookup.stderr);
  }
  const result = windows
    ? spawnSync('cmd.exe', ['/d', '/c', 'pnpm --version'], options)
    : spawnSync('pnpm', ['--version'], options);
  if (result.error?.code === 'ENOENT' && !process.env.CI && !windows) return;
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  const version = result.stdout.trim();
  assert.match(version, /^\d+\.\d+\.\d+/);
  return version;
}

const version = pnpmVersion();
const pnpmOptions = { skip: version ? false : 'pnpm is not installed' };
const managers = [
  { name: 'npm', manifest: {}, options: {} },
  {
    name: 'pnpm',
    manifest: { packageManager: `pnpm@${version}` },
    options: pnpmOptions,
  },
];

function assertRunners(cwd, manager, tasks, launcher) {
  const records = readFileSync(join(cwd, 'runners.log'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.deepEqual(
    records.map((record) => record.task),
    tasks,
  );
  for (const { executable } of records) {
    if (launcher) {
      assert.equal(
        realpathSync.native(executable),
        realpathSync.native(launcher),
      );
    }
    const command = basename(executable)
      .toLowerCase()
      .replace(/(?:-cli)?\.(?:[cm]?js|cmd|exe)$/, '');
    assert.equal(command, manager, executable);
  }
}

module.exports = { managers, pnpmOptions, assertRunners };
