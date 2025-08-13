const Event = require('../../../common/model/Event');
const EventType = require('../../../common/model/EventType');
const SendEvent = require('../send-event-service');
const { dataFetch } = require('../../publisher/puppeteer-klook');
const StrategyCrawler = require('../strategy-crawler');
const Review = require("../../../common/model/Review");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const Response = require("../../../common/model/Response");
const PaginationService = require("../pagination-service");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const { logger } = require("../../../common/utils/utils");
const { requestHeaders, getRequest } = require("../../utils/utils");
const { linkEvents } = require("../../../common/utils/utils"); 
const fetchClient = require("../../gateway/fetch-client");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");

const API_URL = "https://www.klook.com/v1/experiencesrv/activity/component_service/activity_reviews_list";
const OTHER_PARAMETERS = "star_num=&lang=&sort_type=1&only_image=false&sub_category_id=2&k_currency=EUR&preview=0";
const MAX_REVIEWS = 10;

class KlookStrategy extends StrategyCrawler {
  async executeSite(event) {
    logger.debug(event, "starting to crawl Klook - Site event");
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
    logger.debug(event, "starting to crawl Klook - Request event");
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
        return {
          items: json.result.item,
          amount: this.#getAmount(json.result.total),
        }
      });

    if (event.type === EventType.SITE && json.items.length <= 0) {
      throw new NotFoundReviewsException("Not found reviews for this tour", event);
    }

    const reviews = json.items.map((obj) => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(obj.body ?? '')
        .withDate(obj.date ? new Date(obj.date) : new Date())
        .withRating(this.normalizeRating(obj.rating,100) ?? 0)
        .withGotFrom(obj.reviewer ?? "Klook traveler")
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
    const id = url.match(/activity\/(\d+)/)[1];
    const language = url.match(/^https:\/\/www\.klook\.com\/([a-zA-Z]+(?:-[a-zA-Z]+)?)\//)[1].replace('-', '_');
    
    return `${API_URL}?activity_id=${id}&page=${page + 1}&limit=${MAX_REVIEWS}&k_lang=${language.replace("-", "_")}&${OTHER_PARAMETERS}`;
  }

  #getAmount(number) {
    if (typeof number !== 'number') {
      throw Error("The parameter number must be integer");
    }

    if (number < MAX_REVIEWS) {
      return 0;
    }

    return Math.ceil(number / MAX_REVIEWS);
  }
}

/**
 * @deprecated
 */
const klookCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();
    const promises = [];

    if (event.type !== EventType.PAGE) { 
      event.payload = payloadBuilder(event.payload);
    }

    if (event.type === EventType.INIT_ALL) {
      const data = await dataFetch(event.payload[0], true);
      
      if (data.pages) {
        const paginationEvents = pagination(event, data.pages);
        for (const pageEvent of paginationEvents) {
          promises.push(sqs.sendEventToOrchestrator(pageEvent));
        }
      }

      promises.push(sqs.sendEventToQueue(event, data));
      return Promise.all(promises);
    }

    for (const body of event.payload) {
      const data = await dataFetch(body);
      promises.push(sqs.sendEventToQueue(event, data));
    }

    return Promise.all(promises);
  }
};

const pagination = (event, pages) => {
  const events = [];
  const max = 10;

  while (pages > 0) {
    const limit = Math.min(pages, max);
    const payload = Array.from({ length: limit }, (_, i) => {
      const pageNum = pages - i;
      if (pageNum !== 1) {
        const url = urlBuilder(event.site.url, pageNum);
        return {
          name: "page",
          url: url
        };
      }
    });

    events.push(new Event(EventType.PAGE, event.site, payload));

    pages -= limit;
  }

  return events;
}

const urlBuilder = (url, page = 1) => {
  const id = url.match(/activity\/(\d+)/)[1];
  const language = url.match(/^https:\/\/www\.klook\.com\/([a-zA-Z]+(?:-[a-zA-Z]+)?)\//)[1].replace('-', '_');
  
  return `https://www.klook.com/v1/experiencesrv/activity/component_service/activity_reviews_list?activity_id=${id}&page=${page}&limit=8&star_num=&lang=&sort_type=1&only_image=false&sub_category_id=2&k_lang=${language.replace("-", "_")}&k_currency=EUR&preview=0`;
};



const payloadBuilder = (payload) => {
  return payload.map((body) => ({
    ...body,
    url: urlBuilder(body.url)
  }));
};

module.exports = { klookCrawlerStrategy, KlookStrategy };