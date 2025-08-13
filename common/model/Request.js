const { isNullUndefined } = require("../utils/utils");

/**
 * The Request class
 *
 * Implements the Builder pattern, which allows for the construction of
 * complex objects step by step.
 */
class Request {
  hosts = [];
  errors = [];

  /**
   * Create a new Request.
   *
   * @param {string} url
   * @param {string} method
   * @param {object} headers
   * @param {object} body
   * @param {number} tries
   */
  constructor(url, method, headers, body, tries = 0) {
    this.headers = headers;
    this.method = method;
    this.url = url;
    this.body = body;
    this.tries = tries;
  }

  /**
   * Getter for Builder.
   *
   * @return {Builder} - A new instance of the Builder sub-class.
   */
  static get Builder() {
    /**
     * The internal Builder class used to construct new Request objects.
     */
    class Builder {
      /**
       * Set headers property of Request.
       *
       * @param {object} headers - The headers.
       * @return {Builder} - The Builder object (for chaining).
       */
      withHeaders(headers) {
        this.headers = headers;
        return this;
      }

      /**
       * Set method property of Request.
       *
       * @param {string} method - The method.
       * @return {Builder} - The Builder object (for chaining).
       */
      withMethod(method) {
        this.method = method;
        return this;
      }

      /**
       * Sets the URL of the request.
       *
       * @param {String} url - The URL
       * @returns {Builder} - The Builder object (for chaining).
       */
      withUrl(url) {
        this.url = url;
        return this;
      }

      /**
       * Sets the body of the request.
       *
       * @param {object} body - The body
       * @returns {Builder} - The Builder object (for chaining).
       */
      withBody(body) {
        this.body = body;
        return this;
      }

      /**
       * Sets the number of tries for the request.
       *
       * @param {number} tries - Number of tries
       * @returns {Builder} - The Builder object (for chaining).
       */
      withTries(tries) {
        this.tries = tries;
        return this;
      }

      /**
       * Sets the hosts of the request.
       *
       * @param {array} hosts - The hosts
       * @returns {Builder} - The Builder object (for chaining).
       */
      withHosts(hosts) {
        this.hosts = hosts;
        return this;
      }

      withError(error) {
        if (!Array.isArray(this.errors)) {
          this.errors = [];
        }
        if (Array.isArray(error)) {
          this.errors.push(...error);
        } else {
          this.errors.push(error);
        }
        return this;
      }

      /**
       * Constructs the Request object using the Builder.
       *
       * @return {Request} - The constructed Request object.
       */
      build() {
        const request = Request.of(this);
        request.hosts = this.hosts || [];
        return request;
      }
    }

    return Builder;
  }

  set error(error) {
    if (!Array.isArray(this.errors)) {
      this.errors = [];
    }
    if (Array.isArray(error)) {
      this.errors.push(...error);
    } else {
      this.errors.push(error);
    }
  }

  /**
   * Setter for host.
   * Use to add a host to the Request.
   *
   * @param {Host} host - The host to add.
   */
  set host(host) {
    let usedHost;
    if (!Array.isArray(this.hosts)) {
      this.hosts = [];
    }

    usedHost = this.hosts.find((usedHost) => usedHost.ip === host.ip && usedHost.port === host.port);

    if (isNullUndefined(usedHost)) {
      this.hosts.push(host);
    }
  }

  /**
   * Alternate constructor for the Request class.
   *
   * @param {object} obj - The object to convert into a Request.
   * @return {Request} - The new Request obtained from obj.
   */
  static of(obj) {
    return Object.assign(new Request(), obj);
  }

  static get Clone() {
    class Clone {
      constructor(request) {
        this.request = Clone.clone(request);
      }

      /**
       * Method to clone request and maintain the necessary properties such as `body`, `errors`, `headers`, `hosts`, `method` and `tries`
       *
       * @param {Request} request Old request
       * @returns {Request} New request
       */
      static clone(request) {
        if (!(request instanceof Request)) {
          throw new Error("Invalid request object");
        }

        return new Request.Builder()
          .withBody(request.body)
          .withError(request.error)
          .withHeaders(request.headers)
          .withHosts(request.hosts)
          .withMethod(request.method)
          .withTries(request.tries)
          .build();
      }

      /**
       * Set the url of the request
       *
       * @param {string} url
       * @returns {Clone}
       */
      setUrl(url) {
        this.request.url = url;
        return this;
      }

      /**
       * Build the new request
       *
       * @returns {Request}
       */
      build() {
        return this.request;
      }
    }

    return Clone;
  }
}

module.exports = Request;
