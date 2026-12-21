const assert = require('node:assert/strict');
const { describe, test } = require('node:test');
const { loadCli } = require('../../test-support/unit-cli.cjs');

describe('script selection', { timeout: 1000 }, () => {
  for (const [label, selectedScripts] of [
    ['empty', []],
    ['undefined', undefined],
  ]) {
    test(`${label} selection exits successfully without running scripts`, async () => {
      const cli = loadCli();
      cli.answer.resolve({ selectedScripts });

      assert.equal(await cli.done, 0);
      assert.equal(cli.runs.length, 0);
      assert.deepEqual(cli.lookups, []);
      assert.match(cli.logs.at(-1), /nothing selected/);
    });
  }

  for (const names of [['build'], ['lint', 'build']]) {
    test(`forwards ${names.join(' then ')} and both output streams`, async () => {
      const cli = loadCli();
      cli.answer.resolve({ selectedScripts: [...names] });

      assert.equal(await cli.done, 'ran');
      assert.equal(cli.runs.length, 1);
      const [run] = cli.runs;
      assert.deepEqual(run.names, names);
      assert.equal(run.options.stdout, cli.stdout);
      assert.equal(run.options.stderr, cli.stderr);
    });
  }

  test('prompt rejection reports the error and skips execution', async () => {
    const cli = loadCli();
    cli.answer.reject(new Error('prompt unavailable'));

    assert.equal(await cli.done, 1);
    assert.equal(cli.runs.length, 0);
    assert.deepEqual(cli.lookups, []);
    assert.match(
      cli.errors[0],
      /inquirer interview failed.*prompt unavailable/s,
    );
  });

  test('runner rejection reports the script error and exits with failure', async () => {
    const cli = loadCli([], { runnerError: new Error('build failed') });
    cli.answer.resolve({ selectedScripts: ['build'] });

    assert.equal(await cli.done, 1);
    assert.equal(cli.runs.length, 1);
    assert.match(cli.errors[0], /run-all failed.*build failed/s);
  });
});
