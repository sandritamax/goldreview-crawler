const Strategy = require("../../common/service/strategy");
const EventType = require("../../common/model/EventType");
const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const { isNullUndefined } = require("../../common/utils/utils");

const REQUIRED_SCALE = 5;

/**
 * StrategyCrawler is a class that extends the Strategy class.
 * It provides methods to execute different event types.
 */
class StrategyCrawler extends Strategy {
  /**
   * This method takes an event as input and executes the corresponding function based on the event type.
   * @param {Object} event - The event to be executed
   * @returns {Promise} - A promise that resolves to the result of the executed function
   */
  async execute(event) {
    switch (event.type) {
      case EventType.SITE :
        return this.executeSite(event);
      case EventType.REQUEST :
        return this.executeRequest(event);
      default:
        throw new Error("Unknown event type " + event.type);
    }
  }

  /**
   * This method executes the "SITE" event type.
   * It is intended to be overridden by subclasses.
	 * @param {Event} event - The event to be executed
   * @returns {Promise} - A promise that rejects with an error stating "strategy not implemented"
   */
  async executeSite(event) {
    throw Error("strategy not implemented");
  }

  /**
   * This method executes the "REQUEST" event type.
   * It is intended to be overridden by subclasses.
	 * @param {Event} event - The event to be executed
   * @returns {Promise} - A promise that rejects with an error stating "strategy not implemented"
   */
  async executeRequest(event) {
    throw Error("strategy not implemented");
  }

  /**
	 * This method is responsible for normalizing the valuation of a comment.
	 *
   * @param {number} rate Number of stars of the review
   * @param {number} scale Scale of the rate number
   * @returns {number} Normaliced rate
   */
	normalizeRating (rate, scale = 5) {
    if (isNullUndefined(rate) || isNullUndefined(scale)) {
      throw Error("The rate and scale values must not be null");
    }
    if (typeof rate !== 'number' || typeof scale !== 'number') {
      throw Error("The rate and scale must be integers");
    }

		if(scale === 0) {
			throw Error("The scale should not be zero");
		}

    return Math.round((rate * REQUIRED_SCALE / scale));
  }

	/**
	 * This method sends a list of events via SQS
	 * @param {Event[]} events - List of events to be sent
	 * @returns {Promise} - A promise that resolves once all messages are sent
	 */
	async sendListOfEvents (events) {
		const sqs = await SqsQueueGateway.getInstance();
		const promises = [];
		for (let event of events) {
			promises.push(sqs.sendMessageToOrchestrator(event));
		}
		return Promise.all(promises);
	}
}

module.exports = StrategyCrawler;
