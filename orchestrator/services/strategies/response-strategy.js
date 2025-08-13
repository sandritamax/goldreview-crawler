const {logger} = require("../../../common/utils/utils");
const Strategy = require("../../../common/service/strategy");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");

class ResponseStrategy extends Strategy {

  async execute(event) {
    logger.info(event,"start review strategy");
    const sqs = await SqsQueueGateway.getInstance();
    await sqs.sendMessageToStore(event);
    logger.info(event,"start review strategy");
  }
}

module.exports = ResponseStrategy;