const Strategy = require("../../../common/service/strategy");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const {logger} = require("../../../common/utils/utils");

class ErrorStrategy extends Strategy {

  async execute(event) {
    logger.info(event,"start error strategy");
    const sqs = await SqsQueueGateway.getInstance();
    await sqs.sendMessageToStore(event);
    logger.info(event,"start error strategy");
  }
}

module.exports = ErrorStrategy;