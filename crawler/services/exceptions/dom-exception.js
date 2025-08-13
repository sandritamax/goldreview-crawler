const Exception = require("./exception");
const ErrorType = require('../../../common/model/ErrorType');

class DOMException extends Exception {
  constructor(message, event) {
    super(message, event, ErrorType.UNEXPECTED);
    this.name = DOMException.name;
  }
}

module.exports = DOMException;