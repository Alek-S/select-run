const { appendFileSync } = require('node:fs');
const { compose } = require('node:stream');
const { spec } = require('node:test/reporters');

async function* countPassed(source) {
  for await (const event of source) {
    // Node also emits per-file summaries. Count only the final suite total.
    if (event.type === 'test:summary' && !event.data.file) {
      appendFileSync(
        'coverage/tmp/passed.txt',
        `${event.data.counts.passed}\n`,
      );
    }
    yield event;
  }
}

module.exports = compose(countPassed, new spec());
