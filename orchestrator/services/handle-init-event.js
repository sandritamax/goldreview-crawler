const SQSQueueCrawler = require("../../common/gateway/sqs-queue-gateway");

/**
 * @deprecated
 */
const handleEvent = async (event) => {
  const sqs = await SQSQueueCrawler.getInstance();
  return sqs.sendMessageToCrawler(event);
}

module.exports = { handleEvent };