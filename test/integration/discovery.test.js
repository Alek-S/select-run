const assert = require('node:assert/strict');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { stripVTControlCharacters } = require('node:util');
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
    assert.equal(
      stripVTControlCharacters(stderr).trim(),
      `Error! ${reason} ${file}`,
    );
    assert.equal(stdout, '');
  });
}

test('accepts a padded command in a manifest with a leading UTF-8 BOM', (t) => {
  const cwd = createProject(t);
  writeFileSync(
    join(cwd, 'package.json'),
    '\uFEFF{"scripts":{"build":"  node -v  "}}',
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

for (const [state, manifest] of [
  ['missing', '{}'],
  ['empty', '{"scripts":{}}'],
]) {
  test(`exits successfully before prompting when scripts is ${state}`, (t) => {
    const cwd = createProject(t);
    const file = join(cwd, 'package.json');
    writeFileSync(file, manifest);
    const { status, stderr, stdout } = runCli(cwd, { selectedScripts: [] });
    assert.equal(status, 0, stderr);
    assert.equal(stderr, '');
    assert.equal(stdout.trim(), `No scripts found in ${file}`);
    assert.equal(existsSync(join(cwd, 'choices.json')), false);
    assert.equal(existsSync(join(cwd, 'tasks.log')), false);
  });
}

for (const root of ['null', '[]', '42', '"text"', 'false']) {
  test(`rejects a manifest containing only ${root}`, (t) => {
    const cwd = createProject(t);
    const file = join(cwd, 'package.json');
    writeFileSync(file, root);
    const { status, stderr, stdout } = runCli(cwd);
    assert.equal(status, 1);
    assert.equal(
      stripVTControlCharacters(stderr).trim(),
      `Error! Expected a JSON object in ${file}`,
    );
    assert.equal(stdout, '');
  });
}

test('distinguishes null scripts from a missing field', (t) => {
  const cwd = createProject(t);
  const file = join(cwd, 'package.json');
  writeFileSync(file, '{"scripts":null}');
  const { status, stderr, stdout } = runCli(cwd, { selectedScripts: [] });
  assert.equal(status, 1);
  assert.equal(
    stripVTControlCharacters(stderr).trim(),
    `Error! Expected "scripts" to be an object in ${file}`,
  );
  assert.equal(stdout, '');
  assert.equal(existsSync(join(cwd, 'choices.json')), false);
});

for (const scripts of [
  { blank: '' },
  { ok: 'node record.cjs', blank: '   ' },
]) {
  test(`offers ${Object.keys(scripts).join(' and ')} in the picker`, (t) => {
    const cwd = createProject(t, scripts);
    const { status, stdout, stderr } = runCli(cwd, { selectedScripts: [] });
    assert.equal(status, 0, stderr);
    assert.equal(stderr, '');
    assert.match(stdout, /nothing selected/);
    const choices = JSON.parse(readFileSync(join(cwd, 'choices.json'), 'utf8'));
    assert.deepEqual(choices, Object.keys(scripts));
    assert.equal(existsSync(join(cwd, 'tasks.log')), false);
  });
}

for (const [name, command] of [
  ['preok', 42],
  ['postok', null],
]) {
  test(`rejects invalid ${name} before running a valid selection`, (t) => {
    const cwd = createProject(t, { ok: 'node record.cjs', [name]: command });
    const { status, stderr, stdout } = runCli(cwd, { selectedScripts: ['ok'] });
    assert.equal(status, 1);
    assert.equal(
      stripVTControlCharacters(stderr).trim(),
      `Error! Expected script "${name}" to be a string in ${join(cwd, 'package.json')}`,
    );
    assert.equal(stdout, '');
    assert.equal(existsSync(join(cwd, 'choices.json')), false);
    assert.equal(existsSync(join(cwd, 'tasks.log')), false);
  });
}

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
