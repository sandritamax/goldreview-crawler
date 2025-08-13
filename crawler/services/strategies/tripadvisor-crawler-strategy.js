const EventType = require('../../../common/model/EventType');
const SendEvent = require("../send-event-service");
const PaginationService = require("../pagination-service");
const { dataFetch } = require('../../publisher/puppeteer-tripadvisor');
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const Review = require("../../../common/model/Review");
const Request = require("../../../common/model/Request");
const Response = require("../../../common/model/Response");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const Event = require("../../../common/model/Event");
const StrategyCrawlerPuppeter = require('../strategy-crawler-puppeter');
const { parse } = require('date-fns');
const { isNullUndefined, linkEvents, logger } = require("../../../common/utils/utils");
const { getRequest, tripadvisorLangDates } = require("../../utils/utils");

class TripadvisorStrategy extends StrategyCrawlerPuppeter {

  async onSiteExecution(event, page, browser) {
    logger.debug(event,"executing event SITE");
    await this.goToPage(page, event.site.url, event, browser);

    await this.hasReviews(page, event);

    const reviewsFirstPage = await this.getReviewsFromPage(event, page);

    let events = []
    if (event.site.history !== HistoryNumber.DEFAULT) {
      events = await this.getHistory(event, page);
      logger.debug(event, "pages to crawl: " + events.length);
    }

    events.push(reviewsFirstPage);
    logger.debug(event,"finish event SITE");
    linkEvents(events);

    return events;
  }

  async onRequestExecution(event, page, browser) {
    logger.debug(event,"executing event REQUEST");
    const request = Request.of(event.payload);
    await this.goToPage(page, request.url, event, browser);

    await this.hasReviews(page);

    const reviewEvent = await this.getReviewsFromPage(event, page);
    logger.debug(event,"finish event REQUEST");
    return [reviewEvent];
  }

  async getHistory(event, page) {
    const selector = !!(await page.$('#tab-review-content')) ? '#tab-review-content' : '#tab-data-qa-reviews-0';
    let amountOfPages = 0;
    const hasMoreReviews = !(await page.$(`${selector} [data-automation="tab"]:last-child [data-automation="reviewCard"]`));
    if (hasMoreReviews) {
      const extractAmountReviews = (selector) => {
        const content = selector.lastChild.textContent;
        if (content) {
          return parseInt(content.match(/(\d+)(?!.*\d)/)[0]);
        }
      };
      const value = await page.$eval(`${selector} [data-automation="tab"]:last-child`, extractAmountReviews);
      amountOfPages = Math.ceil((value ?? 0) / 10) - 1;
    }

    const events = [];
    if (amountOfPages > 0) {
      for (let page = 1; page <= amountOfPages; page++) {
        const request = new Request.Builder()
          .withUrl(`${event.site.url}-or${page * 10}`)
          .build();

        const newEvent = new Event.Clone(event)
          .setType(EventType.REQUEST)
          .setPayload(request)
          .build();

        events.push(newEvent);
      }
    }
    return events;
  }

  async hasReviews(page, event) {
    const hasReviews = await page.$$('[data-automation="reviewCard"]');
    if (isNullUndefined(hasReviews) && hasReviews.length <= 0) {
      logger.warn(event, "No reviews found")
      throw new NotFoundReviewsException("No reviews found", event);
    }
  }

  /**
   * An asynchronous function to extract reviews from a webpage.
   * The function navigates the DOM of the webpage, identifies the components that hold the reviews,
   * extracts these reviews, and builds a "Review" object for each found review.
   * Then, it builds an "Event" object containing the "Review" objects and relevant details of event and site.
   *
   * @param {Event} event - It contains key details about the site, such as the URL, tour id, stream id, company id, and more.
   * @param {Object} page - This represents an open webpage (tab) inside a browser.
   * @return {Promise<Event>} - Returns a Promise that when resolved will provide an Event object containing Review objects and relevant details.
   */
  async getReviewsFromPage(event, page) {
    logger.debug(event,"getting reviews");
    const rawReviewList = await page.evaluate((tripadvisorLangDates) => {
      const reviews = document.querySelectorAll('[data-automation="reviewCard"]');
      return Array.from(reviews).map((review) => {
        let date = "";
        let rate = 0;

        const userElement = review.querySelector("div > span > a");
        const name = userElement ? userElement.textContent.trim() : "";

        const commentElement = review.querySelector("div > div > span > span");
        const comment = commentElement ? commentElement.textContent.trim() : "";

        const nodes = review.childNodes; 
        for (let i = 1; i < nodes.length; i++) {
          const b = nodes[nodes.length - i].querySelector('div');
          for (const regexp of Object.keys(tripadvisorLangDates)) {
            if (RegExp(regexp).test(b?.textContent)) {
              date = b.textContent;
              break;
            }
          }
        }

        const ratingElement = review.querySelector("div > div > svg > title");
        if (ratingElement?.textContent) {
          rate = parseFloat(ratingElement.textContent);
        }
        return {name, comment, date, rate};
      });
    }, tripadvisorLangDates);

    logger.debug(event, "got reviews: " + rawReviewList.length);

    const reviewList = rawReviewList.map(raw => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(raw.comment)
        .withDate(this.getDateFromString(raw.date))
        .withRating(raw.rate)
        .withGotFrom(raw.name)
        .withStreamId(event.site.stream_id)
        .withTourId(event.site.tour_id)
        .withCompanyId(event.site.company_id)
        .build();
    })

    const request = getRequest(event);
    
    const response = new Response.Builder()
      .withRequest(request)
      .withReviews(reviewList)
      .build();

    return new Event.Clone(event)
      .setType(EventType.RESPONSE)
      .setPayload(response)
      .withSameId()
      .build();
  }

  async goToPage(page,url, event, browser) {

    await super.goToPage(page, url, event, browser);

    await page.waitForSelector("#REVIEWS", { timeout: 30000 }).catch(async () => {
      const link = await page.$('[data-automation="aboutTheOperatorSection"] > span > div > a');
      if (link) {
        const href = await page.evaluate((element) => element.getAttribute("href"),link);
        await page.goto(href, { timeout: 30000 });
      }
    });

    const seeReviewsButton = await page.$('[data-automation="WebPresentation_PoiOverviewWeb"] a[href="#REVIEWS"]');
    if (seeReviewsButton) {
      await seeReviewsButton.click();
    }
  }

	getDateFromString (str) {
		const langKey = Object.keys(tripadvisorLangDates)
													.find(key => {
														const reg = new RegExp(key);
														return reg.test(str);
													});
		if (isNullUndefined(langKey)) {
			try {
				logger.warn(null, 'trying make a date from the string:', str);
				return new Date(str).toISOString();
			} catch (e) {
				logger.error(null, 'Error on trying to make a date from', str);
				return new Date().toISOString();
			}
		}

		const datestr = this.normalizeDate(tripadvisorLangDates[langKey].startWith, str, tripadvisorLangDates[langKey].idx);

		const parsedDate = parse(datestr, 'd MMMM yyyy', new Date(), { locale: tripadvisorLangDates[langKey].locale });

		return parsedDate.toISOString();
	}

	normalizeDate (startWith, str, idx) {
		let dateStr = str.split(startWith)[1].trim();
		dateStr = dateStr.replace(/[.,]/g, '');
		const dateParts = dateStr.split(' ');
		return `${dateParts[idx.day]} ${dateParts[idx.month]} ${dateParts[idx.year]}`;
	}
}

/**
 * @deprecated
 */
const tripadvisorStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();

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
  }
};

const callback = (url, page) => `${url}-or${page * 10}`;

module.exports = { TripadvisorStrategy, tripadvisorStrategy };