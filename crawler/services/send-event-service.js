const SQSQueueGateway = require('../publisher/sqs-queue');
const Event = require('../../common/model/Event');
const EventType = require('../../common/model/EventType');
const ErrorManager = require('./exceptions/error-manager');
const { logger } = require('../../common/utils/utils');

/**
 * @deprecated
 */
class SendEvent {
  static #instance;
  sqs; 

  static async getInstance() {
    if (this.#instance) {
      return this.#instance;
    }
    this.#instance = new SendEvent();
    this.#instance.sqs = await SQSQueueGateway.getInstance();
    return this.#instance;
  }

  /**
   * @deprecated
   */
  async sendEventToQueue(event, response) {
    if (response.error) {
      const errorHandler = await ErrorManager.getInstance();
      return errorHandler.handle(event, response);
    }
    
    if (response.results) {
      logger.info(event, `Amount of result to parser: ${response.results.length}`);

      const promises = [];
  
      let type = EventType.DATA;
      if (event.type === EventType.INIT_ALL || event.type === EventType.PAGE) {
        type = EventType.DATA_ALL;
      }
      const newEvent = new Event(type, event.site, response.results);
      promises.push(this.sqs.sendMessageToParser(newEvent));

      if (response.pageReviews) {
        promises.concat(this.sendPageReviewsToParser(event, response.pageReviews));
      }

      return Promise.all(promises);
    }
  }

  async sendEventToOrchestrator(event) { 
    if (event.type === EventType.RESPONSE) {
      logger.info(event, `Amount of reviews to send: ${event.payload.reviews.length}`)
    }

    this.sqs.sendMessageToOrchestrator(event);
  }

  /**
   * 
   * @param {Event} event The event to paginate.
   * @param {Array<Array<Reviews>>} reviewList This parameter is a value returned from
   * the crawler, it is an array containing an array of reviews
   * @returns {Promise<Object>} Returns an array of promises 
   */
  async sendPageReviewsToParser(event, reviewList) {
    logger.info(event, `Amount of pages to send to parser: ${response.pages.length}`);

    const promises = [];
    for (const reviews of reviewList) {
      const newEvent = new Event(EventType.DATA_ALL, event.site, reviews);
      promises.push(this.sqs.sendMessageToParser(newEvent));
    }

    return promises;
  }
}

module.exports = SendEvent;