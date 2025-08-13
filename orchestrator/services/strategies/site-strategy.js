const Strategy = require("../../../common/service/strategy");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const { logger } = require("../../../common/utils/utils");

class SiteStrategy extends Strategy {
  async execute(event) {
    logger.info(event, "start site strategy");
    const sqs = await SqsQueueGateway.getInstance();
    await sqs.sendMessageToCrawler(event);
    logger.info(event, "end site strategy");
  }
}
module.exports = SiteStrategy;
