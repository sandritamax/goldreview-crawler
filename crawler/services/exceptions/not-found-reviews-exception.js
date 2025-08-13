const Exception = require('./exception');
const ErrorType = require('../../../common/model/ErrorType');

class NotFoundReviewsException extends Exception {
  constructor(message, event) {
    super(message, event, ErrorType.EMPTY);
    this.name = NotFoundReviewsException.name;
  }
}

module.exports = NotFoundReviewsException;