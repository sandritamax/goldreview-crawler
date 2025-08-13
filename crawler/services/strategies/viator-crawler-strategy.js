const SendEvent = require('../send-event-service');
const {dataFetch} = require("../../publisher/puppeteer-viator");
const {
	getRandomNumberBetween, isNullUndefined, linkEvents, timeout,
} = require(
    "../../../common/utils/utils");
const Response = require('../../../common/model/Response');
const { cleanUrl, getRequest, delay } = require('../../utils/utils');
const StrategyCrawlerPuppeter = require('../strategy-crawler-puppeter');
const NotFoundReviewsException = require('../exceptions/not-found-reviews-exception');
const Event = require('../../../common/model/Event');
const EventType = require('../../../common/model/EventType');
const Request = require('../../../common/model/Request');
const Review = require('../../../common/model/Review');
const HistoryNumber = require('../../../common/model/HistoryNumber');
const ViatorRequestBody = require('../../model/ViatorRequestBody');
const InterceptorTimeout = require('../exceptions/interceptor-timeout');

/**
 * @deprecated
 * This function has been deprecated.
 */
const viatorCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();
    const promises = [];

    let getPages = false;
    if (event.type === EventType.INIT_ALL) {
      getPages = true;
    }

    for (const body of event.payload) {
      const data = await dataFetch(body, getPages);
      promises.push(sqs.sendEventToQueue(event, data));
    }

    return Promise.all(promises);
  }
}

const PAGE_SIZE = 10;

class ViatorStrategy extends StrategyCrawlerPuppeter {
	responseInterceptors = {};
	pageNumber = 1;
	awaitUntilResolve;
	awaitUntilReject;

	async execute(event) {
		try {
			return await super.execute(event);
		} finally {
			this.responseInterceptors = {};
			this.pageNumber = 1;
			this.awaitUntilResolve = null;
			this.awaitUntilReject = null;
		}
	}

	async onSiteExecution (event, page, browser) {
		const request = getRequest(event);
		request.host = browser.host;
		const events = [];

		const awaitUntil = new Promise((resolve, reject) => {
			this.awaitUntilResolve = resolve;
			this.awaitUntilReject = reject;
		});

		await this.goToPage(page, cleanUrl(request.url), event, browser);
		await this.hasReviews(page, event);

		await Promise.race([awaitUntil, timeout(this.puppeteerConfiguration.puppeteer.timeout, () => {
			let keys = Object.keys(this.responseInterceptors);
			if (keys.length <= 0 || isNullUndefined(this.responseInterceptors[keys[0]])) {
				throw new InterceptorTimeout('Error to get values from interceptor', event, browser.host);
			}
		})]);

		let keys = Object.keys(this.responseInterceptors);
		if (keys.length <= 0 || isNullUndefined(this.responseInterceptors[keys[0]])) {
			throw new NotFoundReviewsException('Not found reviews for this tour', event);
		}

		if (event.site.history !== HistoryNumber.DEFAULT) {

			const totalPages = this.responseInterceptors[keys[0]].totalReviewPages;

			events.push(...this.createPaginationEvents(event, request, totalPages));

			if(totalPages >= 2) {
				await this.iteratePages(page, 2, totalPages < PAGE_SIZE ? totalPages : PAGE_SIZE - 1);
			}
		}
		const rawReviews = Object.values(this.responseInterceptors).map(json => json.viatorReviews).flat();

		const eventResponse = this.makeResponseEvent(event, request, rawReviews);
		events.push(eventResponse);

		linkEvents(events);

		return events;
	}

	makeResponseEvent (event, request, viatorReviews) {
		const reviews = viatorReviews.map(reviewRaw => {
			return new Review.Builder()
			.withUrl(event.site.url)
			.withText(reviewRaw.text)
			.withDate(reviewRaw.publishedAt)
			.withRating(reviewRaw.rating)
			.withProductId(reviewRaw.reviewId)
			.withProductName(reviewRaw.title)
			.withGotFrom(reviewRaw.user.nickName)
			.withStreamId(event.site.stream_id)
			.withTourId(event.site.tour_id)
			.withCompanyId(event.site.company_id)
			.build();
		});

		const response = new Response.Builder()
		.withRequest(request)
		.withReviews(reviews)
		.build();

		return new Event.Clone(event)
    .withSameId()
		.setType(EventType.RESPONSE)
		.setPayload(response)
		.build();
	}

	async iteratePages (page, start, end) {
		this.pageNumber = start;
		let button;
		while (this.pageNumber <= end) {
			button = await page.$(
				'div[class^="paginationContainer"] > [class^="navigationItem"]:not([class^="navigationItem"]:first-child)');
			if (isNullUndefined(button)) {
				const buttons = Array.from(await page.$$('[class^="paginationContainer"] button:not([class*="selected"])'));
				button = buttons[getRandomNumberBetween(0, buttons.length - 1)];
			}
			await button.click();
			await delay(getRandomNumberBetween(1000, 3000));
		}
	}

	createPaginationEvents (event, request, totalPages) {
		const chunks = [];
		for (let i = PAGE_SIZE; i < totalPages; i += PAGE_SIZE) {
			const end = Math.min(i + PAGE_SIZE - 1, totalPages);
			const newRequest = Request.of(request);
			newRequest.body = new ViatorRequestBody.Builder()
			.withPageStart(i)
			.withPageFinish(end)
			.build();

			chunks.push(new Event.Clone(event)
			.setType(EventType.REQUEST)
			.setPayload(newRequest)
			.build());
		}
		return chunks;
	}

	async onRequestExecution (event, page, browser) {
		const request = getRequest(event);
		const body = ViatorRequestBody.of(request.body);
		this.pageNumber = body.pageStart;

		await this.goToPage(page, cleanUrl(request.url), event, browser);
		await this.hasReviews(page, event);
		await this.iteratePages(page, body.pageStart +1, body.pageFinish);

		const rawReviews = Object.values(this.responseInterceptors).map(json => json.viatorReviews).flat();
		const eventResponse = this.makeResponseEvent(event, request, rawReviews);
		return [eventResponse];
	}

	async hasReviews (page, event) {
		const button = await page.$('[data-automation="title-review-link"]');
		if (!button) {
			throw new NotFoundReviewsException('Not found reviews for this tour', event);
		}
		await button.click();
	}

	/**
	 * This function enable the request and response interception
	 * @returns {boolean}
	 */
	intercept () {
		return true;
	}

	async interceptOnResponse (event, page, response) {
		if (response.request().url().includes('ajax/reviews/product')) {
			const body = await response.json();
			const key = response.request().url() + '/' + body.pageNumber;
			const jsonResponse = this.responseInterceptors[key];
			if (isNullUndefined(jsonResponse)) {
				this.responseInterceptors[key] = await response.json();
				this.pageNumber++;
				if (this.awaitUntilResolve) {
					this.awaitUntilResolve(this.responseInterceptors[key]);
				}
			}
		}
	}

	async interceptOnRequest (event, page, request) {
		if (request.url().includes('ajax/reviews/product')) {
			const body = JSON.parse(request.postData());
			body.pageNumber = this.pageNumber;
			await request.continue({
				postData: JSON.stringify(body),
			});
		} else {
			return request.continue();
		}
	}
}

module.exports = {viatorCrawlerStrategy, ViatorStrategy};