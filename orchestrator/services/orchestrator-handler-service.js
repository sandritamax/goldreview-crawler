const Event = require("../../common/model/Event");
const EventType = require("../../common/model/EventType");
const StrategyManager = require("../../common/service/strategy-manager");
const StrategySet = require("./strategy-set");
const { handleEvent } = require("./handle-init-event");
const { logger } = require('../../common/utils/utils');

const orchestratorHandlerService = async (json) => {
  const event = Event.of(json);

  //TODO remove when the migration its ready
  if (
    event.type === EventType.INIT ||
    event.type === EventType.INIT_ALL ||
    event.type === EventType.PAGE
  ) {
    logger.error(event, "deprecated event");
    return await handleEvent(event);
  } else {
    logger.debug(event, JSON.stringify(json));
    const strategyManager = StrategyManager.getInstance(StrategySet);
    const strategy = strategyManager.getStrategy(event.type);
    return strategy.execute(event);
  }
};
module.exports = { orchestratorHandlerService };
