const { mkdtempSync, realpathSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function createProject(t) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'select-run project '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

module.exports = { createProject };
