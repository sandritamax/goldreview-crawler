const StrategyCrawler = require("../strategy-crawler");
const Event = require('../../../common/model/Event');
const EventType = require("../../../common/model/EventType");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const Response = require("../../../common/model/Response");
const PaginationService = require("../pagination-service");
const Review = require("../../../common/model/Review");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const FetchException = require("../exceptions/fetch-exception");
const CaptchaException = require("../exceptions/captcha-exception");
const { logger } = require("../../../common/utils/utils");
const { requestHeaders, cleanUrl, getRequest } = require("../../utils/utils");
const { linkEvents } = require("../../../common/utils/utils");

const MAX_REVIEWS = 30;

class HeadoutStrategy extends StrategyCrawler {
  async executeSite(event) {
    logger.debug(event, "starting to crawl Headout - Site event");
    
    const { newEvent, amountOfPages } = await this.#dataFetch(event);

    let events = [];
    if (event.site.history > HistoryNumber.DEFAULT) {
      events = PaginationService.getPaginatedEvents(event, newEvent.payload.request, amountOfPages, this.#urlBuilder);
    }
    events.push(newEvent);

    linkEvents(events);
    
    return this.sendListOfEvents(events);
  }

  async executeRequest(event) {
    logger.debug(event, "starting to crawl Headout - Request event");
    
    const { newEvent } = await this.#dataFetch(event);

    return this.sendListOfEvents([newEvent]);
  }

  async #dataFetch(event) {
    logger.debug(event, `starting to fetch`);
    
    const request = getRequest(event, this.#urlBuilder);

    const json = await fetch(request.url, { headers: requestHeaders })
      .then((response) => {
        if (response.status === 403 || response.status === 401) {
          logger.error(event, `We have found captcha in ${url}, sending message to try again`);
          throw new CaptchaException(`We have found captcha in ${url}, sending message to try again`, event);
        }

        return response.json()
      }).then((json) => {
        return {
          items: json.items,
          amount: this.#getAmount(json.total),
        }
      }).catch((error) => {
        if (error instanceof CaptchaException) {
          throw error;
        }
        throw new FetchException(`error trying to obtain data: ${error}`, event);
      });

    if (json.items.length <= 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour", event);
    }

    const reviews = json.items.map((obj) => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(obj.content ?? undefined)
        .withDate(obj.reviewTime ? new Date(obj.reviewTime) : undefined)
        .withRating(obj.rating ?? undefined)
        .withGotFrom(obj.nonCustomerName ?? "Headout traveler")
        .withStreamId(event.site.stream_id)
        .withTourId(event.site.tour_id)
        .withCompanyId(event.site.company_id)
        .build();
    });

    logger.debug(event, `amount of reviews: ${reviews?.length}`)
    
    const response = new Response.Builder()
      .withRequest(request)
      .withReviews(reviews)
      .build();

    const newEvent = new Event.Clone(event)
      .setType(EventType.RESPONSE)
      .setPayload(response)
      .withSameId()
      .build();
    
    return {
      newEvent: newEvent,
      amountOfPages: json.amount,
    }
  }

  #urlBuilder(url, offset = 0) {
    const urlCleaned = cleanUrl(url);
    const id = urlCleaned.match(/-(\d+)(\/*)$/)[1];
    return `https://api-ho.headout.com/api/v2/review/tour-group/id/${id}/?language=EN&limit=30&filter-type=TOP&offset=${offset * 30}`;
  }

  #getAmount(number) {
    if (number % MAX_REVIEWS === 0) {
      return (number / MAX_REVIEWS) - 1;
    }

    return Math.floor(number / MAX_REVIEWS);
  }
}

module.exports = { HeadoutStrategy };
