const { mkdtempSync, realpathSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function createProject(t, scripts) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'select-run project '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  if (scripts) {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: 'fixture', scripts }));
  }
  return cwd;
}

module.exports = { createProject };
