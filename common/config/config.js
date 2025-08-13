const fs = require('fs');
const yaml = require('js-yaml');
const path = require('path');
const AWS = require('aws-sdk');
const join = path.join;
const readFileSync = fs.readFileSync;
const lambda = new AWS.Lambda();

let configuration;
let currentArn;

const config = async (context = null) => {
  if (configuration) {
    return configuration;
  }
  if (!context) {
    context = { invokedFunctionArn: currentArn };
  }

  let env = '';
  const rootPath = __dirname + '/environments';

  currentArn = context.invokedFunctionArn;
  console.log('Current ARN:', currentArn);

  const versionEnv = process.env.AWS_LAMBDA_FUNCTION_VERSION;
  console.log("versionEnv",versionEnv);
  if (versionEnv) {
    await lambda.listAliases({ FunctionName: process.env.AWS_LAMBDA_FUNCTION_NAME }, (err, data) => {
      if (err) {
        console.error('Error getting Lambda function information:', err);
        throw err;
      } else {
        data.Aliases.forEach(alias => {
          if (alias.AliasArn === currentArn) {
            env = '.' + alias.Name.toLowerCase();
          }
        });
        if (versionEnv === '$LATEST') {
          env = '.dev';
        }
      }
    }).promise();
  }

  const configFile = `env${env}.yml`;
  let file = readFileSync(join(`${rootPath}`, configFile), 'utf-8');

  // Replace environment variables
  file = file.replace(/\$\{([^}]+)}/g, (match, variable) => {
    return process.env[variable];
  });

  try {
    configuration = yaml.load(file);
    return configuration;
  } catch (e) {
    console.error(e);
  }
}

module.exports = {config};
