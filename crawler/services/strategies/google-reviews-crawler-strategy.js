const Event = require('../../../common/model/Event');
const Review = require("../../../common/model/Review");
const Response = require("../../../common/model/Response");
const EventType = require("../../../common/model/EventType");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const StrategyCrawler = require("../strategy-crawler");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const DOMException = require("../exceptions/dom-exception");
const MalformedUrlException = require("../exceptions/malformed-url-exception");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");

const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");

const { config } = require("../../../common/config/config");
const { logger } = require("../../../common/utils/utils");
const {
  formatGoogleDate,
  getRequest,
  delay,
  setGoogleLanguage
} = require("../../utils/utils");

const MAIN_PAGE_SELECTOR = 'g-sticky-content';
const REVIEWS_SELECTOR = 'div[data-attrid="kc:/local:all reviews"] > c-wiz > div > div[data-ved]:last-child div[data-id]';
const REVIEWS_BUTTON_1 = 'g-sticky-content a[data-index="1"]';
const REVIEWS_BUTTON_2 = 'g-sticky-content a[data-index="2"]';
const SORT_REVIEWS_BUTTON = 'div[aria-label="Sort reviews"] > div[data-sort="2"]';

class GoogleReviewsStrategy extends StrategyCrawler {
  #sqs;
  #page;
  #browser;
  #configuration;
  #options;

  async execute(event) {
    logger.debug(event, "starting to crawl Google Business - Site event");
    
    this.#sqs = await SqsQueueGateway.getInstance();
    return await this.#dataFetch(event);
  }

  async #dataFetch(event) {
    const request = getRequest(event);

    let eventsPromises = [];
    try {
      await this.#initPuppeteer();
      eventsPromises = await this.#getResponseEvents(event, request);
    } finally {
      await this.#browser?.close();
      logger.debug(event,"puppeteer disconnected");
    }

    return eventsPromises;
  }

  async #getResponseEvents(event, request) {
    await this.#goToPage(event, request.url);

    await this.#sortReviews();

    await this.#page.waitForSelector(REVIEWS_BUTTON_1)
      .then((button) => button.click())
      .catch(() => {
        throw new DOMException('Not found reviews button', event);
      });

    await delay(1000);

    await this.#page.waitForSelector(REVIEWS_SELECTOR)
      .catch(async () => {
        await this.#page.$(REVIEWS_BUTTON_2)
          .then((button) => button.click())
          .catch(() => {
            throw new DOMException('Not found reviews button', event);
          });

        await this.#page.waitForSelector(REVIEWS_SELECTOR)
          .catch(() => {
            throw new NotFoundReviewsException('Not found reviews for this tour', event);
          });
      });
    
    const reviewsCount = 0;

    return this.#sendResponseEvent(event, request, reviewsCount);
  }

  async #sendResponseEvent(event, request, count) {
    await this.#page.waitForSelector(REVIEWS_SELECTOR);

    const amountOfReviews = await this.#page.evaluate((reviewsSelector) => {
      const review = document.querySelector(reviewsSelector);
      const reviewContainer = review.parentElement;
      return reviewContainer.childElementCount
    }, REVIEWS_SELECTOR);

    if (amountOfReviews <= count) {
      return Promise.resolve();
    }

    const reviewsValues = await this.#page.evaluate(async (last, reviewsSelector) => {
      const review = document.querySelector(reviewsSelector);
      const reviewContainer = review.parentElement;
      const allReviews = reviewContainer.childNodes;
      const lastReviews = Array.from(allReviews).slice(-last);

      return await Promise.all(lastReviews.map(async (review) => {
        const nodes = review.childNodes;

        const seeMoreButton = nodes[2]?.querySelector('div:first-child > a');
        if (seeMoreButton) {
          seeMoreButton.click();
          await new Promise(resolve => setTimeout(resolve, 400));
        }
    
        return {
            name: nodes[0]?.querySelector(':scope a:first-child > div:last-child > div:first-child')?.textContent,
            comment: nodes[2]?.querySelector('div:first-child')?.textContent || '',
            rate: parseInt(
              nodes[1]
                ?.querySelector('div')
                ?.getAttribute('aria-label')
                ?.match(/\d+/)[0]
            ),
            date: nodes[1]?.querySelector('span')?.textContent
        };
      }));
    }, (amountOfReviews - count), REVIEWS_SELECTOR);

    const reviews = reviewsValues.map((review) => {
      return new Review.Builder()
        .withUrl(event.site.url)
        .withText(review.comment || '')
        .withDate(formatGoogleDate(review.date))
        .withRating(review.rate)
        .withGotFrom(review.name)
        .withStreamId(event.site.stream_id)
        .withTourId(event.site.tour_id)
        .withCompanyId(event.site.company_id)
        .build();
    });

    logger.info(event, `Amount of reviews to send to parser: ${reviews.length}`);

    const response = new Response.Builder()
      .withRequest(request)
      .withReviews(reviews)
      .build();

    this.#sqs.sendMessageToOrchestrator(
      new Event.Clone(event)
        .setType(EventType.RESPONSE)
        .setPayload(response)
        .build()
    );

    if (event.site.history > HistoryNumber.DEFAULT) {
      await this.#scroll();
      await delay(3000);
      return await this.#sendResponseEvent(event, request, amountOfReviews);
    }

    return Promise.resolve();
  }

  async #initPuppeteer() {
    this.#browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: true,
      ignoreHTTPSErrors: true,
    });

    this.#page = await this.#browser.newPage();
    await this.#page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9'
    });

    const screen = await this.#page.evaluate(() => {
      return {
        width: window.screen.availWidth,
        height: window.screen.availHeight
      };
    });
    await this.#page.setViewport(screen);
  }

  async #goToPage(event, url) {
    this.#configuration = await config();
    this.#options = {
      timeout: this.#configuration.puppeteer.timeout,
    };

    url = setGoogleLanguage(url);

    if (url.includes('maps')) {
      throw new MalformedUrlException(`Not valid url: ${url}`, event);
    }

    await this.#page.goto(url, this.#options)
      .catch((error) => {
        logger.error(event, `This url is not valid: ${url}, ${error}`);
        throw new MalformedUrlException(`Not valid url: ${url}`, event);
      });

    await this.#page.waitForSelector(MAIN_PAGE_SELECTOR, this.#options)
      .catch((error) => {
        logger.error(event, `Problem occurred trying to load the DOM: ${error}`);
        throw new DOMException('Problem occurred trying to load the DOM', event);
      });
  }

  async #scroll() {
    const reviews = await this.#page.$$(REVIEWS_SELECTOR);
    const last = reviews[reviews.length - 1];
    await last.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async #sortReviews() {
    const sortButtons = await this.#page.$$(SORT_REVIEWS_BUTTON);
    for (const button of sortButtons) {
      await button.click();
    }
    await delay(1000);
  }
}

module.exports = GoogleReviewsStrategy;
