const { appendFileSync } = require('node:fs');

const task = process.env.npm_lifecycle_event;
appendFileSync(
  'runners.log',
  JSON.stringify({ task, executable: process.env.npm_execpath }) + '\n',
);
appendFileSync('tasks.log', `start ${task}\n`);
console.log(`stdout:${task}`);
console.error(`stderr:${task}`);
process.exitCode = Number(process.argv[2] || 0);

// Keep the first task open long enough for accidental parallel execution to show up.
setTimeout(
  () => appendFileSync('tasks.log', `end ${task}\n`),
  Number(process.argv[3] || 0),
);
