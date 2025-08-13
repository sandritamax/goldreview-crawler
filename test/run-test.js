const { spawn } = require('child_process');
const { resolve } = require('path');

const test = process.argv[2];

if (!test) {
  console.error("Insert test name. For example: 'npm test viator'");
  process.exit(1);
}

let jestCommand = resolve('node_modules', '.bin', 'jest');
if (process.platform === 'win32') {
  jestCommand += '.cmd';
}

const args = [`test/crawler(/.*)?/${test}.test.js`];
const jestProcess = spawn(jestCommand, args, { stdio: 'inherit' });

jestProcess.on('error', (err) => {
  console.error(`Error executing command: ${err.message}`);
});