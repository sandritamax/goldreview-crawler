const Event = require("../../../../common/model/Event");
const Request = require("../../../../common/model/Request");
const EventType = require("../../../../common/model/EventType");
const ErrorStrategy = require("./error-strategy");
const SqsQueueGateway = require("../../../../common/gateway/sqs-queue-gateway");
const Error = require('../../../../common/model/Error');
const { isNullUndefined, logger } = require("../../../../common/utils/utils");

/**
 * @class RetryErrorStrategy
 * Implements the necessary methods to handle retries errors
 * 
 * When an error occurs and is handled by this class, an error
 * type event is created with the related information and sent
 * to the Crawler to be retried
 */
class RetryErrorStrategy extends ErrorStrategy {
  async doExecute (exception) {
    logger.debug(exception?.event, 'executing RetryErrorStrategy');

    const error = new Error.Builder()
    .withType(exception?.type)
    .withMessage(exception?.message)
    .withStack(exception?.stack)
    .build();

    let request;
    if (!isNullUndefined(exception?.event?.payload)) {
      request = Request.of(exception.event.payload);
      request.tries += 1;
    } else {
      request = new Request.Builder()
      .withUrl(exception?.event?.site?.url)
        .withTries(1)
        .build();
    }
    request.error = error;

    if (!isNullUndefined(exception?.host)) {
      request.host = exception.host;
    }

    const errorEvent = new Event.Clone(exception.event)
      .setType(EventType.REQUEST)
      .setPayload(request)
      .withSameId()
      .build();

    logger.warn(exception?.event, 'retrying event: ', JSON.stringify(errorEvent));
    const sqs = await SqsQueueGateway.getInstance();
    return sqs.sendMessageToOrchestrator(errorEvent);
  }
}

module.exports = RetryErrorStrategy;