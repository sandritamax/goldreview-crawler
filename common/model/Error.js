/**
 * Error class representing a standardized application error with a specific type, message, and stack trace.
 * Additionally includes a Builder utility for constructing Error instances more cleanly.
 */
class Error {
  type;
  message;
  stack;

  /**
   * @param {string} errorType - The classification of error.
   * @param {string} message - The specific error message.
   * @param {string} stack - [Optional] The stack trace at the point the error was constructed.
   */
  constructor(errorType, message, stack = null) {
    this.type = errorType;
    this.message = message;
    this.stack = stack;
  }

  static get Builder() {
    /**
     * Builder class for constructing Error instances.
     */
    class Builder {
      /**
       * Setter function for Error type.
       * @param {string} errorType - The classification of the error
       * @return {Builder} - Returns current instance to allow for chaining of operations
       */
      withType(errorType) {
        this.errorType = errorType;
        return this;
      }

      /**
       * Setter function for Error message.
       * @param {string} message - The intended message of the error
       * @return {Builder} - Returns current instance to allow for chaining of operations
       */
      withMessage(message) {
        this.message = message;
        return this;
      }

      /**
       * Setter function for Error stack.
       * @param {string} stack - Stack trace at the point of error creation
       * @return {Builder} - Returns current instance to allow for chaining of operations
       */
      withStack(stack) {
        this.stack = stack;
        return this;
      }

      /**
       * Builds and returns a new Error instance.
       * @return {Error} - The fully constructed Error instance.
       */
      build() {
        return new Error(this.errorType, this.message, this.stack);
      }
    }

    return Builder;
  }

  /**
   * Static utility method for building an Error instance from an existing plain Object.
   * @param {object} obj - The object to be converted into an Error instance.
   * @return {Error} - The resulting Error instance.
   */
  static of(obj) {
    return Object.assign(new Error(), obj);
  }
}

module.exports = Error;
