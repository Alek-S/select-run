const {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function createProject(t, scripts, manifest = {}) {
  const cwd = mkdtempSync(join(realpathSync(tmpdir()), 'select-run project '));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  if (scripts) writeProject(cwd, scripts, manifest);
  return cwd;
}

function writeProject(cwd, scripts, manifest = {}) {
  mkdirSync(cwd, { recursive: true });
  // pnpm 12 can fetch metadata even for a matching pin. Keep fixtures offline.
  if (manifest.packageManager?.startsWith('pnpm@')) {
    writeFileSync(join(cwd, 'pnpm-workspace.yaml'), 'pmOnFail: ignore\n');
  }
  copyFileSync(require.resolve('./record.cjs'), join(cwd, 'record.cjs'));
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify({ name: 'fixture', ...manifest, scripts }),
  );
}

function createWorkspace(t) {
  const root = createProject(t, { parent: 'node record.cjs' });
  writeFileSync(
    join(root, 'pnpm-workspace.yaml'),
    "packages:\n  - 'packages/*'\n  - '!packages/excluded'\n",
  );
  writeFileSync(join(root, 'pnpm-lock.yaml'), "lockfileVersion: '9.0'\n");
  return root;
}

module.exports = { createProject, createWorkspace, writeProject };
