const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runCli } = require('../../test-support/cli.cjs');
const { createProject } = require('../../test-support/project.cjs');

for (const state of ['missing', 'malformed']) {
  test(`reports a ${state} package.json before prompting`, t => {
    const cwd = createProject(t);
    if (state === 'malformed') writeFileSync(join(cwd, 'package.json'), '{');

    const { status, stderr, stdout } = runCli(cwd);
    assert.equal(status, 1, stderr);
    assert.match(stderr, /package\.json could not be read/);
    assert.doesNotMatch(stdout, /Select scripts/);
  });
}

test.todo('handle a manifest without a scripts field');
test.todo('handle an empty scripts object');
