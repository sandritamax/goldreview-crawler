const SendEvent = require("../send-event-service");
const { dataFetch, getId, getPages } = require('../../publisher/puppeteer-musement');
const Event = require('../../../common/model/Event');
const Review = require('../../../common/model/Review');
const Request = require('../../../common/model/Request');
const Response = require('../../../common/model/Response');
const EventType = require("../../../common/model/EventType");
const HistoryNumber = require('../../../common/model/HistoryNumber');
const StrategyCrawler = require('../strategy-crawler');
const PaginationService = require("../pagination-service");
const FetchException = require('../exceptions/fetch-exception');
const NotFoundReviewsException = require('../exceptions/not-found-reviews-exception');
const cheerio = require('cheerio');
const fetchClient = require('../../gateway/fetch-client');
const { cleanUrl } = require('../../utils/utils');
const { isNullUndefined, linkEvents, logger } = require('../../../common/utils/utils');

const MUSEMENT_API = 'https://fe-apiproxy.musement.com/activities';
const headers = {
	'X-Musement-Application': 'musement_com-si3tehmi91',
	'X-Musement-Version': '3.4.0'
};
const PAGE_AMOUNT = 50;
const RATING_SCALE = 10;

class MusementStrategy extends StrategyCrawler {

	async executeSite (event) {
		logger.debug(event, 'Musument getting information about the site');
		const productId = await this.getId(event, cleanUrl(event.site.url));

		let reviewsAmount = await this.getAmountReviews(event, productId);
		if (isNullUndefined(reviewsAmount) || reviewsAmount <= 0) {
			throw new NotFoundReviewsException(`Not found reviews for ${event.site.url}`, event);
		}

		if (event.site.history === HistoryNumber.DEFAULT) {
			reviewsAmount = PAGE_AMOUNT;
		}
		logger.debug(event, 'Amount of reviews to read', reviewsAmount);

		const events = [];
		for (let pageNumber = 1, i = 0; i < reviewsAmount; pageNumber++, i += PAGE_AMOUNT) {
			const request = new Request.Builder()
        .withHeaders(headers)
        .withMethod('GET')
        .withUrl(`${MUSEMENT_API}/${productId}/reviews?limit=${PAGE_AMOUNT}&page=${pageNumber}&sort_by=NEWEST`)
        .build();

			const newEvent = new Event.Clone(event)
        .setType(EventType.REQUEST)
        .setPayload(request)
        .build();

			events.push(newEvent);
		}

		linkEvents(events);

		logger.debug(event, 'Events to send', JSON.stringify(events));
		return this.sendListOfEvents(events);
	}

	async executeRequest (event) {
		logger.debug(event, 'Getting reviews from Musement');
		const request = Request.of(event.payload);
		const reviews = await this.getReviews(event, request.url);

		const response = new Response.Builder()
      .withRequest(event.payload)
      .withReviews(reviews)
      .build();

		const newEvent = new Event.Clone(event)
      .setType(EventType.RESPONSE)
      .setPayload(response)
      .withSameId()
      .build()

		logger.debug(event, 'Event with reviews', JSON.stringify(newEvent));

		return this.sendListOfEvents([newEvent]);
	}

	async getReviews (event) {
		const request = Request.of(event.payload);
		const rawReviews = await fetchClient(event, request.url, { headers: request?.headers ?? headers })
		  .then((response) => response.json());

		return rawReviews.map(review => {
			return new Review.Builder()
        .withUrl(event.site.url)
        .withText(review?.comment ?? '')
        .withDate(review?.date)
        .withRating(this.normalizeRating(review?.rating_value ?? 0, RATING_SCALE))
        .withProductId(review?.uuid)
        .withGotFrom(review?.customer_nick_name ?? 'Anonymous')
        .withStreamId(event.site.stream_id)
        .withTourId(event.site.tour_id)
        .withCompanyId(event.site.company_id)
        .build();
		});
	}

	async getAmountReviews (event, productId) {
		const statistics = await fetchClient(event, `${MUSEMENT_API}/${productId}/reviews/statistics`, { headers: headers })
		  .then(response => response.json());

		return statistics.reviews_number;
	}

	async getId (event, url) {
		const responseBody = await fetchClient(event, url, { headers: headers })
		  .then((response) => response.text());

		const $ = cheerio.load(responseBody);
		const tag = $('script[data-hid="meta-schema-product"]').html();
		let json;
		try {
			json = JSON.parse(tag);
		} catch (jsonError) {
			throw new FetchException('Error parsing JSON', event);
		}
		return json.sku;
	};
}

/**
 * @deprecated
 */
const musementCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();
    const promises = [];

    if (event.type !== EventType.PAGE) {
      event.payload = await payloadBuilder(event.payload);

      if (event.type === EventType.INIT_ALL) {
        const pages = await getPages(event.payload[0].url);
        const events = PaginationService.getPaginationEvents(event, pages, callback);
        await Promise.all(
          events.map((element) => sqs.sendEventToOrchestrator(element))
        );
      }

      for (const item of event.payload) {
        item.url = `${item.url}reviews?limit=10&page=1`;
        const data = await dataFetch(item);
        promises.push(sqs.sendEventToQueue(event, data));
      }
    } else {
      for (const body of event.payload) {
        const data = await dataFetch(body);
        promises.push(sqs.sendEventToQueue(event, data));
      }
    }

    return Promise.all(promises);
  }
};

const callback = (url, page) => `${url}reviews?limit=10&page=${page + 1}`;

const payloadBuilder = async (payload) => {
  return Promise.all(
    payload.map(async (item) => {
      return {
        ...item,
        url: await urlBuilder(item.url)
      }
    })
  );
};

const urlBuilder = async (url) => {
  const id = await getId(url);
  return `${MUSEMENT_API}${id}/`;
}

module.exports = { musementCrawlerStrategy, MusementStrategy };
