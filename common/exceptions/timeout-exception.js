class TimeoutException extends Error {
  constructor(message, host) {
    super(message);
    this.name = TimeoutException.name;
    this.host = host;
  }
}

module.exports = TimeoutException;
