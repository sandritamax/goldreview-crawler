class StreamStatus {
  static PENDING = 1;
  static LOADING = 2;
  static ERROR = 3;
  static COMPLETE = 4;
  static EMPTY = 5;
  static CAPTCHA = 6;
  static INVALID_LINK = 7;
}

module.exports = StreamStatus;