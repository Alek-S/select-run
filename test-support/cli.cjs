const { spawnSync } = require('node:child_process');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const cli = require.resolve('../cli.js');
const preload = require.resolve('./prompt.cjs');

function cliEnv() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^npm_(execpath|command|config_user_agent)$/i.test(key))
      delete env[key];
  }
  return env;
}

function runCli(cwd, prompt, { manager, exec = false, env = cliEnv() } = {}) {
  let args = prompt ? ['--require', preload, cli] : [cli];
  if (manager) {
    // Keep absolute paths out of the fixture's shell command.
    writeFileSync(
      join(cwd, 'pick.cjs'),
      `require(${JSON.stringify(preload)}); require(${JSON.stringify(cli)});`,
    );
    args = exec ? ['exec', 'node', 'pick.cjs'] : ['run', 'pick'];
  }
  let command = manager || process.execPath;
  if (manager && process.platform === 'win32') {
    args = ['/d', '/c', [manager, ...args].join(' ')];
    command = 'cmd.exe';
  }
  const result = spawnSync(command, args, {
    cwd,
    env: { ...env, SELECT_RUN_PROMPT: JSON.stringify(prompt) },
    encoding: 'utf8',
    timeout: 10000,
    killSignal: 'SIGKILL',
  });

  if (result.error) throw result.error;
  if (result.signal) throw new Error(`CLI terminated by ${result.signal}`);
  return result;
}

module.exports = { cliEnv, runCli };
