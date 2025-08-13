const Exception = require("./exception");
const ErrorType = require('../../../common/model/ErrorType');

class FetchException extends Exception {
  constructor(message, event, httpStatusCode = null) {
    super(message, event, ErrorType.CONNECTION_ERROR);
    this.httpStatusCode = httpStatusCode;
    this.name = FetchException.name;
  }
}

module.exports = FetchException;