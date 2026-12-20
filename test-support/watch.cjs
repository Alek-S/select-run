const { spawnSync } = require('node:child_process');

// The VM reads cli.js directly, and Node won't combine --watch-path with --test.
const result = spawnSync(process.execPath, ['--run', 'test:unit'], {
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
