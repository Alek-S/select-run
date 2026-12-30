const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test, describe } = require('node:test');
const { runCli } = require('../../test-support/cli.cjs');
const { createProject } = require('../../test-support/project.cjs');
const { managers, assertRunners } = require('../../test-support/managers.cjs');

for (const { name, manifest, options } of managers) {
  describe(name, options, () => {
    function runSelection(t, selectedScripts) {
      const cwd = createProject(
        t,
        {
          build: 'node record.cjs',
          lint: 'node record.cjs 0 200',
          fail: 'node record.cjs 7',
        },
        manifest,
      );
      const result = runCli(cwd, { selectedScripts });
      const log = join(cwd, 'tasks.log');
      const events = existsSync(log)
        ? readFileSync(log, 'utf8').trim().split('\n')
        : [];
      if (events.length) {
        const expected =
          selectedScripts[0] === 'fail' ? ['fail'] : selectedScripts;
        assertRunners(cwd, name, expected);
      }
      return { ...result, events };
    }

    test('empty selection exits successfully without executing tasks', (t) => {
      const { status, stdout, stderr, events } = runSelection(t, []);
      assert.equal(status, 0, stderr);
      assert.match(stdout, /nothing selected/);
      assert.deepEqual(events, []);
    });

    test('runs one script and forwards its stdout and stderr separately', (t) => {
      const { status, stdout, stderr, events } = runSelection(t, ['build']);
      assert.equal(status, 0, stderr);
      assert.match(stdout, /stdout:build/);
      assert.match(stderr, /stderr:build/);
      assert.deepEqual(events, ['start build', 'end build']);
    });

    test('runs a valid script alongside blank commands', (t) => {
      const cwd = createProject(
        t,
        { empty: '', build: 'node record.cjs', spaces: '   ' },
        manifest,
      );
      const { status, stdout, stderr } = runCli(cwd, {
        selectedScripts: ['build'],
      });
      assert.equal(status, 0, stderr);
      assert.match(stdout, /stdout:build/);
      assert.match(stderr, /stderr:build/);
      assert.equal(
        readFileSync(join(cwd, 'tasks.log'), 'utf8'),
        'start build\nend build\n',
      );
      assertRunners(cwd, name, ['build']);
    });

    test('runs only selected tasks sequentially in selection order', (t) => {
      const { status, stderr, events } = runSelection(t, ['lint', 'build']);
      assert.equal(status, 0, stderr);
      assert.deepEqual(events, [
        'start lint',
        'end lint',
        'start build',
        'end build',
      ]);
    });

    test('a failed script stops subsequent tasks and the CLI exits with status 1', (t) => {
      const { status, stderr, events } = runSelection(t, ['fail', 'build']);
      assert.equal(status, 1, stderr);
      assert.match(stderr, /run-all failed/);
      assert.deepEqual(events, ['start fail', 'end fail']);
    });

    test('runs namespaced scripts and native pre/post hooks', (t) => {
      const cwd = createProject(
        t,
        {
          'lint:js': 'node record.cjs',
          prebuild: 'node record.cjs',
          build: 'node record.cjs',
          postbuild: 'node record.cjs',
        },
        manifest,
      );
      const { status, stderr } = runCli(cwd, {
        selectedScripts: ['lint:js', 'build'],
      });
      assert.equal(status, 0, stderr);
      assertRunners(cwd, name, ['lint:js', 'prebuild', 'build', 'postbuild']);
    });
  });
}
