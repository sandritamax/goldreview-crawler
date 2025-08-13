const NotFoundReviewsStrategy = require("./strategies/error/not-found-reviews-strategy");
const DefaultErrorStrategy = require("./strategies/error/default-error-strategy");
const RetryErrorStrategy = require("./strategies/error/retry-error-strategy");
const HttpErrorStrategy = require('./strategies/error/http-error-strategy');

const ErrorStrategySet = new Map([
  ["NotFoundReviewsException", new NotFoundReviewsStrategy()],
  ["CaptchaException", new RetryErrorStrategy()],
  ["MalformedUrlException", new DefaultErrorStrategy()],
  ["ConnectionException", new RetryErrorStrategy()],
  ["DOMException", new DefaultErrorStrategy()],
  ["FetchException", new HttpErrorStrategy()],
  ["InterceptorTimeoutException", new RetryErrorStrategy()],
  ["UnexpectedException", new DefaultErrorStrategy()]
]);

module.exports = ErrorStrategySet;