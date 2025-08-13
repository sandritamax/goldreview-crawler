const { logger } = require('../../../../common/utils/utils');
const RetryErrorStrategy = require('./retry-error-strategy');
const DefaultErrorStrategy = require('./default-error-strategy');
const ErrorStrategy = require('./error-strategy');

/**
 * @class HttpErrorStrategy
 * Implements the necessary methods to handle HTTP errors
 * 
 * When an error occurs and is handled by this class, an error
 * type event is created with the related information and sent
 * to the Crawler to be retried
 */
class HttpErrorStrategy extends ErrorStrategy {
  async doExecute (error) {
		logger.debug(error?.event, 'executing HttpErrorStrategy');

		let strategy;
		if (error?.httpStatusCode === 401 || error?.httpStatusCode === 403) {
			strategy = new RetryErrorStrategy();
		} else {
			strategy = new DefaultErrorStrategy();
		}
		return strategy.execute(error);
	}
}

module.exports = HttpErrorStrategy;