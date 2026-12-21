const { writeFileSync } = require('node:fs');
const inquirer = require('inquirer');

const { selectedScripts, reject } = JSON.parse(process.env.SELECT_RUN_PROMPT);

const { npm_execpath, npm_command, npm_config_user_agent } = process.env;
writeFileSync(
  'launch.json',
  JSON.stringify({ npm_execpath, npm_command, npm_config_user_agent }),
);

// Intercept only the call so Inquirer can still use prompt.registerPrompt.
inquirer.prompt = new Proxy(inquirer.prompt, {
  async apply(target, context, [question]) {
    writeFileSync('choices.json', JSON.stringify(question.choices));
    if (reject) throw new Error('prompt unavailable');
    return { selectedScripts };
  },
});
