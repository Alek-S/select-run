const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadCli } = require('../../test-support/unit-cli.cjs');

test('the searchable checkbox lists all script names in manifest order', async () => {
  const { question, registeredPrompts } = loadCli();
  assert.deepEqual(registeredPrompts, ['checkbox-plus']);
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

test('fuzzy search returns every matching script', async () => {
  const { question } = loadCli();
  const matches = await question.source({}, 'nt');
  assert.deepEqual(matches.sort(), ['lint', 'test:unit']);
});

test('search ignores case and preserves the original name', async () => {
  const { question } = loadCli();
  assert.deepEqual(await question.source({}, 'BuILD'), ['build']);
});

test('without an argument no script is selected by default', () => {
  const { question } = loadCli();
  assert.equal(
    question.default.some((name) => question.choices.includes(name)),
    false,
  );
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
