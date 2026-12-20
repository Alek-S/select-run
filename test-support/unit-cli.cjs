const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filename = require.resolve('../cli.js');
const source = readFileSync(filename, 'utf8');

// The CLI starts on load. Give each test its own process and in-memory project.
function loadCli(args = [], { runnerError } = {}) {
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
  const logs = [];
  const errors = [];
  const stdout = {};
  const stderr = {};
  let question;

  const modules = {
    [path.join(cwd, 'package.json')]: { scripts },
    chalk: require('chalk'),
    fuzzy: require('fuzzy'),
    path,
    inquirer: {
      registerPrompt() {},
      prompt(options) {
        question = options;
        return answer.promise;
      },
    },
    'inquirer-checkbox-plus-prompt': {},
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

  return {
    question,
    answer,
    done: done.promise,
    runs,
    logs,
    errors,
    stdout,
    stderr,
  };
}

module.exports = { loadCli };
