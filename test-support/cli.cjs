const { spawnSync } = require('node:child_process');

const cli = require.resolve('../cli.js');

function runCli(cwd, prompt) {
  const args = prompt
    ? ['--require', require.resolve('./prompt.cjs'), cli]
    : [cli];
  const result = spawnSync(process.execPath, args, {
    cwd,
    env: { ...process.env, SELECT_RUN_PROMPT: JSON.stringify(prompt) },
    encoding: 'utf8',
    timeout: 10000,
    killSignal: 'SIGKILL',
  });

  if (result.error) throw result.error;
  if (result.signal) throw new Error(`CLI terminated by ${result.signal}`);
  return result;
}

module.exports = { runCli };
