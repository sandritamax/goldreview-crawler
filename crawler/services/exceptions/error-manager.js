const SQSQueueGateway = require('../../publisher/sqs-queue');
const Event = require('../../../common/model/Event');
const EventType = require('../../../common/model/EventType');
const { logger } = require('../../../common/utils/utils');

/**
 * @deprecated
 */
class ErrorManager {
  static #instance;
  sqs; 

  constructor() {
    this.errorHandler = {
      CaptchaException: this.captchaError,
      MalformedUrlException: this.genericError,
      DOMException: this.genericError,
      NotFoundReviewsException: this.notFoundReviews,
      FetchError: this.genericError,
    };
  }

  static async getInstance() {
    if (this.#instance) {
      return this.#instance;
    }
    this.#instance = new ErrorManager();
    this.#instance.sqs = await SQSQueueGateway.getInstance();
    return this.#instance;
  }

  async handle(event, response) {
    const errorHandler = this.errorHandler[response.error.name] || this.genericError;
    return errorHandler.call(this, event, response);
  }

  async captchaError(event, response) {
    const errorPage = null;
    if (!errorPage) {
      return Promise.resolve();
    }
    const newEvent = new Event(EventType.PAGE, event.site, [errorPage]);
    return this.sqs.sendMessageToOrchestrator(newEvent);
  }

  async notFoundReviews(event, response) {
    logger.warn(event, response.error.message);
    const newEvent = new Event(EventType.DATA, event.site, []);
    return this.sqs.sendMessageToParser(newEvent);
  }

  genericError(event, response) {
    logger.error(event, response.error.message);
    return Promise.resolve();
  }
}

module.exports = ErrorManager;
