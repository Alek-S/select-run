const assert = require('node:assert/strict');
const {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { cliEnv, runCli } = require('../../test-support/cli.cjs');
const {
  createProject,
  createWorkspace,
  writeProject,
} = require('../../test-support/project.cjs');
const {
  assertRunners,
  managers,
  pnpmOptions,
} = require('../../test-support/managers.cjs');

const scripts = { build: 'node record.cjs' };
const answer = { selectedScripts: ['build'] };

function writeCommand(dir, name, command) {
  if (process.platform === 'win32') {
    writeFileSync(join(dir, name + '.cmd'), `@${command}\r\n`);
  } else {
    writeFileSync(join(dir, name), `#!/bin/sh\n${command}\n`, { mode: 0o755 });
  }
}

for (const { name, manifest, options } of managers) {
  test(`${name} run preserves the launching executable`, options, (t) => {
    const cwd = createProject(
      t,
      { ...scripts, pick: 'node pick.cjs' },
      name === 'npm' ? { packageManager: 'pnpm@11.25.0' } : {},
    );
    // A bare manager command inside the script would resolve this local binary.
    const bin = join(cwd, 'node_modules', '.bin');
    mkdirSync(bin, { recursive: true });
    writeCommand(bin, name, 'exit 42');
    const result = runCli(cwd, answer, { manager: name });
    assert.equal(result.status, 0, result.stderr);
    const launch = JSON.parse(readFileSync(join(cwd, 'launch.json'), 'utf8'));
    assert.ok(launch.npm_execpath);
    assertRunners(cwd, name, ['build'], launch.npm_execpath);
  });

  test(`${name} resolves a local binary`, options, (t) => {
    const cwd = createProject(t, { build: 'fixture-bin' }, manifest);
    const bin = join(cwd, 'node_modules', '.bin');
    mkdirSync(bin, { recursive: true });
    writeCommand(bin, 'fixture-bin', 'node record.cjs');
    const result = runCli(cwd, answer);
    assert.equal(result.status, 0, result.stderr);
    assertRunners(cwd, name, ['build']);
  });
}

test('pnpm exec selects pnpm without project markers', pnpmOptions, (t) => {
  const cwd = createProject(t, scripts);
  const result = runCli(cwd, answer, { manager: 'pnpm', exec: true });
  assert.equal(result.status, 0, result.stderr);
  assertRunners(cwd, 'pnpm', ['build']);
});

test('direct invocation honors a local pnpm lockfile', pnpmOptions, (t) => {
  const cwd = createProject(t, scripts);
  writeFileSync(join(cwd, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n");
  const result = runCli(cwd, answer);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    JSON.parse(readFileSync(join(cwd, 'launch.json'), 'utf8')),
    {},
  );
  assertRunners(cwd, 'pnpm', ['build']);
});

test('a directory named pnpm-lock.yaml does not select pnpm', (t) => {
  const cwd = createProject(t, scripts);
  mkdirSync(join(cwd, 'pnpm-lock.yaml'));
  const result = runCli(cwd, answer);
  assert.equal(result.status, 0, result.stderr);
  assertRunners(cwd, 'npm', ['build']);
});

test(
  'npm lockfile directories do not conflict with a pnpm lock',
  pnpmOptions,
  (t) => {
    const cwd = createProject(t, scripts);
    mkdirSync(join(cwd, 'package-lock.json'));
    mkdirSync(join(cwd, 'npm-shrinkwrap.json'));
    writeFileSync(join(cwd, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n");
    const result = runCli(cwd, answer);
    assert.equal(result.status, 0, result.stderr);
    assertRunners(cwd, 'pnpm', ['build']);
  },
);

test('conflicting lockfiles stop execution before a task starts', (t) => {
  const cwd = createProject(t, scripts);
  for (const file of ['pnpm-lock.yaml', 'package-lock.json']) {
    writeFileSync(join(cwd, file), '');
  }
  const result = runCli(cwd, answer);
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /package-lock.json.*pnpm-lock.yaml.*packageManager/,
  );
  assert.doesNotMatch(result.stdout, /running selected scripts/);
  assert.equal(existsSync(join(cwd, 'tasks.log')), false);
});

test('missing pnpm fails without calling npm', (t) => {
  const cwd = createProject(t, scripts, { packageManager: 'pnpm@11.25.0' });
  const env = cliEnv();
  for (const key of Object.keys(env)) {
    if (key.toLowerCase() === 'path') delete env[key];
  }
  env.PATH = cwd;
  writeCommand(cwd, 'npm', 'echo ran > fallback.log');
  const result = runCli(cwd, answer, { env });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pnpm.*PATH/);
  assert.equal(existsSync(join(cwd, 'fallback.log')), false);
  assert.equal(existsSync(join(cwd, 'tasks.log')), false);
});

for (const folder of ['member', 'excluded']) {
  test(`direct launch ignores ancestor markers for ${folder}`, (t) => {
    const cwd = join(createWorkspace(t), 'packages', folder);
    writeProject(cwd, scripts);
    const result = runCli(cwd, answer);
    assert.equal(result.status, 0, result.stderr);
    assertRunners(cwd, 'npm', ['build']);
  });
}

test(
  'pnpm exec in a workspace member runs only local scripts',
  pnpmOptions,
  (t) => {
    const cwd = join(createWorkspace(t), 'packages', 'member');
    writeProject(cwd, scripts);
    const result = runCli(cwd, answer, { manager: 'pnpm', exec: true });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8')),
      ['build'],
    );
    assertRunners(cwd, 'pnpm', ['build']);
  },
);

test('a local npm pin overrides a workspace and a stale pnpm lock', (t) => {
  const cwd = join(createWorkspace(t), 'packages', 'pinned');
  writeProject(cwd, scripts, { packageManager: 'npm@11.21.3' });
  writeFileSync(join(cwd, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n");
  const result = runCli(cwd, answer);
  assert.equal(result.status, 0, result.stderr);
  assertRunners(cwd, 'npm', ['build']);
});
