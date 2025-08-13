const Event = require("../../common/model/Event");
const { logger } = require('../../common/utils/utils');
const StrategyManager = require("../../common/service/strategy-manager");
const StrategySet = require("./strategy-set");
const errorHandler = require("./error-handler");

const crawlerService = async (json) => {
  const event = Event.of(json);
  logger.info(event, "crawlerService init");
  logger.debug(event, JSON.stringify(json));

  try {
    const strategyManager = StrategyManager.getInstance(StrategySet);
    const strategy = strategyManager.getStrategy(event.site.source);

    return strategy.execute(event)
      .catch((error) => {
        return errorHandler(error, event);
      }).finally(() => {
        logger.info(event, "crawlerService finish");
      });
  } catch (e) {
    logger.error(event, "strategy not implemented yet");
    throw e;
  }
};

module.exports = { crawlerService };
