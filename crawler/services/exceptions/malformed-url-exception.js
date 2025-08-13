const Exception = require("./exception");
const ErrorType = require('../../../common/model/ErrorType');

class MalformedUrlException extends Exception {
  constructor(message, event) {
    super(message, event, ErrorType.WRONG_URL);
    this.name = MalformedUrlException.name;
  }
}

module.exports = MalformedUrlException;