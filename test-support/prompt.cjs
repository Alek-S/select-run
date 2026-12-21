const { writeFileSync } = require('node:fs');
const inquirer = require('inquirer');

const { selectedScripts, reject } = JSON.parse(process.env.SELECT_RUN_PROMPT);

// Intercept only the call so Inquirer can still use prompt.registerPrompt.
inquirer.prompt = new Proxy(inquirer.prompt, {
  async apply(target, context, [question]) {
    writeFileSync('choices.json', JSON.stringify(question.choices));
    if (reject) throw new Error('prompt unavailable');
    return { selectedScripts };
  },
});
