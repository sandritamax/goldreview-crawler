const Strategy = require("../../../common/service/strategy");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const Error = require("../../../common/model/Error");
const Request = require("../../../common/model/Request");
const Event = require("../../../common/model/Event");
const ErrorType = require("../../../common/model/ErrorType");
const EventType = require("../../../common/model/EventType");
const Response = require("../../../common/model/Response");
const { logger, isNullUndefined } = require("../../../common/utils/utils");

class RequestStrategy extends Strategy {
  static MAX_TRIES = 5;
  static MAX_TIME_TO_DELAY = 15;

  async execute(event) {
    const sqs = await SqsQueueGateway.getInstance();

    logger.info(event, "start request strategy");
    const request = Request.of(event.payload);

    if (request?.tries >= RequestStrategy.MAX_TRIES) {
      const message = "Limit attempts exceeded for url: " + request.url;

      let error;
      if (request?.errors && request?.errors?.length <= 0) {
        error = new Error.Builder()
        .withType(ErrorType.LIMIT_ATTEMPTS_EXCEEDED)
        .withMessage(message)
        .build();
      } else {
        error = request.errors[request.errors.length - 1];
      }

      const response = new Response.Builder()
        .withRequest(request)
        .withReviews([])
        .withError(error) //get last error
        .build();

      const errorEvent = new Event.Builder()
      .withId(event.id)
      .withTimestamp(new Date())
      .withSite(event.site)
      .withType(EventType.ERROR)
      .withPayload(response)
      .withTraceId(event.traceId)
      .build();

      logger.error(errorEvent, message);

      return sqs.sendMessageToStore(errorEvent)
        .then(() => logger.info(event, "end request strategy"))
    }

    if (request?.tries > 0) {
      // delay message some minutes
      event.delay = this.#getNextSequenceValue(event.delay);
    }

    await sqs.sendMessageToCrawler(event);
    logger.info(event, "end request strategy");
  }

  /**
   * Gets the next sequence in the Fibonacci serie from the given value.
   * This function is used to add a delay in the event message.
   *
   * @param {number} value - The input value.
   * @return {number} - The next sequence value.
   */
  #getNextSequenceValue(value) {
    if (isNullUndefined(value)) {
      return 0;
    }

    let a = 0;
    let b = 1;
    let next = a + b;

    while (next <= value) {
      a = b;
      b = next;
      next = a + b;
    }

    if (next > RequestStrategy.MAX_TIME_TO_DELAY) {
      return RequestStrategy.MAX_TIME_TO_DELAY;
    }

    return next;
  }
}

module.exports = RequestStrategy;