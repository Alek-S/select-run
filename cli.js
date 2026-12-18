#!/usr/bin/env node

/**
 * @author Alek Shnayder
 * See LICENSE file in root directory for full license.
 */
"use strict"

const chalk = require('chalk');
const fuzzy = require('fuzzy')
const path = require('path');
const checkboxPlus = require('inquirer-checkbox-plus-plus').default;
const npmRunAll = require("npm-run-all");
let args;

const packageJsonPath = path.join(process.cwd(), 'package.json');

if(process.argv.length > 2){
	args = process.argv.slice(2)[0];
	console.log(chalk.yellow('Pre-filtered on:'), args);
}

let packageJson;
try{
	packageJson = require(packageJsonPath);
}
catch(error) {
	// no package.json found
	errorMsg('package.json could not be read, you in the right directory?')
}

console.log(chalk.gray(`path: ${packageJsonPath}\n`) );

userInterview();

async function userInterview() {
	if (!packageJson?.scripts || typeof packageJson.scripts !== 'object' || Array.isArray(packageJson.scripts)) {
		return errorMsg('package.json must contain a scripts object');
	}
	const scripts = Object.keys(packageJson.scripts);
	let selectedScripts;
	try {
		selectedScripts = await checkboxPlus({
			message: 'Select scripts',
			pageSize: 15,
			searchable: true,
			default: args ? [args] : [],
			source: async (_, input) => fuzzy.filter(input || args || '', scripts)
				.map(match => match.original)
		});
	} catch (err) {
		if (err?.name === 'ExitPromptError') return process.exit(0);
		return errorMsg(`inquirer interview failed, \n${err}`);
	}
	runSelected({ selectedScripts });
}

/**
 * @function runSelected
 * run the npm scripts that were selected
 * @param {string[]} selectedScripts - keys of package.json scripts
 */
function runSelected({selectedScripts}) {
	if( selectedScripts && selectedScripts.length > 0 ) {
		console.log(`\n[ ${chalk.green('running selected scripts')} ]`)
		npmRunAll(selectedScripts, {
			stdout: process.stdout,
			stderr: process.stderr
			}).catch((err) => {
			errorMsg(`run-all failed, \n${err}`)
			});
	} else {
		console.log(chalk.gray('nothing selected'));
		process.exit(0);
	}
}



/**
 * @function errorMsg
 * give user error messages
 * @param {string} msg - message to be logged out
 * @param {boolean} exit - if should exit after message, default true
 */
function errorMsg (msg, exit = true) {
	console.error(chalk.red(`Error! ${msg}`));
	exit && process.exit(1);
}
