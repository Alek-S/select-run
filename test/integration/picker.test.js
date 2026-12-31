const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { stripVTControlCharacters } = require('node:util');
const { cliEnv } = require('../../test-support/cli.cjs');
const { createProject } = require('../../test-support/project.cjs');
const { managers, assertRunners } = require('../../test-support/managers.cjs');

for (const command of ['', '   ']) {
  test(`preselects a script with command ${JSON.stringify(command)} and lets Space clear it`, (t) => {
    const cwd = createProject(t, {
      build: 'node record.cjs',
      placeholder: command,
    });
    const result = spawnSync(
      process.execPath,
      [require.resolve('../../cli.js'), 'placeholder'],
      {
        cwd,
        env: cliEnv(),
        input: ' \r',
        encoding: 'utf8',
        timeout: 10000,
        killSignal: 'SIGKILL',
      },
    );
    if (result.error) throw result.error;
    const output = stripVTControlCharacters(result.stdout);
    assert.equal(result.status, 0, result.stderr || output);
    // The picker uses ASCII radio buttons on Windows.
    assert.match(output, /(?:◉|\(\*\)) placeholder.*(?:◯|\( \)) placeholder/s);
    assert.match(output, /nothing selected/);
    assert.doesNotMatch(output, /running selected scripts/);
    assert.equal(existsSync(join(cwd, 'tasks.log')), false);
  });
}

for (const { name, manifest, options } of managers) {
  test(
    `${name}: filtering after moving down makes the sole match selectable`,
    options,
    async (t) => {
      const cwd = createProject(
        t,
        {
          ping: 'node record.cjs',
          pong: 'node record.cjs',
        },
        manifest,
      );
      // Exercise the real prompt instead of preloading the scripted answers.
      const child = spawn(process.execPath, [require.resolve('../../cli.js')], {
        cwd,
        env: cliEnv(),
        timeout: 10000,
        killSignal: 'SIGKILL',
      });

      let stderr = '';
      child.stderr.on('data', (chunk) => {
        stderr += chunk;
      });

      // Wait for each render so Space cannot race the asynchronous search.
      let output = '';
      let filtering = false;
      child.stdout.setEncoding('utf8').on('data', (chunk) => {
        output += chunk;
        if (!filtering && output.includes('pong')) {
          filtering = true;
          child.stdin.write('\x1b[Bpin'); // Down, then narrow the list to ping.
        } else if (
          !child.stdin.writableEnded &&
          /filter:\s*pin\r?\n.*ping/.test(stripVTControlCharacters(output))
        ) {
          child.stdin.end(' \r');
        }
      });

      const [status] = await once(child, 'close');
      assert.equal(status, 0, stderr || output);
      const log = join(cwd, 'tasks.log');
      assert.ok(
        existsSync(log),
        'Expected the filtered script "ping" to run after selection',
      );
      assert.equal(readFileSync(log, 'utf8'), 'start ping\nend ping\n');
      assertRunners(cwd, name, ['ping']);
    },
  );
}
