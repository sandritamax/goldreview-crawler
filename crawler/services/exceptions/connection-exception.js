const Exception = require("./exception");
const ErrorType = require('../../../common/model/ErrorType');

class ConnectionException extends Exception {

  constructor(message, event, host) {
    super(message, event, ErrorType.CONNECTION_ERROR);
    this.name = ConnectionException.name;
    this.host = host;
  }
}

module.exports = ConnectionException;