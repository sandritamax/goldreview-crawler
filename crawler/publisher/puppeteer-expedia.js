const MalformedUrlException = require('../services/exceptions/malformed-url-exception');
const NotFoundReviewsException = require('../services/exceptions/not-found-reviews-exception');
const DOMException = require('../services/exceptions/dom-exception');
const PuppeteerClient = require("./puppeteer-client");

const dataFetch = async (body) => {
  const { url } = body;
  
  const puppeteer = await PuppeteerClient.getInstance();
  const page = await puppeteer.newPage();

  const configuration = puppeteer.configuration;
  const options = {
    timeout: configuration.puppeteer.timeout
  };

  try {
    await page.goto(url, options)
      .catch(() => {
        throw new MalformedUrlException('The url is not valid');
      });

    await puppeteer.scrollToBottom(page);

    const reviews = await page.waitForSelector('#reviews', options)
    .catch(async () => {
      return await page.waitForSelector('#Reviews', options)
      .catch(async () => {
        /** TODO Check for CAPTCHA */
        throw new NotFoundReviewsException('Not found reviews for this tour');
      });
    });

    // if (!reviews) {
    //   /**
    //    * when the page doesn't have reviews, the id is #Reviews
    //    */
    //   const noReviews = await page.waitForSelector('#Reviews',options);
    //   if (!noReviews) {
    //     /** TODO Check for CAPTCHA */
    //   } else {
    //     throw new NotFoundReviewsException('Not found reviews for this tour');
    //   }
    // }

    let selector;
    const reviewsButton = await page.$('#reviews > div > div > div:last-child > div:last-child button.uitk-button.uitk-button-secondary');
    if (reviewsButton) {
      await reviewsButton.click();
      selector = '#app-layer-manager > div:last-child section > div:nth-of-type(3) > div';
    } else {
      selector = '#reviews';
    }

    const parent = await page.waitForSelector(selector, options)
      .catch(() => {
        throw new NotFoundReviewsException('Not found reviews for this tour');
      })

    const response = await page.evaluate((parent) => {
      const reviews = parent.querySelectorAll('.uitk-layout-grid-item:nth-child(2) > div');
      if (reviews.length <= 0) {
        throw new Error('NoReviews');
      }
      const elements = Array.from(reviews);

      const hasButton = parent.querySelector('.uitk-layout-grid-item:nth-child(2) > div:last-child[class]');
      if (hasButton) {
        elements.pop();
      }
      if (elements.length > 1) {
        elements.shift();
      }
      return elements.map((div) => div.outerHTML);
    }, parent)
      .catch((e) => {
        if (e.message === "NoReviews") {
          throw new NotFoundReviewsException('Not found reviews for this tour');
        } else {
          throw new DOMException('An error has ocurren trying to obtain data from page');
        }
      });

    return { results: response };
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
};

module.exports = { dataFetch };