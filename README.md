# 💻🏃‍♂️ select-run

[![npm version](https://badge.fury.io/js/select-run.svg)](https://badge.fury.io/js/select-run)
[![CI](https://github.com/Alek-S/select-run/actions/workflows/ci.yml/badge.svg?branch=master&event=push)](https://github.com/Alek-S/select-run/actions/workflows/ci.yml)
[![Passing tests](https://img.shields.io/endpoint?url=https%3A%2F%2Falek-s.github.io%2Fselect-run%2Ftests.json)](https://github.com/Alek-S/select-run/actions/workflows/ci.yml)
[![Line coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Falek-s.github.io%2Fselect-run%2Fcoverage.json)](https://alek-s.github.io/select-run/)

A CLI tool to interactively select one or many `package.json` npm scripts to run.

![example](./demo/demo.gif)

## Purpose

If you have multiple linters, formatters or tests scripts that you want to run together with limited typing. Alternatively if you want to run server in dev or watch mode but don't remember the exact command, can just use fuzzy search to quickly find and run it.

## Installation

`npm i -g select-run`

## Usage

Once installed globally, run `select-run` from same directory that `package.json` is located.

Use arrow keys to navigate up and down the list and `<space>` to select a script. Likewise start typing anytime to filter list down in a real-time search. When all desired script have been selected, press `<return>` to submit selections and begin running the scripts.

Inspired by [hawkins/interactive-scripts](https://github.com/hawkins/interactive-scripts)

## Testing

Run `nvm use` to select the Node.js version in [`.nvmrc`](.nvmrc), then run `npm ci` from the repository root.

Before opening a pull request, run `npm run check`. It checks formatting, runs ESLint and then runs both test suites, stopping at the first failure.

- `npm run format:check` checks JavaScript, JSON and YAML with Prettier. It skips Markdown and `package-lock.json`.
- `npm run format` formats the same JavaScript, JSON and YAML files in place.
- `npm run lint` checks JavaScript with ESLint.
- `npm run lint:fix` writes automatic fixes. Review the diff and resolve any remaining errors manually.

### Test commands

- `npm test` runs unit tests first and integration tests if they pass.
- `npm run test:unit` runs the isolated CLI tests.
- `npm run test:integration` runs real npm scripts in temporary projects. Most tests supply prompt answers. The picker test sends keystrokes to the CLI to verify selection after filtering.
- `npm run test:watch` reruns unit tests as you edit the CLI or tests.
- `npm run test:coverage` checks combined coverage and writes the HTML report to `coverage/index.html`.
