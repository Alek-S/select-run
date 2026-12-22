const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { loadCli } = require('../../test-support/unit-cli.cjs');

const file = resolve('sample project', 'package.json');

function assertNoActivity(cli) {
  assert.equal(cli.question, undefined);
  assert.deepEqual(cli.lookups, []);
  assert.deepEqual(cli.runs, []);
}

test('reports an unreadable manifest before prompting', async () => {
  const cli = loadCli([], { readError: { code: 'EACCES' } });
  assert.equal(await cli.done, 1);
  assert.deepEqual(cli.errors, [`Error! Cannot read ${file} (EACCES)`]);
  assertNoActivity(cli);
});
