const PuppeteerClient = require("./puppeteer-client");
const MalformedUrlException = require("../services/exceptions/malformed-url-exception");
const CaptchaException = require("../services/exceptions/captcha-exception");
const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const TimeoutException = require("../../common/exceptions/timeout-exception");
const ConnectionException = require("../services/exceptions/connection-exception");
const requestHeaders = {
  referer: "www.google.com",
  "accept-language": "en-US,en;q=0.9",
  "accept-encoding": "gzip, deflate, br",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

/**
 * @deprecated
 */
const dataFetch = async (body, getPages = false) => {
  const { url } = body;

  const puppeteer = await PuppeteerClient.getInstance();
  const browser = await puppeteer.getBrowser().catch((error) => {
    if (error instanceof TimeoutException) {
      throw new ConnectionException("Connection timeout", null, error.host);
    } else {
      console.log(error);
      throw new ConnectionException(error,null, error.host);
    }
  });
  const page = await browser.newPage();
  // await page.setExtraHTTPHeaders({ ...requestHeaders });

  const configuration = puppeteer.configuration;
  const options = {
    timeout: configuration.puppeteer.timeout,
  };

  try {
    const response = await page.goto(url, options)
    .catch((error) => {
      throw new MalformedUrlException("This url is not valid " + url);
      });

    if (response.status() === 403 || response.status() === 401) {
      throw new CaptchaException(
          "We have found captcha, sending message to try again");
    }

    /**
     * Check if review section is loaded
     */
    await page.waitForSelector("#REVIEWS", options).catch(async () => {
        const link = await page.$(
          '[data-automation="aboutTheOperatorSection"] > span > div > a'
        );
        if (link) {
          const href = await page.evaluate(
            (element) => element.getAttribute("href"),
            link
          );
          await page.goto(href, options);
        }
      });

    /**
     * button to redirect to reviews.
     */
    const seeReviewsButton = await page.$('[data-automation="WebPresentation_PoiOverviewWeb"] a[href="#REVIEWS"]');
    if (seeReviewsButton) {
      await seeReviewsButton.click();
    }

    const data = await page.evaluate(() => {
      const hasReviews = document.querySelectorAll(
        '[data-automation="reviewCard"]'
      );
      if (!hasReviews || hasReviews.length <= 0) {
        return [];
      }

      return Array.from(hasReviews).map((review) => {
        let date = "";
        let rate = 0;

        const userElement = review.querySelector("div > span > a");
        const name = userElement ? userElement.textContent.trim() : "";

        const commentElement = review.querySelector("div > div > span > span");
        const comment = commentElement ? commentElement.textContent.trim() : "";

        const elements = review.querySelectorAll(":scope > div");
        let i = 3;
        do {
          const dateElement = elements[elements.length - i--];
          if (dateElement?.textContent?.includes("Written")) {
            const input = dateElement.textContent.replace("Written", "").trim();
            const match = input.match(/\d{4}/);
            const index = match.index + match[0].length;
            const sliceDate = input.slice(0, index);
            date = new Date(sliceDate).toISOString();
          }
        } while (!date && i > 0);

        const ratingElement = review.querySelector("div > div > svg > title");
        if (ratingElement?.textContent) {
          rate = parseFloat(ratingElement.textContent);
        }

        return { name, comment, date, rate };
      });
    });

    if (data.length <= 0) {
      throw new NotFoundReviewsException('Not found reviews for this tour');
    }

    let amountOfPages = 0;
    if (getPages && data.length > 0) {
      const hasMoreReviews = !(await page.$('#tab-data-qa-reviews-0 [data-automation="tab"]:last-child [data-automation="reviewCard"]'));
      if (hasMoreReviews) {
        const value = await page.$eval('#tab-data-qa-reviews-0 [data-automation="tab"]:last-child', (selector) => {
          const content = selector.lastChild.textContent;
          if (content) {
            return parseInt(content.match(/(\d+)(?!.*\d)/)[0]);
          }
        });
        amountOfPages = Math.floor((value ?? 0) / 10);
      }
    }

    return {
      results: data,
      pages: amountOfPages ?? null,
    };
  } catch (error) {
    return {
      error: {
        body: body,
        message: error,
        name: error.message,
      },
    };
  } finally {
    await page.close();
    await browser.disconnect();
  }
};

module.exports = { dataFetch };
