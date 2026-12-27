# 💻🏃‍♂️ select-run

[![npm version](https://badge.fury.io/js/select-run.svg)](https://badge.fury.io/js/select-run)
[![CI](https://github.com/Alek-S/select-run/actions/workflows/ci.yml/badge.svg?branch=master&event=push)](https://github.com/Alek-S/select-run/actions/workflows/ci.yml)
[![Passing tests](https://img.shields.io/endpoint?url=https%3A%2F%2Falek-s.github.io%2Fselect-run%2Ftests.json)](https://github.com/Alek-S/select-run/actions/workflows/ci.yml)
[![Line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Falek-s.github.io%2Fselect-run%2Fcoverage.json)](https://alek-s.github.io/select-run/)

A CLI tool to interactively select one or more `package.json` scripts and run them with npm or pnpm.

![example](./demo/demo.gif)

## Purpose

If you have multiple linters, formatters or tests scripts that you want to run together with limited typing. Alternatively if you want to run server in dev or watch mode but don't remember the exact command, can just use fuzzy search to quickly find and run it.

## Installation

Install globally with either package manager.

- npm — `npm i -g select-run`
- pnpm — `pnpm add -g select-run`

Make sure the package manager your project uses is on your `PATH`. You can install `select-run` with npm and still run scripts with pnpm, or vice versa.

## Usage

Once installed globally, run `select-run` from same directory that `package.json` is located.

Run `select-run [filter]` to pre-filter the script picker. For help, run
`select-run --help` (also `-h` or `-help`). To show the installed version,
run `select-run --version` (also `-v`). Both options work from any directory.

Use arrow keys to navigate up and down the list and `<space>` to select a script. Likewise start typing anytime to filter list down in a real-time search. When all desired script have been selected, press `<return>` to submit selections and begin running the scripts.

If `scripts` is missing or empty, `select-run` prints a message and exits successfully. If `package.json` is missing, unreadable or invalid, it exits with status 1 before opening the picker. The `scripts` field must be an object and every command must be a non-blank string. A single invalid command blocks all scripts because the package manager may run it as a pre- or post-script hook.

### Choosing a package manager

After you submit a selection, `select-run` uses the first matching rule below.

1. Keep the executable supplied by the launching package manager (`npm_execpath`). For `npm exec` or `pnpm exec` without that path, use the manager identified by the command and user agent together.
2. Read the local `packageManager` field, for example `"packageManager": "pnpm@12.30.1"`. If the declaration is malformed, continue to the next rule. A valid pin for an unsupported manager retains the npm default.
3. Honor a single required npm or pnpm entry in `devEngines.packageManager` with `onFail` omitted or set to `error`. Advisory entries and lists of alternatives do not select a manager.
4. Use pnpm for `pnpm-lock.yaml` and npm for `package-lock.json` or `npm-shrinkwrap.json`. If both families are present, execution stops. Set `packageManager` or launch through the intended manager to resolve the conflict.
5. Default to npm.

Only the current directory is checked. In a workspace member with no local markers, use `pnpm exec select-run` or run a script containing `select-run` through `pnpm run`. The picker lists only that member’s scripts.

Scripts run in selection order and stop on the first failure. If the chosen manager is missing, check your `PATH`. No other manager is tried. Each manager controls its own lifecycle hooks and version checks. Depending on project settings, [pnpm may install dependencies before running a script](https://pnpm.io/settings/build#verifydepsbeforerun).

Inspired by [hawkins/interactive-scripts](https://github.com/hawkins/interactive-scripts)

## Testing

Run `nvm use` to select the Node.js version in [`.nvmrc`](.nvmrc), then run `npm ci` from the repository root.

For full integration coverage, put pnpm on your `PATH` before running the tests. CI requires pnpm 12.30.1 on Linux, macOS and Windows and also checks 11.29.1 on Linux. Without pnpm, local runs explicitly skip only the cases that need a real pnpm executable. Keep using npm for repository commands.

Before opening a pull request, run `npm run check`. It checks formatting, runs ESLint and then runs both test suites, stopping at the first failure.

- `npm run format:check` checks JavaScript, JSON and YAML with Prettier. It skips Markdown and `package-lock.json`.
- `npm run format` formats the same JavaScript, JSON and YAML files in place.
- `npm run lint` checks JavaScript with ESLint.
- `npm run lint:fix` writes automatic fixes. Review the diff and resolve any remaining errors manually.

### Test commands

- `npm test` runs unit tests first and integration tests if they pass.
- `npm run test:unit` runs the isolated CLI tests.
- `npm run test:integration` runs real npm and pnpm scripts in temporary projects. Most tests supply prompt answers. The picker test sends keystrokes to the CLI to verify selection after filtering.
- `npm run test:watch` reruns unit tests as you edit the CLI or tests.
- `npm run test:coverage` checks combined coverage and writes the HTML report to `coverage/index.html`.
