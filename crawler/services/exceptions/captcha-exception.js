const Exception = require('./exception');
const ErrorType = require('../../../common/model/ErrorType');

class CaptchaException extends Exception {
  constructor(message, event, host = null) {
    super(message, event, ErrorType.CAPTCHA);
    this.name = CaptchaException.name;
    this.host = host;
  }
}

module.exports = CaptchaException;