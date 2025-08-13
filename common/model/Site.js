const { isNullUndefined } = require("../utils/utils");
const HistoryType = require("./HistoryNumber");

class Site {
  url;
  source;
  stream_id;
  tour_id;
  company_id;
  history;

  /**
   * Constructor for creating a new instance of the Site object.
   *
   * @param {string} url - The URL associated with the object.
   * @param {SiteSource} source - Name of website, needed to set crawler strategy.
   * @param {number} stream_id - The id of the stream.
   * @param {number} tour_id - The id of the tour.
   * @param {number} company_id - The id of the company.
   * @param {number|HistoryType} [history] - the amount of page that should read
   *
   * @return {Site} - A new instance of the Page object.
   */
  constructor(url, source, stream_id, tour_id, company_id, history) {
    this.url = url;
    this.name = source;
    this.source = source;
    this.stream_id = stream_id;
    this.tour_id = tour_id;
    this.company_id = company_id;
    this.history = isNullUndefined(history) ? HistoryType.DEFAULT : history;
  }

  /**
   * The `Builder` class is used to construct a `Site` object with optional properties.
   *
   * @return {Object} - An object representing the `Builder` class.
   */
  static get Builder() {
    class Builder {
      /**
       * Set the URL for the site being built.
       *
       * @param {string} url - The URL to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withUrl(url) {
        this.url = url;
        return this;
      }

      /**
       * @deprecated This field is deprecated and might be removed in future versions.
       * Set the name for the site being built.
       *
       * @param {string} name - The name to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withName(name) {
        //TODO remove
        this.name = name;
        this.source = name;
        return this;
      }

      /**
       * Set the source for the site being built.
       *
       * @param {string} source - The source to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withSource(source) {
        //TODO remove
        this.name = source;
        this.source = source;
        return this;
      }

      /**
       * Set the stream ID for the site being built.
       *
       * @param {number} stream_id - The stream ID to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withStreamId(stream_id) {
        this.stream_id = stream_id;
        return this;
      }

      /**
       * Set the tour ID for the site being built.
       *
       * @param {number} tour_id - The tour ID to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withTourId(tour_id) {
        this.tour_id = tour_id;
        return this;
      }

      /**
       * Set the company ID for the site being built.
       *
       * @param {number} company_id - The company ID to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withCompanyId(company_id) {
        this.company_id = company_id;
        return this;
      }

      /**
       * Set the history type for the site being built.
       *
       * @param {HistoryType} history - The history type to set.
       * @return {Builder} The Builder instance for chaining.
       */
      withHistory(history) {
        this.history = history;
        return this;
      }

      /**
       * Build and return the Site object based on the properties set.
       *
       * @return {Site} The new Site object.
       */
      build() {
        return new Site(this.url, this.name, this.stream_id, this.tour_id, this.company_id, this.history);
      }
    }

    return Builder;
  }

  static of(obj) {
    if (typeof obj !== "object" || obj === null) {
      throw new Error("Expected object");
    }

    const { url, source, stream_id, tour_id, company_id, history } = obj;
    return new Site(url, source, stream_id, tour_id, company_id, history);
  }
}

module.exports = Site;
