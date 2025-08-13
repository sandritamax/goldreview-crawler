const Strategy = require("../../../../common/service/strategy");
const { isNullUndefined } = require('../../../../common/utils/utils');
const Error = require('../../../../common/model/Error');
const ErrorType = require('../../../../common/model/ErrorType');
const Response = require('../../../../common/model/Response');
const Event = require('../../../../common/model/Event');
const EventType = require('../../../../common/model/EventType');
const { v4: uuidv4 } = require('uuid');
const SiteSource = require('../../../../common/model/SiteSource');
const SqsQueueGateway = require('../../../../common/gateway/sqs-queue-gateway');

/**
 * The ErrorStrategy class extends the Strategy class
 * and provides a specific implementation for handling exceptions.
 * It overrides the execute method to check for null or undefined events
 * before proceeding to the doExecute method.
 */
class ErrorStrategy extends Strategy {

  /**
   * Executes the strategy with the given exception.
   * If the exception's event is null or undefined, it rejects the promise with the exception.
   * Otherwise, it proceeds to execute the strategy for the exception.
   *
   * @param {Object} exception - The exception object to be handled.
   * @returns {Promise} - A promise that resolves if execution succeeds, or rejects with the exception.
   */
  async execute (exception) {

    if (isNullUndefined(exception?.event)) {
      const error = new Error.Builder()
      .withType(ErrorType.UNEXPECTED)
      .withMessage("Un expected exception occurred")
      .withStack(e.stack)
      .build();

      const response = new Response.Builder()
      .withError(error)
      .build();

      const errorEvent = new Event.Builder()
      .withId(uuidv4())
      .withTimestamp(new Date())
      .withSite(SiteSource.UNKNOWN)
      .withType(EventType.ERROR)
      .withPayload(response)
      .withTraceId(uuidv4())
      .build();

      const sqs = await SqsQueueGateway.getInstance();
      return sqs.sendMessageToOrchestrator(errorEvent);
    }

    return this.doExecute(exception);
  }

  /**
   * Executes the strategy logic for the given error.
   *
   * @param {Object} error - The error object to be processed.
   * @returns {Promise} - A promise that resolves with the result of processing the error.
   * @throws {Error} - Throws the provided error.
   */
  async doExecute (error) {
    throw error;
  }
}

module.exports = ErrorStrategy;