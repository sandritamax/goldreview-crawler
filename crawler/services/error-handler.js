const StrategyManager = require("../../common/service/strategy-manager");
const ErrorStrategySet = require("./error-strategy-set");
const {isNullUndefined, logger} = require("../../common/utils/utils");
const DefaultErrorStrategy = require("./strategies/error/default-error-strategy");
const UnexpectedException = require('./exceptions/unexpected-exception');

const errorHandler = async (error, event) => {
  logger.debug(event, "managing errors ", error);
  const strategyManager = new StrategyManager(ErrorStrategySet);
  const strategy = strategyManager.getStrategy(error.constructor.name);
  if (isNullUndefined(error.event)) {
    error.event = event;
  }
  if (isNullUndefined(strategy)) {
    logger.error(event, error.message);
    return (new DefaultErrorStrategy()).execute(error);
  }
  try {
    return strategy.execute(error);
  } catch (e) {
    logger.error(event, 'Un expected error occurred', e);
    return (new DefaultErrorStrategy()).execute(new UnexpectedException('Un expected error occurred', event, e));
  }
}

module.exports = errorHandler;