/**
 * @deprecated
 */
const SendEvent = require("../send-event-service");
const { dataFetch } = require("../../publisher/puppeteer-google");

const Event = require('../../../common/model/Event');
const Review = require("../../../common/model/Review");
const Response = require("../../../common/model/Response");
const EventType = require("../../../common/model/EventType");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const StrategyCrawler = require("../strategy-crawler");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const DOMException = require("../exceptions/dom-exception");
const CaptchaException = require("../exceptions/captcha-exception");
const MalformedUrlException = require("../exceptions/malformed-url-exception");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");

const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");

const { config } = require("../../../common/config/config");
const { logger } = require("../../../common/utils/utils");
const {
  getRequest,
  delay,
  formatGoogleDate,
  acceptGoogleCookies,
  scroll,
  setGoogleLanguage
} = require("../../utils/utils");

const MAX_CLICKS = 50;

const REVIEWS_SECTION_SELECTOR = '[data-attrid="kc:/local:all reviews"] > [jscontroller]'
const REVIEWS_SELECTOR = 'c-wiz > div > div:last-child [data-id]';
const SORT_REVIEWS_BUTTON = 'c-wiz > div div[data-sort="2"]';
const MORE_REVIEWS_BUTTON = ':scope c-wiz > div:first-child > div:last-child > div:first-child > div:last-child[jsaction^="click"]';

class GoogleStrategy extends StrategyCrawler {
  #sqs;
  #page;
  #browser;
  #configuration;
  #options;

  async execute(event) {
    logger.debug(event, "starting to crawl Google - Site event")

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

  async #initPuppeteer() {
    this.#configuration = await config();
    this.#options = {
      timeout: this.#configuration.puppeteer.timeout,
    };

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

  async #getResponseEvents(event, request) {
    const history = event.site.history > HistoryNumber.DEFAULT;

    await this.#goToPage(event, request.url);
    await acceptGoogleCookies(this.#page);

    await this.#page.waitForSelector(REVIEWS_SECTION_SELECTOR, this.#options)
      .catch(() => {
        throw new NotFoundReviewsException("Not found reviews in this site");
      });

    await this.#sortReviews();
    await delay(500);
    await scroll(this.#page);

    await this.#page.waitForSelector(REVIEWS_SECTION_SELECTOR, this.#options)
      .catch(() => {
        throw new NotFoundReviewsException("Not found reviews in this site");
      });

    const promises = [];
    let hasMoreReviews;
    let amountOfClicks = 1;
    let count = 0;

    do {
      await this.#page.waitForFunction((count, selector) => {
        const elements = document.querySelectorAll(selector);
        return elements.length > count;
      }, this.#options, count, REVIEWS_SELECTOR)
        .catch(() => {
          const elements = document.querySelectorAll(REVIEWS_SELECTOR);
          if (elements?.length === 0) {
            throw new DOMException('Error timeout or selector not found trying to load reviews', event);
          }

          if (elements.length === count) {
            return;
          }
          
          if (count === 0) {
            throw new NotFoundReviewsException("Not found reviews in this site", event);
          }
          
          throw new DOMException('Error timeout trying to load reviews', event);
        });

      const puppeteerResponse = await this.#page.evaluate((count, selector) => {
        const allElements = Array.from(document.querySelectorAll(selector));
        const elements = allElements.slice(count);
        const results = [];
        
        for (const element of elements) {
          const nameElement = element.querySelector(':scope > div:nth-of-type(1) a > div');
          const rateDateElement = element.querySelector(':scope > div:nth-of-type(2)');
          const textElement = element.querySelector(':scope > div:nth-of-type(3) > div[class]');
          
          results.push({
            name: nameElement?.getAttribute('aria-label'),
            rate: rateDateElement?.querySelector('div')?.getAttribute('aria-label'),
            date: rateDateElement?.querySelector('div > span')?.textContent,
            comment: textElement?.textContent || '',
          });
        }

        return results;
      }, count, REVIEWS_SELECTOR);

      count += puppeteerResponse.length;

      logger.debug(event, `amount of reviews: ${puppeteerResponse?.length}`)

      const reviews = puppeteerResponse.map((raw) => {
        const comment = raw.comment?.trim();
        const rate = parseInt(raw.rate.match(/\d+\.\d+/)[0]);
        const date = formatGoogleDate(raw.date);
        const name = raw.name?.trim();

        return new Review.Builder()
          .withUrl(event.site.url)
          .withText(comment)
          .withDate(date)
          .withRating(rate)
          .withGotFrom(name)
          .withStreamId(event.site.stream_id)
          .withTourId(event.site.tour_id)
          .withCompanyId(event.site.company_id)
          .build();
      });

      const response = new Response.Builder()
        .withRequest(request)
        .withReviews(reviews)
        .build();

      promises.push(
        this.#sqs.sendMessageToOrchestrator(
          new Event.Clone(event)
            .setType(EventType.RESPONSE)
            .setPayload(response)
            .build()
        )
      );

      hasMoreReviews = await this.#getMoreReviews();
      amountOfClicks++;

    } while (history && hasMoreReviews && (amountOfClicks <= MAX_CLICKS));

    return promises;
  }

  async #goToPage(event, urlSite) {
    const url = setGoogleLanguage(urlSite);

    const response = await this.#page.goto(url, this.#options)
      .catch((error) => {
        logger.error(event, `This url is not valid ${url}: ${error}`);
        throw new MalformedUrlException("This url is not valid " + url, event);
      });

    if (response.status() === 403 || response.status() === 401) {
      logger.error(event, `We have found captcha in ${url}, sending message to try again`);
      throw new CaptchaException(`We have found captcha in ${url}, sending message to try again`, event, this.#browser.host);
    }
  }

  async #sortReviews() {
    const sortButton = await this.#page.waitForSelector(SORT_REVIEWS_BUTTON, this.#options);
    if (sortButton) {
      await sortButton.click();
    }
  }

  async #getMoreReviews() {
    const moreReviewsButton = await this.#page.waitForSelector(MORE_REVIEWS_BUTTON, this.#options)
      .catch(() => false);
    if (moreReviewsButton) {
      await moreReviewsButton.click();
      return true;
    }
    return false;
  }
}

/**
 * @deprecated
 */
const googleCrawlerStrategy = {
  execute: async (event) => {
    const sqs = await SendEvent.getInstance();

    if (event.type === EventType.INIT_ALL) {
      const data = await dataFetch(event.payload[0], true);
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

module.exports = { googleCrawlerStrategy, GoogleStrategy };
