const Event = require("../../../../common/model/Event");
const Error = require('../../../../common/model/Error');
const Request = require("../../../../common/model/Request");
const Response = require("../../../../common/model/Response");
const EventType = require("../../../../common/model/EventType");
const ErrorStrategy = require("./error-strategy");
const SqsQueueGateway = require("../../../../common/gateway/sqs-queue-gateway");
const { isNullUndefined, logger } = require("../../../../common/utils/utils");

/**
 * @class DefaultErrorStrategy
 * Implements the necessary methods to handle errors by default
 * 
 * When an error occurs and is handled by this class, an error
 * type event is created with the related information and sent
 * to the Store to be saved in the database
 */
class DefaultErrorStrategy extends ErrorStrategy {
  async doExecute (exception) {
    logger.debug(exception?.event, 'executing DefaultErrorStrategy');

		const error = new Error.Builder()
      .withType(exception?.type)
      .withMessage(exception?.message)
      .withStack(exception?.stack)
      .build();

    let request;
    if (!isNullUndefined(exception?.event?.payload)) {
      request = Request.of(exception.event.payload);
    } else {
      request = new Request.Builder()
      .withUrl(exception?.event?.site?.url)
      .build();
    }
		request.error = error;

    if (!isNullUndefined(exception?.host)) {
      request.host = exception?.host;
    }

    const response = new Response.Builder()
      .withRequest(request)
      .withError(error)
      .build();

    const errorEvent = new Event.Builder()
      .withId(exception?.event.id)
      .withTimestamp(new Date())
      .withSite(exception.event.site)
      .withType(EventType.ERROR)
      .withPayload(response)
      .withTraceId(exception.event.traceId)
      .build();

    logger.debug(exception?.event, 'error to send: ', JSON.stringify(errorEvent));

    const sqs = await SqsQueueGateway.getInstance();
    return sqs.sendMessageToOrchestrator(errorEvent);
  }
}

module.exports = DefaultErrorStrategy;