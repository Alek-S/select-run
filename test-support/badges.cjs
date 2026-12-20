const { readFileSync, writeFileSync } = require('node:fs');
const { total } = require('../coverage/coverage-summary.json');

const counts = readFileSync('coverage/tmp/passed.txt', 'utf8')
  .trim()
  .split('\n')
  .map(Number);
if (
  counts.length !== 2 ||
  !counts.every((count) => Number.isInteger(count) && count > 0)
) {
  throw new Error(
    'Expected passing test counts from both unit and integration suites',
  );
}

function writeBadge(label, message) {
  const badge = { schemaVersion: 1, label, message, color: 'brightgreen' };
  writeFileSync(`coverage/${label}.json`, JSON.stringify(badge));
}

writeBadge('tests', `${counts[0] + counts[1]} passing`);
writeBadge('coverage', `${total.lines.pct}%`);
