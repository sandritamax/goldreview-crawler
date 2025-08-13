const SendEvent = require('../send-event-service');
const { dataFetch } = require('../../publisher/puppeteer-getyourguide');
const Event = require('../../../common/model/Event');
const Review = require("../../../common/model/Review");
const Response = require("../../../common/model/Response");
const EventType = require("../../../common/model/EventType");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const StrategyCrawler = require("../strategy-crawler");
const PuppeteerClient = require("../../publisher/puppeteer-client");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const PaginationService = require("../pagination-service");
const TimeoutException = require("../exceptions/interceptor-timeout");
const CaptchaException = require("../exceptions/captcha-exception");
const ConnectionException = require("../exceptions/connection-exception");
const MalformedUrlException = require("../exceptions/malformed-url-exception");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const { cleanUrl, getRequest } = require("../../utils/utils");
const { linkEvents, logger } = require("../../../common/utils/utils");
const fetchClient = require("../../gateway/fetch-client");

const API_URL = "https://travelers-api.getyourguide.com/activities";
const OTHER_PARAMS = "sort=date:desc";
const MAX_REVIEWS = 20;


class GetyourguideStrategy extends StrategyCrawler {
  async executeSite(event) {
    logger.debug(event, "Starting to crawl GetYourGuide - Site event");
    const sqs = await SqsQueueGateway.getInstance();
    
    const { newEvent, amountOfPages } = await this.#searchOnRequest(event);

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
    logger.debug(event, "Starting to crawl GetYourGuide - Request event");
    const sqs = await SqsQueueGateway.getInstance();
    
    const { newEvent } = await this.#searchOnRequest(event);

    return sqs.sendMessageToOrchestrator(newEvent);
  }

  async #searchOnRequest(event) {
    logger.debug(event, `Starting to fetch`);
    
    const request = getRequest(event, this.#urlBuilder);
    const options = {
      method: 'GET',
      cache: 'no-cache',
      keepalive: true
    }

    const json = await fetchClient(event, request.url, options)
      .then((response) => response.json())
      .then((json) => {
        if (json.reviews.length <= 0) {
          throw new NotFoundReviewsException("Not found reviews for this tour", event);
        }

        return {
          items: json.reviews,
          amount: this.#getAmount(json.totalCount),
        }
      }).catch(async(error) => {
        console.log('error:', error);
        const puppeteerResponse = await this.#searchOnPuppeteer(event, request.url);
        return {
          items: puppeteerResponse.reviews,
          amount: this.#getAmount(puppeteerResponse.totalCount),
        }
      });

    const reviews = json.items.map((obj) => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(obj.message ?? undefined)
        .withDate(obj.created ? new Date(obj.created) : undefined)
        .withRating(obj.rating ?? undefined)
        .withGotFrom(obj.author.fullName ?? "GetYourGuide traveler")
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

  async #searchOnPuppeteer(event, url) {
    logger.debug(event, 'Start on Puppeteer');
    const puppeteer = await PuppeteerClient.getInstance();
		this.puppeteerConfiguration = puppeteer.configuration;
    const options = {
      timeout: this.puppeteerConfiguration.puppeteer.timeout,
    };
    const hosts = event?.request?.hosts;
		let browser;
		let page;
    let response;

		try {
			browser = await puppeteer.getBrowser(hosts).catch((error) => {
				if (error instanceof TimeoutException) {
					throw new ConnectionException('Connection timeout', event, error.host);
				} else {
					console.log(error);
					throw new ConnectionException(error, event, error.host);
				}
			});
			page = await browser.newPage();
      const pageResponse = await page.goto(url, options)
        .catch((error) => {
          logger.error(event, `This url is not valid ${url}: ${error}`);
          throw new MalformedUrlException(`This url is not valid ${url}`, event);
        });

      if (pageResponse.status() === 403 || pageResponse.status() === 401) {
        logger.error(event, `We have found captcha in ${url}, sending message to try again`);
        throw new CaptchaException(
          `We have found captcha in ${url}, sending message to try again`, event, browser.host
        );
      }

      response = await pageResponse.json();

		} finally {
			await page?.close();
			await browser?.disconnect();
			logger.debug(event, 'Puppeter disconnected');
		}

    return response;
  }

  #urlBuilder(url, offset = 0) {
    const id = cleanUrl(url).match(/(\d+)(?!.*\d+)/)[1];
    return `${API_URL}/${id}/reviews?limit=${MAX_REVIEWS}&offset=${offset * MAX_REVIEWS}&${OTHER_PARAMS}`;
  }

  #getAmount(number) {
    if (number % MAX_REVIEWS === 0) {
      return (number / MAX_REVIEWS) - 1;
    }

    return Math.floor(number / MAX_REVIEWS);
  }
}

/**
 * @deprecated
 */
const getyourguideCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();

    if (event.type !== EventType.PAGE) {
      event.payload.forEach((body) => {
        body.url = urlBuilder(cleanUrl(body.url));
      });

      event.site.url = cleanUrl(event.site.url);
    }

    if (event.type === EventType.INIT_ALL) {
      const data = await dataFetch(event.payload[0]);

      if (data.amount) {
        const events = PaginationService.getPaginationEvents(event, data.amount, urlBuilder);
        await Promise.all(
          events.map((element) => sqs.sendEventToOrchestrator(element))
        );
      }

      return sqs.sendEventToQueue(event, data);
    }

    const promises = [];
    for (const body of event.payload) {
      const data = await dataFetch(body);
      promises.push(sqs.sendEventToQueue(event, data));
    }

    return Promise.all(promises);
  }
};

const urlBuilder = (url, offset = 0) => {
  const id = url.match(/(\d+)(?!.*\d+)/)[1];
  return `https://travelers-api.getyourguide.com/activities/${id}/reviews?limit=9&offset=${offset * 9}&sort=date:desc`;
}

module.exports = { getyourguideCrawlerStrategy, GetyourguideStrategy };