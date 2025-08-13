const { v4: uuidv4 } = require("uuid");
const Site = require("./Site");
const EventType = require("./EventType");
const Request = require("./Request");
const Response = require("./Response");

class Event {
  id;
  traceId;
  timestamp;
  type;
  site;
  payload;
  delay;
  linkedEvents;

  /**
   * Static method that creates a new Event object by assigning properties from the provided object.
   *
   * @param {object} obj - The object containing properties to assign to the new Event object.
   * @return {Event} - The newly created Event object with assigned properties.
   */
  static of(obj) {
    return Object.assign(new Event(), obj);
  }

  /**
   * Event object constructor. A unique identifier and timestamp are automatically assigned upon object creation.
   *
   * @param {EventType} type - Event type.
   * @param {Site} site - Website to be crawled.
   * @param {Response|Request} [payload] - Additional data for the event.
   * @param {string} [id=uuidv4()] - The unique identifier for the event. If not provided, a UUID will be generated.
   * @param {Date} [timestamp=new Date()] - The time when the event was created.
   * @param {number} [delay=0] - The amount of time in minutes that the event will wait in the queue before being processed.
   * @param {Array} [linkedEvents=[]] - Associated events.
   * @param {string} [traceId=uuidv4()] - The unique identifier for the transaction.
   */
  constructor(
    type,
    site,
    payload,
    id = uuidv4(),
    timestamp = new Date(),
    delay = 0,
    linkedEvents = [],
    traceId = uuidv4()
  ) {
    this.id = id;
    this.timestamp = timestamp;
    this.site = site;
    this.type = type;
    this.payload = payload;
    this.delay = delay;
    this.traceId = traceId;
    this.linkedEvents = linkedEvents;
  }

  /**
   * Getter for the Builder class that allows to create an Event object using the Builder Design Pattern.
   *
   * @returns {Builder} - The Builder for the Event class.
   */
  static get Builder() {
    class Builder {
      /**
       * Method to set 'linkedEvents' property.
       *
       * @param {Array} linkedEvents - The linked events.
       * @returns {Builder} - The Builder instance.
       */
      withLinkedEvents(linkedEvents) {
        this.linkedEvents = linkedEvents;
        return this;
      }

      /**
       * Method to set 'type' property.
       *
       * @param {EventType|string} type - Event type.
       * @returns {Builder} - The Builder instance.
       */
      withType(type) {
        this.type = type;
        return this;
      }

      /**
       * Method to set 'site' property.
       *
       * @param {Site} site - Website to be crawled.
       * @returns {Builder} - The Builder instance.
       */
      withSite(site) {
        this.site = site;
        return this;
      }

      /**
       * Method to set 'payload' property.
       *
       * @param {object} payload - Additional information related to the event.
       * @returns {Builder} - The Builder instance.
       */
      withPayload(payload) {
        this.payload = payload;
        return this;
      }

      /**
       * Method to set 'id' property.
       *
       * @param {string} id - The event identifier.
       * @returns {Builder} - The Builder instance.
       */
      withId(id) {
        this.id = id;
        return this;
      }

      /**
       * Method to set 'timestamp' property.
       *
       * @param {Date} timestamp - Time when the event is created.
       * @returns {Builder} - The Builder instance.
       */
      withTimestamp(timestamp) {
        this.timestamp = timestamp;
        return this;
      }

      /**
       * Method to set 'delay' property.
       *
       * @param {number} delay - The delay time in minutes.
       * @returns {Builder} - The Builder instance.
       */
      withDelay(delay) {
        this.delay = delay;
        return this;
      }

      /**
       * Method to set 'traceId' property.
       *
       * @param {string} traceId - The trace id for the event.
       * @returns {Builder} - The Builder instance.
       */
      withTraceId(traceId) {
        this.traceId = traceId;
        return this;
      }

      /**
       * Method to build a new Event object with the properties set on the Builder.
       *
       * @returns {Event} - The new Event object.
       */
      build() {
        return Event.of(this);
      }
    }

    return Builder;
  }

  static get Clone() {
    class Clone {
      constructor(event) {
        this.event = Clone.clone(event);
        this.originId = event.id;
      }

      /**
       * Method to clone event and maintain the necessary properties such as `site`, `id`, `traceId`, `delay`, `linkedEvents` and `date`
       *
       * @param {Event} event Old event
       * @returns {Event} New event
       */
      static clone(event) {
        if (!(event instanceof Event)) {
          throw new Error("Invalid event object");
        }

        return new Event.Builder()
          .withDelay(event.delay)
          .withLinkedEvents(event.linkedEvents)
          .withTimestamp(event.timestamp)
          .withTraceId(event.traceId)
          .withSite(event.site)
          .build();
      }

      /**
       * Set the type of the event
       *
       * @param {EventType} type
       * @returns {Clone}
       */
      setType(type) {
        if (!Object.values(EventType).includes(type)) {
          throw new Error("Invalid event type object");
        }
        this.event.type = type;
        return this;
      }

      /**
       * Set the payload of the event
       *
       * @param {Request|Response} payload
       * @returns {Clone}
       */
      setPayload(payload) {
        if (!(payload instanceof Request) && !(payload instanceof Response)) {
          throw new Error("Invalid payload object");
        }
        this.event.payload = payload;
        return this;
      }

      /**
       * Use this function to clone the event but keep the same id of the original event
       *
       * This function should ONLY be used when creating a `Response` event from a
       * `Request` event to maintain consistency between the id and the `linkedEvents`.
       */
      withSameId() {
        this.event.id = this.originId;
        return this;
      }

      /**
       * Build the new event
       *
       * @returns {Event}
       */
      build() {
        return this.event;
      }
    }

    return Clone;
  }
}

module.exports = Event;
