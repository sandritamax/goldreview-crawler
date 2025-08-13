/**
 * Class representing a Response.
 */
class Response {
  /**
   * Create a Response.
   * @param {Object} request - The request data.
   * @param {Array} reviews - The reviews data, default as an empty array.
   * @param {Error} error - The error messages.
   */
  constructor(request, reviews = [], error = null) {
    this.request = request;
    this.reviews = reviews;
    this.error = error;
  }

  /**
   * Method to get Builder class.
   *
   * @returns {Builder} - Builder class.
   */
  static get Builder() {
    /**
     * Class representing a Builder.
     * It's a nested class in Response used for creating an instance of Response.
     */
    class Builder {
      /**
       * Set request to Builder instance.
       * @param {Object} request - The request data.
       * @returns {Builder} - Returns the instance itself for chaining.
       */
      withRequest(request) {
        this.request = request;
        return this;
      }

      /**
       * Set reviews to Builder instance.
       * @param {Array} reviews - The reviews data.
       * @returns {Builder} - Returns the instance itself for chaining.
       */
      withReviews(reviews) {
        this.reviews = reviews;
        return this;
      }

      /**
       * Set errors to Builder instance.
       * @param {Error} error - The error object.
       * @returns {Builder} - Returns the instance itself for chaining.
       */
      withError(error) {
        this.error = error;
        return this;
      }

      /**
       * Construct an instance of Response with request and reviews.
       * @returns {Response} - An instance of Response.
       */
      build() {
        return new Response(this.request, this.reviews, this.error);
      }
    }

    return Builder;
  }

  /**
   * Create an instance of Response from any object.
   *
   * @param {Object} obj - The given object to transform.
   * @returns {Response} - An instance of Response.
   */
  static of(obj) {
    return Object.assign(new Response(), obj);
  }
}

module.exports = Response;
