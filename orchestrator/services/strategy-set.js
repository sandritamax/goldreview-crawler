const EventType = require("../../common/model/EventType");
const SiteStrategy = require("./strategies/site-strategy");
const RequestStrategy = require("./strategies/request-strategy");
const ErrorStrategy = require("./strategies/error-strategy");
const ResponseStrategy = require("./strategies/response-strategy");

const StrategySet = new Map([
  [EventType.SITE, new SiteStrategy()],
  [EventType.REQUEST, new RequestStrategy()],
  [EventType.ERROR, new ErrorStrategy()],
  [EventType.RESPONSE, new ResponseStrategy()],
]);

module.exports = StrategySet;