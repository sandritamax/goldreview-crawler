const PuppeteerClient = require("./puppeteer-client");
const MalformedUrlException = require("../services/exceptions/malformed-url-exception");
const CaptchaException = require("../services/exceptions/captcha-exception");
const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const DOMException = require("../services/exceptions/dom-exception");
/**
 * @deprecated
 * This method is deprecated and will be removed in a future version.
 */
const dataFetch = async (body, getPages = false) => {
  const { url } = body;

  const puppeteer = await PuppeteerClient.getInstance();
  const page = await puppeteer.newPage();

  const config = puppeteer.configuration;
  const options = {
    timeout: config.puppeteer.timeout
  };

  try {
    await page.goto(url, options)
      .catch(() => {
        throw new MalformedUrlException(`The url is not valid: ${url}`);
      });

    await page.waitForSelector('[data-automation="product-title"]', options)
      .catch(() => {
        throw new CaptchaException("We have found captcha, sending message to try again");
      });

    const button = await page.$('[data-automation="title-review-link"]');
    if (!button) {
      throw new NotFoundReviewsException('Not found reviews for this tour');
    }
    await button.click();

    const response = await page.evaluate(getReviews)
      .catch ((e) => {
        if (e.message === "NoReviews") {
          throw new NotFoundReviewsException('Not found reviews for this tour');
        }

        throw new DOMException('An error has ocurren trying to obtain data from page');
      });

    const pageReviews = [];
    if (getPages) {
      let nextPageButton = await page.$('div[class^="paginationContainer"] > [class^="navigationItem"]:not([class^="navigationItem"]:first-child)');
      while(nextPageButton) {
        await puppeteer.delay(1000);
        await nextPageButton.click();
        const data = await page.evaluate(getReviews)
          .catch ((error) => {
            throw new DOMException(`An error has ocurren tring to obtain data from page: ${error}`)
          });
          pageReviews.push(data);

        nextPageButton = await page.$('div[class^="paginationContainer"] > [class^="navigationItem"]:not([class^="navigationItem"]:first-child)');
      };
    }

    return {
      results: response,
      pageReviews: pageReviews.length > 0 ? pageReviews : undefined,
    };
  } catch (error) {
    return {
      error: {
        body: body,
        name: error.name,
        message: error.message
      }
    };
  } finally {
    await page.close();
  }
}

const getReviews = () => {
  const hasReviews = document.querySelectorAll('[data-automation="reviews-list"] > div[class^="review"]:not(div[class*="hidden"]');
  if (!hasReviews) {
    throw new Error('NoReviews');
  }

  const reviewsList = Array.from(hasReviews).map(el => {
    const footer = el.querySelector('div[class^="reviewHelpfulContainer"]');
    if (footer) {
      footer.remove();
    }
    const reviewResponse = el.querySelector('div[class^="response"]');
    if (reviewResponse) {
      reviewResponse.remove();
    }
    const container = el.querySelector('div[class^="container"]');
    if (container) {
      container.remove();
    }

    const seeMore = el.querySelector('div > div:nth-of-type(3) button[class^="link"]');
    if (seeMore) {
      seeMore.click();
    }

    return el.innerHTML;
  });

  return reviewsList;
}

module.exports = { dataFetch };