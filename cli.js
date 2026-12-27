#!/usr/bin/env node

/**
 * @author Alek Shnayder
 * See LICENSE file in root directory for full license.
 */
'use strict';

const { readFileSync, statSync } = require('node:fs');
const chalk = require('chalk');
const fuzzy = require('fuzzy');
const path = require('path');
const inquirer = require('inquirer');
const npmRunAll = require('npm-run-all');
const args = process.argv[2];
const packageJsonPath = path.join(process.cwd(), 'package.json');
let packageJson;

start();

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function start() {
  switch (args) {
    case '-h':
    case '-help':
    case '--help':
      return console.log(
        'Usage: select-run [filter]\n\n' +
          'Interactively select and run package.json scripts with npm or pnpm.\n\n' +
          '  [filter]           Pre-filter the script picker\n' +
          '  -h, -help, --help  Show this help\n' +
          '  -v, --version      Show the installed version',
      );
    case '-v':
    case '--version':
      return console.log(require('./package.json').version);
  }

  let contents;
  try {
    contents = readFileSync(packageJsonPath, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT')
      return errorMsg(`File not found: ${packageJsonPath}`);
    return errorMsg(`Cannot read ${packageJsonPath} (${err.code})`);
  }

  try {
    packageJson = JSON.parse(contents.replace(/^\uFEFF/, ''));
  } catch {
    return errorMsg(`Invalid JSON in ${packageJsonPath}`);
  }

  if (!isObject(packageJson))
    return errorMsg(`Expected a JSON object in ${packageJsonPath}`);

  const { scripts = {} } = packageJson;
  if (!isObject(scripts))
    return errorMsg(`Expected "scripts" to be an object in ${packageJsonPath}`);

  const names = Object.keys(scripts);
  if (!names.length) {
    console.log(`No scripts found in ${packageJsonPath}`);
    return process.exit(0);
  }

  for (const name of names) {
    const command = scripts[name];
    if (typeof command !== 'string' || !command.trim()) {
      return errorMsg(
        `Expected script ${JSON.stringify(name)} to be a non-blank string in ${packageJsonPath}`,
      );
    }
  }

  if (args !== undefined) console.log(chalk.yellow('Pre-filtered on:'), args);
  console.log(chalk.gray(`path: ${packageJsonPath}\n`));

  inquirer.registerPrompt(
    'checkbox-plus',
    require('inquirer-checkbox-plus-prompt'),
  );
  userInterview(names);
}

/**
 * @function userInterview
 * start the user interview with checkbox multi-select
 */
function userInterview(names) {
  const interviewMessage =
    `Select scripts -- (Press ${chalk.cyan('<space>')} to select,` +
    ` ${chalk.cyan('<return>')} to complete)` +
    `\n${chalk.yellow('filter')}: `;

  inquirer
    .prompt({
      type: 'checkbox-plus',
      name: 'selectedScripts',
      message: interviewMessage,
      pageSize: 15,
      highlight: true,
      searchable: true,
      default: [args],
      source: (_answersSoFar, input) => {
        input = input || (args ? args : '');
        return new Promise((resolve) => {
          const fuzzyResult = fuzzy.filter(input, names);
          const data = fuzzyResult.map((element) => element.original);
          resolve(data);
        });
      },
      choices: names,
    })
    .then(runSelected)
    .catch((err) => errorMsg(`inquirer interview failed, \n${err}`));
}

function detectPackageManager() {
  const { npm_execpath, npm_command, npm_config_user_agent } = process.env;
  if (npm_execpath) return npm_execpath;

  // Some pnpm exec versions set the user agent without an executable.
  if (npm_command === 'exec') {
    const agent = /^(pnpm|npm)\/\S+/.exec(npm_config_user_agent);
    if (agent) return agent[1];
  }

  const { packageManager, devEngines } = packageJson;
  if (typeof packageManager === 'string') {
    // Allow short numeric pins, prereleases and Corepack integrity suffixes.
    const pin =
      /^([\w-]+)@\d+(?:\.\d+){0,2}(?:-[\da-z-]+(?:\.[\da-z-]+)*)?(?:\+[\da-z-]+(?:\.[\da-z-]+)*)?$/i.exec(
        packageManager,
      );
    if (pin) return pin[1] === 'pnpm' ? 'pnpm' : 'npm';
  }

  const policy = devEngines?.packageManager;
  const engine =
    Array.isArray(policy) && policy.length === 1 ? policy[0] : policy;
  if (
    (engine?.name === 'pnpm' || engine?.name === 'npm') &&
    (engine.onFail === undefined || engine.onFail === 'error') &&
    (engine.version === undefined ||
      (typeof engine.version === 'string' && engine.version.trim()))
  ) {
    return engine.name;
  }

  const hasFile = (name) =>
    statSync(path.join(process.cwd(), name), {
      throwIfNoEntry: false,
    })?.isFile();
  if (!hasFile('pnpm-lock.yaml')) return 'npm';

  const npmLock = ['package-lock.json', 'npm-shrinkwrap.json'].find(hasFile);
  if (npmLock) {
    throw new Error(
      `Found both ${npmLock} and pnpm-lock.yaml. Set packageManager in package.json or launch through npm or pnpm.`,
    );
  }
  return 'pnpm';
}

async function runSelected({ selectedScripts }) {
  if (!selectedScripts?.length) {
    console.log(chalk.gray('nothing selected'));
    return process.exit(0);
  }

  let npmPath;
  try {
    npmPath = detectPackageManager();
    console.log(`\n[ ${chalk.green('running selected scripts')} ]`);
    await npmRunAll(selectedScripts, {
      npmPath,
      stdout: process.stdout,
      stderr: process.stderr,
    });
  } catch (err) {
    if (!npmPath) return errorMsg(err.message);
    if (err.code === 'ENOENT' && err.path === npmPath) {
      return errorMsg(
        `Cannot find ${npmPath}. Check that it is installed and on PATH.`,
      );
    }
    errorMsg(`run-all failed, \n${err}`);
  }
}

/**
 * @function errorMsg
 * give user error messages
 * @param {string} msg - message to be logged out
 * @param {boolean} exit - if should exit after message, default true
 */
function errorMsg(msg, exit = true) {
  console.error(chalk.red(`Error! ${msg}`));
  exit && process.exit(1);
}
