# Repository guidelines

## Commit messages

- Follow the [Conventional Commits specification](https://www.conventionalcommits.org/).
- Start the subject with one of these prefixes followed by a space:
  - `feat:`, `fix:`, `refactor:`, `test:`, `style:`
  - `chore:`, `perf:`, `docs:`, `wip:`, `deploy:`
- Write a short description in the imperative mood. Omit unnecessary details.
- Limit the entire subject line to 80 characters, including the prefix and space.

### Examples

- `feat: add searchable script selection`
- `fix: preserve selected scripts when filtering`
- `chore: refresh dependencies and regenerate the lockfile`
- `test: verify script execution order`
- `refactor: simplify prompt initialization`

## Release notes

- Use the version tag alone as the GitHub release title (e.g. `v1.1.4`). Follow the [published releases](https://github.com/Alek-S/select-run/releases).
- Group changes under bold Markdown headings in this order: **Features**, **Fixes**, **Chores**, **Docs**, **Tests**.
- Include only changes with an associated pull request. Omit any heading with no qualifying PRs, and keep the heading even for a single entry.
- Put each heading on its own line. Write one short bullet per change and end it with the PR number in brackets (e.g. `[#13]`).
- Wrap code identifiers and version numbers in backticks. For dependency updates, name the package and include both the old and new versions.

### Example

**Fixes**
* Bump ansi-regex from `3.0.0` to `3.0.1` [#13]

## Package managers

- Use npm for repository dependencies and development commands. Maintain `package-lock.json`.
- Preserve script execution behavior across npm and pnpm. Run pnpm commands in temporary fixture projects to avoid changing the repository’s npm-installed dependencies.

## Linting and formatting

- During development, run `npm run lint` to check JavaScript with ESLint and `npm run format:check` to check formatting with Prettier.
- Prettier covers JavaScript, JSON and YAML. Keep Markdown and `package-lock.json` excluded.
- Use `npm run lint:fix` and `npm run format` for automatic fixes. Review the diff and resolve remaining errors manually. Never disable rules just to make checks pass.

## Testing

- Use Node’s built-in test runner (`node:test`) and `node:assert/strict`.
- Follow existing test patterns. Justify new testing dependencies or abstractions.
- Add or update tests for new features and behavior changes. Include a regression test for each bug fix when practical.
- Assert observable outcomes. Never weaken assertions or coverage thresholds to make a change pass.

### Unit tests

- Place tests in `test/unit/`. Use `loadCli()` from `test-support/unit-cli.cjs` to isolate the CLI and mock prompts and script execution.
- Cover filtering, argument handling, selection and errors.
- Keep tests deterministic. Avoid real project files, network calls and child processes.

### Integration tests

- Place tests in `test/integration/`. Create temporary projects with `createProject()` from `test-support/project.cjs`.
- Use `runCli()` from `test-support/cli.cjs` for scripted prompt responses and real npm and pnpm execution. For keyboard behavior, follow `test/integration/picker.test.js` and drive the real prompt through stdin.
- Use `managers` and `assertRunners()` from `test-support/managers.cjs` to verify which executable runs each script. Cover both direct and package-manager launches when testing detection.
- Verify exit codes, stdout, stderr, execution order and failure behavior.
- Keep fixtures and commands portable across Linux, macOS and Windows.

### Verification

- Run `npm run test:unit` or `npm run test:integration` for focused feedback during development.
- Run `npm run check` before completing implementation work. It checks formatting, runs ESLint and then runs both test suites.
- For application behavior changes, also run `npm run test:coverage`.
- When changing detection or execution, verify both npm and pnpm. Report any pnpm tests skipped locally because pnpm is unavailable. CI must run both managers.
- When changing prompts, manually verify filtering, selection and submission in a real terminal, including narrowing the list after moving the cursor.
- Fix failures introduced by your changes before considering the work complete.
