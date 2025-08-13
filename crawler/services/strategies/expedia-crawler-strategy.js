const Event = require("../../../common/model/Event");
const Review = require('../../../common/model/Review');
const Request = require('../../../common/model/Request');
const Response = require('../../../common/model/Response');
const EventType = require('../../../common/model/EventType');
const SendEvent = require('../send-event-service');
const HistoryNumber = require("../../../common/model/HistoryNumber");
const InterceptorTimeout = require('../exceptions/interceptor-timeout');
const ExpediaRequestBody = require('../../model/ExpediaRequestBody');
const StrategyCrawlerPuppeter = require('../strategy-crawler-puppeter');
const MalformedUrlException = require("../exceptions/malformed-url-exception");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const { dataFetch } = require('../../publisher/puppeteer-expedia');
const { getRequest, cleanUrl } = require('../../utils/utils');
const { linkEvents, isNullUndefined, timeout } = require('../../../common/utils/utils');

const TOTAL_PAGE_SIZE = 99;
const ONE_PAGE_SIZE = 10;
const SORT = {
	selections: [
		{
			'id': 'sort',
			'value': 'REVIEWS_SORT_NEWEST_TO_OLDEST'
		}
	]
};

class ExpediaStrategy extends StrategyCrawlerPuppeter {
	response;
	awaitUntilResolve;
	awaitUntilReject;

	async execute(event) {
		try {
			return await super.execute(event);
		} finally {
			this.response = null;
			this.awaitUntilResolve = null;
			this.awaitUntilReject = null;
		}
	}

	async onSiteExecution (event, page, browser) {
		const request = getRequest(event);
		const events = [];

		request.body = new ExpediaRequestBody.Builder()
		.withPageSize(event.site.history === HistoryNumber.DEFAULT ? ONE_PAGE_SIZE : TOTAL_PAGE_SIZE)
		.withPageNumber(0)
		.withSort(SORT)
		.build();

		event.payload = request;

		const awaitUntil = new Promise((resolve, reject) => {
			this.awaitUntilResolve = resolve;
			this.awaitUntilReject = reject;
		});

		await this.goToPage(page, cleanUrl(request.url), event, browser);
    await this.checkEmptyPage(event, page, request);

		await Promise.race([awaitUntil, timeout(this.puppeteerConfiguration.puppeteer.timeout, () => {
			if (isNullUndefined(this.response)) {
				throw new InterceptorTimeout('Error to get values from interceptor', event, browser.host);
			}
		})]);

		const rawReviews = this.response[0]?.data?.activityReviews?.reviewsComponent?.comments;
		if(isNullUndefined(rawReviews) || rawReviews.length <= 0) {
			throw new NotFoundReviewsException('Not found reviews for this tour', event);
		}

		if (event.site.history !== HistoryNumber.DEFAULT) {

			const totalReviews = this.getReviewAmounts(event);
			const totalPages = Math.ceil(totalReviews / TOTAL_PAGE_SIZE);

			events.push(...this.createPaginationEvents(event, request, totalPages));
		}

		const eventResponse = this.makeResponseEvent(event, request, rawReviews);
		events.push(eventResponse);

		linkEvents(events);

		return events;
	}

	async onRequestExecution (event, page, browser) {
		const request = getRequest(event);

		const awaitUntil = new Promise((resolve, reject) => {
			this.awaitUntilResolve = resolve;
			this.awaitUntilReject = reject;
		});

		await this.goToPage(page, cleanUrl(request.url), event, browser);
    await this.checkEmptyPage(event, page, request);

		await Promise.race([awaitUntil, timeout(this.puppeteerConfiguration.puppeteer.timeout, () => {
			if (isNullUndefined(this.response)) {
				throw new InterceptorTimeout('Error to get values from interceptor', event, browser.host);
			}
		})]);

		const rawReviews = this.response[0]?.data?.activityReviews?.reviewsComponent?.comments;
    console.log('reviews extraidas:', rawReviews.length);
		const eventResponse = this.makeResponseEvent(event, request, rawReviews);
		return [eventResponse];
	}

	makeResponseEvent (event, request, comments) {
		const reviews = comments.map(comment => {
			return new Review.Builder()
        .withUrl(event.site.url)
        .withText(comment.text)
        .withDate(new Date(comment.formattedSubmissionDate))
        .withRating(this.parseRating(comment.overallScoreMessage.text))
        .withGotFrom(comment.author)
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
      .setType(EventType.RESPONSE)
      .setPayload(response)
      .withSameId()
      .build();
	}

	parseRating(strRating) {
		if(isNullUndefined(strRating)){
			return 0;
		}
		return this.normalizeRating(parseInt(strRating.split('/')[0],10), 10);
	}

	createPaginationEvents (event, request, totalPages) {
		const chunks = [];
		for (let i = 1; i < totalPages; i ++) {
			const newRequest = Request.of(request);
			newRequest.body = new ExpediaRequestBody.Builder()
			.withPageSize(TOTAL_PAGE_SIZE)
			.withPageNumber(i)
			.withSort(SORT)
			.build();

			chunks.push(new Event.Clone(event)
			.setType(EventType.REQUEST)
			.setPayload(newRequest)
			.build());
		}
		return chunks;
	}

	getReviewAmounts(event){
		const reviewLabel = this.response[0]?.data?.activityReviews?.reviewsComponent?.summary?.disclaimer?.trigger?.label;
		if (!reviewLabel) {
			throw new NotFoundReviewsException('Not found reviews for this tour', event);
		}
    const formatNumbers = reviewLabel.replace(/[.,]/g, '');
		const numbers = formatNumbers.match(/\d+/g);
		if (!numbers || numbers.length === 0) {
			throw new NotFoundReviewsException('Not found reviews for this tour', event);
		}
		return numbers[0];
	}

	intercept () {
		return true;
	}

	async interceptOnResponse (event, page, response) {
		if (response.request().url().includes('/graphql')) {
			const body = response.request().postData();
			if (!isNullUndefined(body)) {
				const json = JSON.parse(body);
				if (json[0]?.operationName === 'ActivityReviewsQuery') {
					this.response = await response.json();
					this.awaitUntilResolve(this.response);
				}
			}
		}
	}

	async interceptOnRequest (event, page, request) {
		if (request.url().includes('/graphql')) {
			const body = request.postData();
			if (!isNullUndefined(body)) {
				const json = JSON.parse(body);
				if (json[0]?.operationName === 'ActivityReviewsQuery') {
					const expediaRequest = event.payload;
					json[0].variables.pagination.startingIndex = expediaRequest?.body?.pageNumber ?? 0;
					json[0].variables.pagination.size = expediaRequest?.body?.pageSize ?? ONE_PAGE_SIZE;
					return request.continue({
						postData: JSON.stringify(json),
					});
				}
			}
		}
		return request.continue();
	}

  async checkEmptyPage(event, page, request) {
    const isEmptyPage = page.waitForSelector('div[class*="empty-state"]')
      .then(() => {
        throw new MalformedUrlException(`This url is not valid ${request.url}`, event);
      });
    const isCorrectPage = page.waitForSelector('div[data-testid="infosite-page-view"]')
      .catch(() => {
        throw new MalformedUrlException(`This url is not valid ${request.url}`, event);
      });

    await Promise.race([isEmptyPage, isCorrectPage]);
  }
}

/**
 * @deprecated
 */
const expediaCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();

    const promises = [];
    for (const body of event.payload) {
      const data = await dataFetch(body);
      promises.push(sqs.sendEventToQueue(event, data));
    }

    return Promise.all(promises);
  }
};

module.exports = { expediaCrawlerStrategy, ExpediaStrategy };
