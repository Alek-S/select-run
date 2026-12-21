const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadCli } = require('../../test-support/unit-cli.cjs');

const npmLock = 'package-lock.json';
const shrinkwrap = 'npm-shrinkwrap.json';
const pnpmLock = 'pnpm-lock.yaml';
const pnpm = { packageManager: 'pnpm@11.25.0+sha224.abc' };
const exec = {
  npm_command: 'exec',
  npm_config_user_agent: 'pnpm/11.25.0 npm/?',
};

for (const [label, options, expected] of [
  ['no hints', {}, 'npm'],
  [
    'prerelease pin',
    { manifest: { packageManager: 'pnpm@12.0.0-rc.1+sha224.abc' } },
    'pnpm',
  ],
  [
    'malformed pnpm pin falls through to npm lock',
    { manifest: { packageManager: 'pnpm@@' }, files: [npmLock] },
    'npm',
  ],
  [
    'malformed npm pin falls through to pnpm lock',
    { manifest: { packageManager: 'npm@#' }, files: [pnpmLock] },
    'pnpm',
  ],
  [
    'malformed pin falls through to required policy',
    {
      manifest: {
        packageManager: 'npm@#',
        devEngines: { packageManager: { name: 'pnpm' } },
      },
      files: [npmLock],
    },
    'pnpm',
  ],
  ['pnpm lock', { files: [pnpmLock] }, 'pnpm'],
  ['both npm markers', { files: [npmLock, shrinkwrap] }, 'npm'],
  ['pin over locks', { manifest: pnpm, files: [npmLock, pnpmLock] }, 'pnpm'],
  [
    'npm pin',
    { manifest: { packageManager: 'npm@11' }, files: [pnpmLock] },
    'npm',
  ],
  [
    'unsupported pin',
    { manifest: { packageManager: 'yarn@4' }, files: [pnpmLock] },
    'npm',
  ],
  [
    'exec over pin',
    { env: exec, manifest: { packageManager: 'npm@11' } },
    'pnpm',
  ],
  [
    'npm exec',
    { env: { ...exec, npm_config_user_agent: 'npm/11' }, manifest: pnpm },
    'npm',
  ],
  ['user agent alone', { env: { npm_config_user_agent: 'pnpm/11' } }, 'npm'],
  [
    'unrelated exec',
    { env: { ...exec, npm_config_user_agent: 'other/1 pnpm/11' } },
    'npm',
  ],
  [
    'inherited executable',
    { env: { ...exec, npm_execpath: '/my npm/npm-cli.js' }, manifest: pnpm },
    '/my npm/npm-cli.js',
  ],
  [
    'pin over devEngines',
    { manifest: { ...pnpm, devEngines: { packageManager: { name: 'npm' } } } },
    'pnpm',
  ],
]) {
  checkManager(label, options, expected);
}

function checkManager(label, options, expected) {
  test(label, async () => {
    const cli = loadCli([], options);
    cli.answer.resolve({ selectedScripts: ['build'] });
    assert.equal(await cli.done, 'ran');
    assert.equal(cli.runs[0].options.npmPath, expected);
  });
}

for (const packageManager of [null, 42, 'pnpm@', 'pnpm', 'pnpm@1 && other']) {
  checkManager(
    `ignores malformed pin ${packageManager}`,
    { manifest: { packageManager } },
    'npm',
  );
}

const required = { name: 'pnpm' };
for (const [packageManager, expected] of [
  [required, 'pnpm'],
  [{ ...required, version: '>=11' }, 'pnpm'],
  [{ ...required, version: '  ' }, 'npm'],
  [[{ ...required, onFail: 'error' }], 'pnpm'],
  [{ ...required, onFail: 'warn' }, 'npm'],
  [{ ...required, onFail: 'ignore' }, 'npm'],
  [{ ...required, version: 42 }, 'npm'],
  [[required, { name: 'npm' }], 'npm'],
  [null, 'npm'],
]) {
  checkManager(
    `devEngines ${JSON.stringify(packageManager)}`,
    { manifest: { devEngines: { packageManager } } },
    expected,
  );
}

for (const [onFail, expected] of [
  ['error', 'npm'],
  ['warn', 'pnpm'],
]) {
  checkManager(
    `npm policy with onFail=${onFail} and a pnpm lock`,
    {
      manifest: { devEngines: { packageManager: { name: 'npm', onFail } } },
      files: [pnpmLock],
    },
    expected,
  );
}

for (const [lock, packageManager] of [
  [npmLock],
  [shrinkwrap],
  [npmLock, 'pnpm@@'],
  [npmLock, 'pnpm@12.0.0@npm'],
  [shrinkwrap, 'npm@#'],
]) {
  test(`rejects ${lock} with ${pnpmLock} and ${packageManager ?? 'no pin'}`, async () => {
    const cli = loadCli([], {
      manifest: { packageManager },
      files: [lock, pnpmLock],
    });
    cli.answer.resolve({ selectedScripts: ['build'] });
    assert.equal(await cli.done, 1);
    assert.equal(cli.runs.length, 0);
    assert.equal(cli.errors.length, 1);
    assert.ok(cli.errors[0].includes(lock));
    assert.ok(cli.errors[0].includes(pnpmLock));
    assert.match(cli.errors[0], /packageManager/);
    assert.doesNotMatch(cli.logs.join(' '), /running selected scripts/);
  });
}

test('reports a missing executable without retrying', async () => {
  const runnerError = Object.assign(new Error('spawn pnpm ENOENT'), {
    code: 'ENOENT',
    path: 'pnpm',
  });
  const cli = loadCli([], { manifest: pnpm, runnerError });
  cli.answer.resolve({ selectedScripts: ['build'] });
  assert.equal(await cli.done, 1);
  assert.equal(cli.runs.length, 1);
  assert.match(cli.errors[0], /pnpm.*PATH/);
});
