const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadCli } = require('../../test-support/unit-cli.cjs');

test('the searchable checkbox lists all script names in manifest order', async () => {
  const { question } = loadCli();
  assert.equal(question.type, 'checkbox-plus');
  assert.equal(question.name, 'selectedScripts');
  assert.equal(question.searchable, true);
  assert.deepEqual([...question.choices], ['build', 'lint', 'test:unit']);
  assert.deepEqual(await question.source({}, ''), [...question.choices]);
});

test('fuzzy search returns original script names, including namespaced scripts', async () => {
  const { question } = loadCli();
  assert.deepEqual(await question.source({}, 'bld'), ['build']);
  assert.deepEqual(await question.source({}, 't:u'), ['test:unit']);
  assert.deepEqual(await question.source({}, 'xyz'), []);
});

test('the first argument supplies the default and initial filter', async () => {
  const { question } = loadCli(['build', 'lint']);
  assert.deepEqual([...question.default], ['build']);
  assert.deepEqual(await question.source({}, null), ['build']);
});

test('typing overrides a partial argument and clearing restores it', async () => {
  const { question } = loadCli(['lin']);
  assert.deepEqual([...question.default], ['lin']);
  assert.deepEqual(await question.source({}, null), ['lint']);
  assert.deepEqual(await question.source({}, 'bld'), ['build']);
  assert.deepEqual(await question.source({}, ''), ['lint']);
});
