const SendEvent = require("../send-event-service");
const { dataFetch } = require('../../publisher/puppeteer-tiqets');
const StrategyCrawler = require("../strategy-crawler");
const Event = require('../../../common/model/Event');
const EventType = require("../../../common/model/EventType");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const Response = require("../../../common/model/Response");
const PaginationService = require("../pagination-service");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const Review = require("../../../common/model/Review");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const { logger } = require("../../../common/utils/utils");
const { requestHeaders, getRequest } = require("../../utils/utils");
const { linkEvents } = require("../../../common/utils/utils"); 
const fetchClient = require("../../gateway/fetch-client");

const API_URL = "https://www.tiqets.com/web_api/reviews/product";
const MAX_REVIEWS = 20;
const OTHER_PARAMETERS = "sortField=date&sortDirection=desc";

class TiqetsStrategy extends StrategyCrawler {
  async executeSite(event) {
    logger.debug(event, "starting to crawl Headout - Site event");
    const sqs = await SqsQueueGateway.getInstance();
    
    const { newEvent, amountOfPages } = await this.#dataFetch(event);

    let events = [];
    if (event.site.history > HistoryNumber.DEFAULT) {
      events = PaginationService.getPaginatedEvents(event, newEvent.payload.request, amountOfPages, this.#urlBuilder);
    }
    events.push(newEvent);

    linkEvents(events);
    
    const promises = events.map(ev => sqs.sendMessageToOrchestrator(ev));    
    return Promise.all(promises);
  }

  async executeRequest(event) {
    logger.debug(event, "starting to crawl Headout - Request event");
    const sqs = await SqsQueueGateway.getInstance();
    
    const { newEvent } = await this.#dataFetch(event);

    return sqs.sendMessageToOrchestrator(newEvent);
  }

  async #dataFetch(event) {
    logger.debug(event, `starting to fetch`);
    
    const request = getRequest(event, this.#urlBuilder);

    const json = await fetchClient(event, request.url, { headers: requestHeaders })
      .then((response) => response.json())
      .then((json) => {
        if (json.reviews.length <= 0) {
          throw new NotFoundReviewsException("Not found reviews for this tour", event);
        }

        return {
          items: json.reviews,
          amount: this.#getAmount(json.pagination.total),
        }
      });

    const reviews = json.items.map((obj) => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(obj.body ?? '')
        .withDate(obj.date ? new Date(obj.date) : new Date())
        .withRating(obj.rating ?? 0)
        .withGotFrom(obj.reviewer ?? "Tiqets traveler")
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

  #urlBuilder(url, page = 0) {
    const productId = TiqetsStrategy.extractProductId(url);
    const lang = TiqetsStrategy.extractLanguage(url)
    return `${API_URL}/${productId}?page=${page + 1}&pageSize=${MAX_REVIEWS}&language=${lang}&${OTHER_PARAMETERS}`;
  }

  static extractProductId(url) {
    const urlObj = new URL(url);
    const lastPart = urlObj.pathname.split('-').pop();
    const productId = lastPart.replace('/', '');
    const id = productId.split('p')[1];
    return id;
  }
  
  static extractLanguage(url) {
    const urlObj = new URL(url);
    return urlObj.pathname.split('/')[1];
  }

  #getAmount(number) {
    if (typeof number !== 'number') {
      throw Error("The parameter number must be integer");
    }

    if (number < MAX_REVIEWS) {
      return 0;
    }
    if (number % MAX_REVIEWS === 0) {
      return (number / MAX_REVIEWS) - 1;
    }

    return Math.floor(number / MAX_REVIEWS);
  }
}

/**
 * @deprecated
 */
const tiqetsCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();
    const promises = []

    const response = await dataFetch(event.payload);
    promises.push(sqs.sendEventToQueue(event, response));

    return Promise.all(promises)
  }
};

module.exports = { tiqetsCrawlerStrategy, TiqetsStrategy };