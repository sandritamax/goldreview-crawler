const StrategyCrawler = require("../strategy-crawler");
const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");
// const puppeteer = require("puppeteer");
const Event = require('../../../common/model/Event');
const EventType = require("../../../common/model/EventType");
const NotFoundReviewsException = require("../exceptions/not-found-reviews-exception");
const Response = require("../../../common/model/Response");
const SqsQueueGateway = require("../../../common/gateway/sqs-queue-gateway");
const Review = require("../../../common/model/Review");
const HistoryNumber = require("../../../common/model/HistoryNumber");
const MalformedUrlException = require("../exceptions/malformed-url-exception");
const DOMException = require("../exceptions/dom-exception");
const { config } = require("../../../common/config/config");
const { logger } = require("../../../common/utils/utils");
const { formatGoogleDate, getRequest, delay } = require("../../utils/utils");

class GoogleMapsStrategy extends StrategyCrawler {

  #sqs;
  #page;
  #browser;
  #configuration;
  #options;

  async execute(event) {
    logger.debug(event, "starting to crawl Google - Site event");
    this.#sqs = await SqsQueueGateway.getInstance();

    const eventsPromises = await this.#dataFetch(event);

    return eventsPromises;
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
    await this.#goToPage(event);

    await this.#page.$(`div[role="main"] div[role="tablist"] > button[data-tab-index="1"]`)
      .then((button) => button.click())
      .catch(() => {
        throw new DOMException('Not found reviews button', event);
      });

    await this.#page.waitForSelector('div[role="main"] > div:nth-of-type(2) div[data-review-id][class]')
      .catch(async () => {
        await this.#page.$(`div[role="main"] div[role="tablist"] > button[data-tab-index="2"]`)
          .then((button) => button.click())
          .catch(() => {
            throw new DOMException('Not found reviews button', event);
          });

        await this.#page.waitForSelector('div[role="main"] > div:nth-of-type(2) div[data-review-id][class]')
          .catch(() => {
            throw new NotFoundReviewsException('Not found reviews for this tour', event);
          });
      });
    
    const reviewsCount = 0;

    return this.#sendResponseEvent(event, request, reviewsCount);
  }

  async #sendResponseEvent(event, request, count) {
    await this.#page.waitForSelector('div[role="main"] > div:nth-of-type(2) div[data-review-id][class]');

    const amountOfReviews = await this.#page.evaluate(() => {
      const reviewsSectionMain = document.querySelector('div[role="main"] > div:nth-of-type(2)');
      const reviewsSection = reviewsSectionMain.childNodes;
      const reviewsContainer = reviewsSection[reviewsSection.length - 2];
      const reviews = reviewsContainer.querySelectorAll('div[data-review-id][class]');
      return reviews.length
    });

    if (amountOfReviews <= count) {
      return Promise.resolve();
    }

    const reviewsValues = await this.#page.evaluate((last) => {
      const reviewsSectionMain = document.querySelector('div[role="main"] > div:nth-of-type(2)');
      const reviewsSection = reviewsSectionMain.childNodes;
      const reviewsContainer = reviewsSection[reviewsSection.length - 2];
      const allReviews = reviewsContainer.querySelectorAll('div[data-review-id][class]');
      const lastReviews = Array.from(allReviews).slice(-last);

      lastReviews.forEach((review) => {
        const seeMoreButton = review.querySelector('div.MyEned button');
        if (seeMoreButton) {
          seeMoreButton.click();
        }
      });

      return lastReviews.map((review) => {
        return {
          name: review.querySelector('div button[data-review-id] > div')?.innerHTML,
          comment: review.querySelector('div.MyEned span')?.innerHTML,
          rate: parseInt(
            review
              .querySelector('span[role="img"]')
              .getAttribute('aria-label')
              .match(/\d+/)[0]
          ),
          date: review.querySelector('div > div > div:nth-child(4) > div > span:nth-child(2)')?.innerHTML
        };
      });
    }, (amountOfReviews - count));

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

  async #goToPage(event) {
    this.#configuration = await config();
    this.#options = {
      timeout: this.#configuration.puppeteer.timeout,
    };

    if (!event.site.url.includes('maps')) {
      throw new MalformedUrlException(`Not valid url: ${event.site.url}`, event);
    }

    await this.#page.goto(event.site.url, this.#options)
      .catch((error) => {
        logger.error(event, `This url is not valid: ${event.site.url}, ${error}`);
        throw new MalformedUrlException(`Not valid url: ${event.site.url}`, event);
      });

    await this.#acceptCookies();

    await this.#page.waitForSelector('div[role="main"]', this.#options)
      .catch((error) => {
        logger.error(event, `Problem occurred trying to load the DOM: ${error}`);
        throw new DOMException('Problem occurred trying to load the DOM', event);
      });
  }

  async #acceptCookies() {
    const langButton = await this.#page.waitForSelector('[aria-expanded=false]', { timeout: 10000 })
      .catch(() => console.warn('Not found language button'));
    if (langButton) {
      await langButton.click();

      const selectLangButton = await this.#page.waitForSelector('[data-lc="es"]', { timeout: 10000 })
        .catch(() => console.warn('Not found spanish option in the list'));
      if (selectLangButton) {
        await selectLangButton.click();
        await delay(2000);
      }
    }

    const acceptCoookiesButton = await this.#page.waitForSelector('[aria-label="Aceptar todo"]', { timeout: 10000 })
      .catch(() => console.warn('Not found accept cookies button'));
    if (acceptCoookiesButton) {
      await acceptCoookiesButton.click();
      await delay(2000);
    }
  }

  async #scroll() {
    await this.#page.hover('div[role="main"] > div:nth-of-type(2)');

    await this.#page.evaluate((panelSelector) => {
      const panel = document.querySelector(panelSelector);
      panel.scrollBy(0, panel.scrollHeight);
    }, 'div[role="main"] > div:nth-of-type(2)');
  }
}

module.exports = GoogleMapsStrategy;
