/**
 * EventEntity class which holds various properties of an event and provide facility to construct EventEntity object using Builder pattern.
 */
class EventEntity {
  /**
   * Inner Builder class to implement Builder design pattern for constructing EventEntity object.
   */
  static Builder = class {
    constructor() {
      this.id = null;
      this.url = null;
      this.status = null;
      this.error = null;
      this.stream_id = null;

      this.timestamp = null;
      this.trace_id = null;
      this.method = null;
      this.headers = null;
      this.body = null;
      this.hosts = null;
      this.tries = 0;
      this.error_history = null;
    }

    /**
     * Setter method for the id.
     *
     * @param {string} id - Identifier for the event.
     * @return {Builder} The Builder instance
     */
    withId(id) {
      this.id = id;
      return this;
    }

    /**
     * Setter method for the url.
     *
     * @param {string} url - URL of the event.
     * @return {Builder} The Builder instance
     */
    withUrl(url) {
      this.url = url;
      return this;
    }

    /**
     * Setter method for the status.
     *
     * @param {string} status - Status of the event.
     * @return {Builder} The Builder instance
     */
    withStatus(status) {
      this.status = status;
      return this;
    }

    /**
     * Setter method for the error.
     *
     * @param {string} error - Any error associated with the event.
     * @return {Builder} The Builder instance
     */
    withError(error) {
      this.error = error;
      return this;
    }

    /**
     * Setter method for the stream id.
     *
     * @param {string} stream_id - Stream ID associated with the event.
     * @return {Builder} The Builder instance
     */
    withStreamId(stream_id) {
      this.stream_id = stream_id;
      return this;
    }

    /**
     * Setter method for the timestamp.
     *
     * @param {string} timestamp - Timestamp of the event.
     * @return {Builder} The Builder instance
     */
    withTimestamp (timestamp) {
      this.timestamp = timestamp;
      return this;
    }

    /**
     * Setter method for the trace ID.
     *
     * @param {string} trace_id - Trace ID associated with the event.
     * @return {Builder} The Builder instance
     */
    withTraceId (trace_id) {
      this.trace_id = trace_id;
      return this;
    }

    /**
     * Setter method for the method.
     *
     * @param {string} method - Method of the event.
     * @return {Builder} The Builder instance
     */
    withMethod (method) {
      this.method = method;
      return this;
    }

    /**
     * Setter method for the headers.
     *
     * @param {Object} headers - Headers of the event.
     * @return {Builder} The Builder instance
     */
    withHeaders (headers) {
      this.headers = headers;
      return this;
    }

    /**
     * Setter method for the body.
     *
     * @param {string} body - Body of the event.
     * @return {Builder} The Builder instance
     */
    withBody (body) {
      this.body = body;
      return this;
    }

    /**
     * Setter method for the hosts.
     *
     * @param {Array} hosts - Hosts associated with the event.
     * @return {Builder} The Builder instance
     */
    withHosts (hosts) {
      this.hosts = hosts;
      return this;
    }

    /**
     * Setter method for the tries.
     *
     * @param {number} tries - Number of tries for the event.
     * @return {Builder} The Builder instance
     */
    withTries (tries) {
      this.tries = tries;
      return this;
    }

    /**
     * Setter method for the error history.
     *
     * @param {Object} error_history - Error history for the event.
     * @return {Builder} The Builder instance
     */
    withErrorHistory (error_history) {
      this.error_history = error_history;
      return this;
    }

    /**
     * Method for building the EventEntity instance.
     *
     * @return {EventEntity} A new EventEntity instance
     */
    build() {
      return new EventEntity(this);
    }
  }

  id;
  url;
  status;
  error;
  stream_id;
  timestamp;
  trace_id;
  method;
  headers;
  body;
  hosts;
  tries;
  error_history;

  /**
   * Constructor for EventEntity.
   *
   * @param {Object} param0 - EventEntity properties.
   * @param {string} param0.id - Identifier for the event.
   * @param {string} param0.url - URL of the event.
   * @param {string} param0.status - Status of the event.
   * @param {string} param0.error - Any error associated with the event.
   * @param {string} param0.stream_id - Stream ID associated with the event.
   * @param {string} param0.timestamp - Timestamp of the event.
   * @param {string} param0.trace_id - Trace ID associated with the event.
   * @param {string} param0.method - Method of the event.
   * @param {Object} param0.headers - Headers of the event.
   * @param {string} param0.body - Body of the event.
   * @param {Array} param0.hosts - Hosts associated with the event.
   * @param {number} param0.tries - Number of tries for the event.
   * @param {Object} param0.error_history - Error history for the event.
   */
  constructor ({
    id,
    url,
    status,
    error,
    stream_id,
    timestamp,
    trace_id,
    method,
    headers,
    body,
    hosts,
    tries,
    error_history
  } = {}) {
    this.id = id;
    this.url = url;
    this.status = status;
    this.error = error;
    this.stream_id = stream_id;
    this.timestamp = timestamp || null;
    this.trace_id = trace_id || null;
    this.method = method || null;
    this.headers = headers || null;
    this.body = body || null;
    this.hosts = hosts || null;
    this.tries = tries || 0;
    this.error_history = error_history || null;
  }

  /**
   * Static method that creates an instance of EventEntity.
   *
   * @param {Object} obj - Initial data for the EventEntity.
   * @return {EventEntity} New EventEntity instance.
   */
  static of(obj) {
    return new EventEntity(obj)
  }
}

module.exports = EventEntity;