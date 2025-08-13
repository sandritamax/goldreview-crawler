const AWS = require('aws-sdk');
const { config } = require('../../common/config/config');

/**
 * @deprecated
 */
class SQSQueueGateway  {
    static #instance;
    #sqs
    #queueParser;
    #queueOrchestrator;

    constructor(configuration) {
        AWS.config.update({region: configuration.aws.region});
        this.#queueParser = configuration.aws.sqs.parser
        this.#queueOrchestrator = configuration.aws.sqs.orchestrator
        this.#sqs = new AWS.SQS({apiVersion: '2012-11-05'});
    }
    static async getInstance() {
        if (!SQSQueueGateway.#instance) {
            const configuration = await config();
            SQSQueueGateway.#instance = new SQSQueueGateway(configuration);
        }
        return SQSQueueGateway.#instance;
    }

    async sendMessageToOrchestrator(message) {
        const params = {
            QueueUrl: this.#queueOrchestrator,
            MessageBody: JSON.stringify(message),
        };
        return this.#sqs.sendMessage(params).promise();
    }

    async sendMessageToParser(message) {
      const params = {
          QueueUrl: this.#queueParser,
          MessageBody: JSON.stringify(message),
      };
      return this.#sqs.sendMessage(params).promise();
  }
}

module.exports = SQSQueueGateway;
