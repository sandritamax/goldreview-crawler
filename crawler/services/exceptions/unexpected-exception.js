const Exception = require('./exception');
const ErrorType = require('../../../common/model/ErrorType');

class UnexpectedException extends Exception {
  constructor (message, event,error = null) {
    super(message, event, ErrorType.UNEXPECTED);
    this.name = UnexpectedException.name;
    this.originError = error;
  }
}

module.exports = UnexpectedException;