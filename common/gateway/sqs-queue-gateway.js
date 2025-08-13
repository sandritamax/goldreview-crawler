const AWS = require("aws-sdk");
const { config } = require("../config/config");
const { convertMinutesToSeconds } = require("../utils/utils");

/**
 * Represents a gateway for interacting with Amazon Simple Queue Service (SQS).
 * This class provides methods for sending messages to different SQS queues.
 *
 * @private {AWS.SQS} #sqs - AWS SQS Service instance.
 * @private {object} #queueUrls - An object with different queue URLs.
 */
class SqsQueueGateway {
  static #instance;
  #sqs;
  #queueUrls;

  /**
   * Constructs a new SqsQueueGateway.
   *
   * @param {object} configuration - The AWS configuration object.
   * It should contain a region property and a sqs property
   * which is an object with different queue URLs.
   */
  constructor(configuration) {
    AWS.config.update({ region: configuration.aws.region });
    this.#queueUrls = configuration.aws.sqs;
    this.#sqs = new AWS.SQS({ apiVersion: "2012-11-05" });
  }

  /**
   * Returns the singleton instance of the SqsQueueGateway.
   *
   * @return {Promise<SqsQueueGateway>} A promise that resolves to the instance of the SqsQueueGateway.
   */
  static async getInstance() {
    if (!SqsQueueGateway.#instance) {
      const configuration = await config();
      SqsQueueGateway.#instance = new SqsQueueGateway(configuration);
    }
    return SqsQueueGateway.#instance;
  }

  /**
   * Sends a message to the Orchestrator SQS queue.
   *
   * @param {Event} event - The event object to send.
   * @return {Promise} A promise that represents the outcome of the send operation.
   */
  async sendMessageToOrchestrator(event) {
    return this.#sendMessageToSQS(event, this.#queueUrls.orchestrator);
  }

  /**
   * Sends a message to the Crawler SQS queue.
   *
   * @param {Event} event - The event object to send.
   * @return {Promise} A promise that represents the outcome of the send operation.
   */
  async sendMessageToCrawler(event) {
    return this.#sendMessageToSQS(event, this.#queueUrls.crawler);
  }

  /**
   * @deprecated
   * Sends a message to the Parser SQS queue.
   *
   * @param {Event} event - The event object to send.
   * @return {Promise} A promise that represents the outcome of the send operation.
   */
  async sendMessageToParser(event) {
    return this.#sendMessageToSQS(event, this.#queueUrls.parser);
  }

  /**
   * Sends a message to the Parser SQS queue.
   *
   * @param {Event} event - The event object to send.
   * @return {Promise} A promise that represents the outcome of the send operation.
   */
  async sendMessageToStore(event) {
    return this.#sendMessageToSQS(event, this.#queueUrls.store);
  }

  /**
   * Sends a message to an SQS queue.
   *
   * @private
   * @param {Event} event - The event object to send.
   * @param {string} sqsUrl - The URL of the SQS queue to send the message to.
   * @return {Promise} A promise that represents the outcome of the send operation.
   */
  async #sendMessageToSQS(event, sqsUrl) {
    const params = {
      DelaySeconds: convertMinutesToSeconds(event.delay) ?? 0,
      QueueUrl: sqsUrl,
      MessageBody: JSON.stringify(event),
    };
    return this.#sqs.sendMessage(params).promise();
  }
}

module.exports = SqsQueueGateway;
