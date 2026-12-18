const { spawnSync } = require('node:child_process');

const cli = require.resolve('../cli.js');

function runCli(cwd) {
  const result = spawnSync(process.execPath, [cli], {
    cwd,
    encoding: 'utf8',
    timeout: 10000,
    killSignal: 'SIGKILL'
  });

  if (result.error) throw result.error;
  if (result.signal) throw new Error(`CLI terminated by ${result.signal}`);
  return result;
}

module.exports = { runCli };
