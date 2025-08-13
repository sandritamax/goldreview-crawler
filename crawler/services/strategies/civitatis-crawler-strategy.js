const Event = require('../../../common/model/Event');
const Review = require("../../../common/model/Review");
const Response = require("../../../common/model/Response");
const EventType = require("../../../common/model/EventType");
const SendEvent = require("../send-event-service");
const HistoryNumber = require('../../../common/model/HistoryNumber');
const StrategyCrawler = require('../strategy-crawler');
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const PaginationService = require("../pagination-service");
const NotFoundReviewsException = require('../exceptions/not-found-reviews-exception');
const cheerio = require('cheerio');
const fetchClient = require('../../gateway/fetch-client');
const { linkEvents } = require('../../../common/utils/utils');
const { dataFetch } = require("../../publisher/puppeteer-civitatis");
const { cleanUrl, getRequest, requestHeaders } = require('../../utils/utils');
const { logger } = require("../../../common/utils/utils");

const LANGUAGES = {
	es: 'opiniones',
	ar: 'opiniones',
	mx: 'opiniones',
	en: 'reviews',
	it: 'opinioni',
	br: 'opinioes',
	pt: 'opinioes',
};

class CivitatisStrategy extends StrategyCrawler {
	async executeSite (event) {
    const sqs = await SqsQueueGateway.getInstance();
		const events = [];

		const request = getRequest(event, this.buildUrl); 
		const htmlRaw = await this.getPageReviews(event, request);
    events.push(this.extractReviews(event, request, htmlRaw));
    
		if (event.site.history === HistoryNumber.TOTAL) {
			const totalPages = this.getAmountOfPages(htmlRaw);

			events.push(...PaginationService.getPaginatedEvents(event, request, totalPages, (url, i) => {
				return `${this.buildUrl(url)}${i + 1}`;
			}));
		}

		linkEvents(events);
    
    const promises = events.map((event) => sqs.sendMessageToOrchestrator(event));
		return Promise.all(promises);
	}

	async executeRequest (event) {
    const sqs = await SqsQueueGateway.getInstance();

		const request = getRequest(event);
		const htmlRaw = await this.getPageReviews(event, request);
    const newEvent = this.extractReviews(event, request, htmlRaw);

    return sqs.sendMessageToOrchestrator(newEvent);
	}

	async getPageReviews(event, request) {
		return fetchClient(event, request.url, { headers: request.headers ?? requestHeaders })
		  .then((response) => response.text());
	}

  extractReviews (event, request, html) {
		const $ = cheerio.load(html);
		const htmlReviews = $('div[class="o-container-opiniones-small"]');
		if (!htmlReviews || htmlReviews.length <= 0) {
			throw new NotFoundReviewsException('Not found reviews for this tour');
		}

		const reviews = htmlReviews.map((_, element) => {
      const rating = $(element).find('.m-rating__stars__full').text() || '';
			const date = $(element).find('.a-opiniones-date')?.text() || '';
			const name = $(element).find('.opi-name')?.text() || '';
      $(element).find('.container-opinion-txt p:first-child')?.find('a').remove()
			const comment = $(element).find('.container-opinion-txt p:first-child')?.html() || '';

      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(comment?.trim() ?? '')
        .withDate(new Date(date.replace(/\s/g,'').replace(/\//g,' ')))
        .withRating(this.normalizeRating(parseInt(rating), 10) ?? 0)
        .withGotFrom(name.trim() ?? "Civitatis traveler")
        .withStreamId(event.site.stream_id)
        .withTourId(event.site.tour_id)
        .withCompanyId(event.site.company_id)
        .build();
		}).get();

    logger.debug(event, `amount of reviews: ${reviews?.length}`);
    
    const response = new Response.Builder()
      .withRequest(request)
      .withReviews(reviews) 
      .build();

    const newEvent = new Event.Clone(event)
      .setType(EventType.RESPONSE)
      .setPayload(response)
      .withSameId()
      .build();

		return newEvent;
	}

	getAmountOfPages (response) {
		const $ = cheerio.load(response);
		const hasMoreReviews = !!$('.o-pagination').length;
		if (hasMoreReviews) {
			return parseInt($('.o-pagination__center > a:last-child').attr('data-page')) - 1;
		}
		return 0;
	}

	buildUrl(url, page = 0) {
    url = cleanUrl(url);
    
		if (!url.endsWith('/')) {
			url += '/';
		}

		const endsWithNumberRegex = /\/(\d{1,2})\/$/;
		let value = '';
		if (endsWithNumberRegex.test(url)) {
			value = url.match(endsWithNumberRegex)[1];
			url = url.slice(0, -value.length - 1);
		}

		const regex = /^https:\/\/www\.civitatis\.com\/([a-z]{2})\//;
		const match = url.match(regex);
		if (!match) {
			throw new Error('Invalid URL format');
		}

		const extension = LANGUAGES[match[1]];

		if (!url.endsWith(`${extension}/`)) {
			url += `${extension}/`;
		}
		return value ? `${url}${value}/${page + 1}` : url;
	}
}

/**
 * @deprecated
 */
const civitatisCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();

    if (event.type === EventType.INIT_ALL) {
      event.site.url = cleanUrl(event.site.url);
    }

    event.payload.forEach((body) => {
      body.url = urlBuilder(cleanUrl(body.url));
    });

    if (event.type === EventType.INIT_ALL) {
      const data = await dataFetch(event.payload[0], true);

      if (data.pages) {
        const events = PaginationService.getPaginationEvents(event, data.pages, callback);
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
  },
};

const callback = (url, page) => !url.endsWith("/") ? `${url}/${page}/` : `${url}${page}/`;

const urlBuilder = (url) => {
  const language = {
    es: "opiniones",
    ar: "opiniones",
    mx: "opiniones",
    en: "reviews",
    it: "opinioni",
    br: "opinioes",
    pt: "opinioes",
  };

  if (!url.endsWith("/")) {
    url += "/";
  }

  const endsWithNumberRegex = /\/(\d{1,2})\/$/;
  let value = "";
  if (endsWithNumberRegex.test(url)) {
    value = url.match(endsWithNumberRegex)[1];
    url = url.slice(0, -value.length - 1);
  }

  const regex = /^https:\/\/www\.civitatis\.com\/([a-z]{2})\//;
  const match = url.match(regex);
  if (!match) {
    throw new Error("Invalid URL format");
  }

  const extension = language[match[1]];

  if (!url.endsWith(`${extension}/`)) {
    url += `${extension}/`;
  }

  return value ? `${url}${value}/` : url;
};

module.exports = { CivitatisStrategy, civitatisCrawlerStrategy };
