const Event = require("../../common/model/Event");
const Site = require("../../common/model/Site");
const EventType = require("../../common/model/EventType");
const HistoryType = require("../../common/model/HistoryNumber");
const SQSQueueGateway = require("../../common/gateway/sqs-queue-gateway");
const { logger } = require("../../common/utils/utils");

const executeCrawler = async (body) => {
  const site = new Site.Builder()
    .withUrl(body.url)
    .withSource(body.site)
    .withStreamId(body.stream_id)
    .withTourId(body.tour_id)
    .withCompanyId(body.company_id)
    .withHistory(body.first_run ? HistoryType.TOTAL : HistoryType.DEFAULT)
    .build();

  const event = new Event(EventType.SITE, site);
  logger.info(event, "start crawling");

  const sqs = await SQSQueueGateway.getInstance();
  return sqs.sendMessageToOrchestrator(event);
};

module.exports = { executeCrawler };
