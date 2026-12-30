const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { stripVTControlCharacters } = require('node:util');
const { loadCli } = require('../../test-support/unit-cli.cjs');

const file = resolve('sample project', 'package.json');

function assertNoActivity(cli) {
  assert.deepEqual(cli.registeredPrompts, []);
  assert.equal(cli.question, undefined);
  assert.deepEqual(cli.lookups, []);
  assert.deepEqual(cli.runs, []);
}

test('reports an unreadable manifest before prompting', async () => {
  const cli = loadCli([], { readError: { code: 'EACCES' } });
  assert.equal(await cli.done, 1);
  assert.deepEqual(cli.errors.map(stripVTControlCharacters), [
    `Error! Cannot read ${file} (EACCES)`,
  ]);
  assertNoActivity(cli);
});

for (const scripts of [undefined, {}]) {
  test(`skips the picker with a filter and scripts set to ${JSON.stringify(scripts)}`, async () => {
    const cli = loadCli(['build'], { manifest: { scripts } });
    assert.equal(await cli.done, 0);
    assert.deepEqual(cli.logs, [`No scripts found in ${file}`]);
    assert.deepEqual(cli.errors, []);
    assertNoActivity(cli);
  });
}

for (const scripts of [null, [], 'bad', 42, false]) {
  test(`rejects scripts set to ${JSON.stringify(scripts)}`, async () => {
    const cli = loadCli([], { manifest: { scripts } });
    assert.equal(await cli.done, 1);
    assert.deepEqual(cli.errors.map(stripVTControlCharacters), [
      `Error! Expected "scripts" to be an object in ${file}`,
    ]);
    assertNoActivity(cli);
  });
}

for (const command of [42, null, { value: 'private' }, [], false]) {
  test(`rejects the first invalid command ${JSON.stringify(command)}`, async () => {
    const scripts = {
      ok: 'node -v',
      blank: '',
      'bad\nname': command,
      later: null,
    };
    const cli = loadCli(['ok'], { manifest: { scripts } });
    assert.equal(await cli.done, 1);
    assert.deepEqual(cli.errors.map(stripVTControlCharacters), [
      `Error! Expected script "bad\\nname" to be a string in ${file}`,
    ]);
    assertNoActivity(cli);
  });
}

for (const command of ['', ' \t\n']) {
  test(`keeps ${JSON.stringify(command)} selectable alongside a valid script`, async () => {
    const scripts = { build: 'node -v', placeholder: command };
    const cli = loadCli(['placeholder'], { manifest: { scripts } });
    assert.deepEqual(cli.errors, []);
    assert.deepEqual([...cli.question.choices], ['build', 'placeholder']);
    assert.deepEqual([...cli.question.default], ['placeholder']);
    assert.deepEqual(await cli.question.source({}, null), ['placeholder']);
    assert.deepEqual(await cli.question.source({}, 'bld'), ['build']);
    assert.deepEqual(await cli.question.source({}, 'plh'), ['placeholder']);
    cli.answer.resolve({ selectedScripts: ['placeholder'] });
    assert.equal(await cli.done, 'ran');
    assert.deepEqual(cli.runs[0].names, ['placeholder']);
  });
}

test('a blank command is not an empty scripts object', async () => {
  const cli = loadCli([], { manifest: { scripts: { build: '' } } });
  assert.deepEqual(cli.errors, []);
  assert.deepEqual([...cli.question.choices], ['build']);
  cli.answer.resolve({ selectedScripts: [] });
  assert.equal(await cli.done, 0);
  assert.deepEqual(cli.lookups, []);
  assert.deepEqual(cli.runs, []);
});
