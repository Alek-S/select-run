const assert = require('node:assert/strict');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runCli } = require('../../test-support/cli.cjs');
const {
  createProject,
  createWorkspace,
  writeProject,
} = require('../../test-support/project.cjs');

for (const [state, reason, sibling] of [
  ['missing', 'File not found:'],
  ['malformed', 'Invalid JSON in'],
  ['missing beside package.json.js', 'File not found:', true],
]) {
  test(`reports package.json as ${state} before prompting`, (t) => {
    const cwd = createProject(t);
    const file = join(cwd, 'package.json');
    if (state === 'malformed') writeFileSync(file, '{');
    if (sibling) writeFileSync(`${file}.js`, 'module.exports = {};');

    const { status, stderr, stdout } = runCli(cwd);
    assert.equal(status, 1, stderr);
    assert.equal(stderr.trim(), `Error! ${reason} ${file}`);
    assert.equal(stdout, '');
  });
}

test('reads a UTF-8 manifest with a leading BOM', (t) => {
  const cwd = createProject(t);
  writeFileSync(
    join(cwd, 'package.json'),
    '\uFEFF{"scripts":{"build":"node -v"}}',
  );
  const { status, stderr } = runCli(cwd, { selectedScripts: [] });
  assert.equal(status, 0, stderr);
  assert.deepEqual(
    JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8')),
    ['build'],
  );
});

test('discovers only the scripts in each working directory', (t) => {
  for (const scripts of [
    { build: 'node -v' },
    { lint: 'node -v', 'test:unit': 'node -v' },
  ]) {
    const cwd = createProject(t, scripts);
    const { status, stdout, stderr } = runCli(cwd, { selectedScripts: [] });
    assert.equal(status, 0, stderr);
    assert.ok(stdout.includes(join(cwd, 'package.json')), stdout);
    const choices = JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8'));
    assert.deepEqual(choices, Object.keys(scripts));
  }
});

test('reports a rejected prompt without starting scripts', (t) => {
  const cwd = createProject(t, { build: 'node record.cjs' });
  const { status, stdout, stderr } = runCli(cwd, { reject: true });
  assert.equal(status, 1);
  assert.match(stderr, /inquirer interview failed.*prompt unavailable/s);
  assert.doesNotMatch(stdout, /running selected scripts/);
  assert.equal(existsSync(join(cwd, 'tasks.log')), false);
});

test('a missing scripts field fails before prompting', (t) => {
  const cwd = createProject(t);
  writeFileSync(join(cwd, 'package.json'), '{}');

  const { status, stderr } = runCli(cwd, { selectedScripts: [] });
  assert.equal(status, 1);
  assert.ok(stderr.trim());
  assert.equal(existsSync(join(cwd, 'choices.json')), false);
});

test('an empty scripts object offers no choices', (t) => {
  const cwd = createProject(t, {});
  const { status, stderr, stdout } = runCli(cwd, { selectedScripts: [] });
  assert.equal(status, 0, stderr);
  assert.deepEqual(
    JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8')),
    [],
  );
  assert.match(stdout, /nothing selected/);
  assert.equal(existsSync(join(cwd, 'tasks.log')), false);
});

test('workspace members only offer local scripts', (t) => {
  const cwd = join(createWorkspace(t), 'packages', 'member');
  writeProject(cwd, { local: 'node record.cjs' });
  const { status, stderr } = runCli(cwd, { selectedScripts: [] });
  assert.equal(status, 0, stderr);
  assert.deepEqual(
    JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8')),
    ['local'],
  );
});
