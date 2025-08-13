const ErrorType = require('../../../common/model/ErrorType');

class Exception extends Error {
  constructor (message, event = null, type = ErrorType.UNEXPECTED) {
    super(message);
    this.event = event;
    this.type = type;
  }
}

module.exports = Exception;