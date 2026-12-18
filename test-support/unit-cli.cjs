const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filename = require.resolve('../cli.js');
const source = readFileSync(filename, 'utf8');

// The CLI starts on load. Give each test its own process and in-memory project.
function loadCli(args = []) {
  const cwd = path.resolve('sample project');
  const scripts = { build: 'build command', lint: 'lint command', 'test:unit': 'test command' };
  const answer = Promise.withResolvers();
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
      }
    },
    'inquirer-checkbox-plus-prompt': {},
    'npm-run-all': async () => {}
  };

  vm.runInNewContext(source, {
    require: name => modules[name],
    process: { argv: ['node', filename, ...args], cwd: () => cwd, exit() {} },
    console: { log() {}, error() {} }
  }, { filename });

  return { question, answer };
}

module.exports = { loadCli };
