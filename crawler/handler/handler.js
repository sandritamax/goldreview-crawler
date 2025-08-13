const { logger } = require("../../common/utils/utils");
const { crawlerService } = require("../services/crawler-service");
const DefaultErrorStrategy = require("../services/strategies/error/default-error-strategy");
const { config } = require('../../common/config/config');

exports.handler = async (eventSQS,context) => {
  await config(context);
  try {
    for (const record of eventSQS.Records) {
      try {
        await crawlerService(JSON.parse(record.body));
      } catch (e) {
        const event = JSON.parse(record.body);
        logger.error(event, `fail code on event. ${e}`);
        const errorHandler = new DefaultErrorStrategy();
        e.event = event;
        await errorHandler.execute(e);
      }
    }
  } catch (error) {
    const event = JSON.parse(eventSQS.Records[0].body);
    logger.info(event, `fail on crawler. ${error}`);
  }
};
