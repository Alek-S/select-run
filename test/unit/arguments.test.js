const assert = require('node:assert/strict');
const { test } = require('node:test');
const { version } = require('../../package.json');
const { loadCli } = require('../../test-support/unit-cli.cjs');

for (const flag of ['-h', '--help', '-help', '-v', '--version']) {
  test(`${flag} works without a project manifest or an interactive prompt`, () => {
    const cli = loadCli([flag], {
      readError: { code: 'ENOENT' },
      readsManifest: false,
    });
    assert.deepEqual(cli.errors, []);
    assert.equal(cli.question, undefined);
    assert.deepEqual(cli.registeredPrompts, []);
    assert.deepEqual(cli.runs, []);
    if (flag === '-v' || flag === '--version') {
      assert.deepEqual(cli.logs, [version]);
    } else {
      const output = cli.logs.join('\n');
      assert.match(output, /Usage: select-run \[filter\]/);
      assert.match(output, /--help/);
      assert.match(output, /--version/);
    }
  });
}
