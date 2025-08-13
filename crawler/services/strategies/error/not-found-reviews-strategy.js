const ErrorStrategy = require("./error-strategy");
const SqsQueueGateway = require("../../../../common/gateway/sqs-queue-gateway");
const Event = require("../../../../common/model/Event");
const EventType = require("../../../../common/model/EventType");
const Response = require("../../../../common/model/Response");
const { logger } = require("../../../../common/utils/utils");
const { getRequest } = require("../../../utils/utils");

/**
 * @class NotFoundReviewsStrategy
 * Implements the necessary methods to handle not reviews sites
 * 
 * When an error occurs and is handled by this class, an response
 * type event is created with the related information and sent
 * to the Store to save the status site
 */
class NotFoundReviewsStrategy extends ErrorStrategy {
  async doExecute(error) {
    if (error?.event.type === EventType.REQUEST) {
      return null;
    }

    logger.debug(error?.event, "executing NotFoundReviewsStrategy");

    const request = getRequest(error.event);

    const response = new Response.Builder()
      .withRequest(request)
      .withReviews([])
      .build();

    const errorEvent = new Event.Clone(error.event)
      .setPayload(response)
      .setType(EventType.RESPONSE)
      .build();

    logger.warn(error?.event, "not reviews found for: ", request.url);

    const sqs = await SqsQueueGateway.getInstance();
    return sqs.sendMessageToOrchestrator(errorEvent);
  }
}

module.exports = NotFoundReviewsStrategy;
