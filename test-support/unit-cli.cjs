const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filename = require.resolve('../cli.js');
const source = readFileSync(filename, 'utf8');

// The CLI starts on load. Give each test its own process and in-memory project.
function loadCli(
  args = [],
  {
    runnerError,
    readError = null,
    env = {},
    manifest = {},
    files = [],
    readsManifest = true,
  } = {},
) {
  const cwd = path.resolve('sample project');
  const scripts = {
    build: 'build command',
    lint: 'lint command',
    'test:unit': 'test command',
  };
  const answer = Promise.withResolvers();
  // cli.js doesn't return its promise. Wait for a successful run or an exit.
  const done = Promise.withResolvers();
  const runs = [];
  const reads = [];
  const lookups = [];
  const registeredPrompts = [];
  const logs = [];
  const errors = [];
  const stdout = {};
  const stderr = {};
  let question;

  const modules = {
    'node:fs': {
      readFileSync(file, encoding) {
        reads.push([file, encoding]);
        if (readError) throw readError;
        return JSON.stringify({ scripts, ...manifest });
      },
      statSync(file) {
        lookups.push(file);
        if (files.includes(path.relative(cwd, file)))
          return { isFile: () => true };
      },
    },
    chalk: require('chalk'),
    fuzzy: require('fuzzy'),
    path,
    inquirer: {
      registerPrompt(name) {
        registeredPrompts.push(name);
      },
      prompt(options) {
        question = options;
        return answer.promise;
      },
    },
    'inquirer-checkbox-plus-prompt': {},
    './package.json': require('../package.json'),
    'npm-run-all': async (names, options) => {
      runs.push({ names, options });
      if (runnerError) throw runnerError;
      done.resolve('ran');
    },
  };

  vm.runInNewContext(
    source,
    {
      require: (name) => modules[name],
      process: {
        env,
        argv: ['node', filename, ...args],
        cwd: () => cwd,
        stdout,
        stderr,
        exit: done.resolve,
      },
      console: {
        log: (...args) => logs.push(args.join(' ')),
        error: (...args) => errors.push(args.join(' ')),
      },
    },
    { filename },
  );

  // Assert outside the VM so the CLI's read error handler cannot catch failures.
  assert.deepEqual(
    reads,
    readsManifest ? [[path.join(cwd, 'package.json'), 'utf8']] : [],
  );

  return {
    registeredPrompts,
    question,
    answer,
    done: done.promise,
    runs,
    lookups,
    logs,
    errors,
    stdout,
    stderr,
  };
}

module.exports = { loadCli };
