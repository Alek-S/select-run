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
- Use `runCli()` from `test-support/cli.cjs` for scripted prompt responses and real npm execution. For keyboard behavior, follow `test/integration/picker.test.js` and drive the real prompt through stdin.
- Verify exit codes, stdout, stderr, execution order and failure behavior.
- Keep fixtures and commands portable across Linux, macOS and Windows.

### Verification

- Run `npm run test:unit` or `npm run test:integration` for focused feedback during development.
- Run `npm test` before completing implementation work. For application behavior changes, run `npm run test:coverage`, which also runs both suites.
- When changing prompts, manually verify filtering, selection and submission in a real terminal, including narrowing the list after moving the cursor.
- Fix failures introduced by your changes before considering the work complete.
