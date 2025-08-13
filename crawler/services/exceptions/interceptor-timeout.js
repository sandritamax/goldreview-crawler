const Exception = require('./exception');
const ErrorType = require('../../../common/model/ErrorType');

class InterceptorTimeoutException extends Exception {
	constructor(message, event, host) {
		super(message, event, ErrorType.TIMEOUT_ERROR);
		this.host = host;
		this.name = InterceptorTimeoutException.name;
	}
}

module.exports = InterceptorTimeoutException;