const MalformedUrlException = require("../services/exceptions/malformed-url-exception");
const NotFoundReviewsException = require("../services/exceptions/not-found-reviews-exception");
const chromium = require("@sparticuz/chromium");
const puppeteer = require("puppeteer-core");
const { config } = require("../../common/config/config");
const { delay } = require("../utils/utils");

const dataFetch = async (body, getPages = false) => {
  const { url } = body;
  
  const configuration = await config();
  const options = {
    timeout: configuration.puppeteer.timeout
  };

  const browser = await puppeteer.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath: await chromium.executablePath(),
    headless: false,
    ignoreHTTPSErrors: true,
  });

  const page = await browser.newPage();
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.9'
  });

  const screen = await page.evaluate(() => {
    return {
      width: window.screen.availWidth,
      height: window.screen.availHeight
    };
  });
  await page.setViewport(screen);

  try {
    await page.goto(url, options)
      .catch(() => {
        throw new MalformedUrlException('The url is not valid');
      });

    await acceptCookies(page);

    const div = '[data-attrid="kc:/local:all reviews"] > [jscontroller]';
    await page.waitForSelector(div)
      .catch(() => {
        throw new NotFoundReviewsException("Not found reviews in this site");
      });

    await sortReviews(page);
    
    let hasMoreReviews;
    do {
      await delay(2000);
      hasMoreReviews = await getMoreReviews(page);
    } while (getPages && hasMoreReviews);
    
    await delay(2000);
    
    await page.waitForSelector(div)
      .catch(() => {
        throw new NotFoundReviewsException("Not found reviews in this site");
      });

    const response = await page.evaluate(() => {
      const array = Array.from(document.querySelectorAll('c-wiz > div > [jscontroller] > div > [data-id]'));
      return array.map((element) => {
        const element1 = element.querySelector(':scope > div:nth-of-type(1)');
        const element2 = element.querySelector(':scope > div:nth-of-type(2)');
        const element3 = element.querySelector(':scope > div:nth-of-type(3)');
        return {
          name: element1.querySelector('a > div').getAttribute('aria-label'),
          rate: element2.querySelector('div').getAttribute('aria-label'),
          date: element2.querySelector('div > span').textContent,
          comment: element3.querySelector('div:nth-of-type(1)')?.innerHTML
        };
      });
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
    await browser.close();
  }
}

const sortReviews = async (page) => {
  const sortButton = await page.waitForSelector('c-wiz > div div[data-sort="2"]');
  if (sortButton) {
    await sortButton.click();
  }
}

const getMoreReviews = async (page) => {
  const moreReviewsButton = await page.waitForSelector('c-wiz > div > div[jscontroller] > div:last-child > div[jsaction^="click"]');
  if (moreReviewsButton) {
    await moreReviewsButton.click();
    return true;
  }
  return false;
}

const acceptCookies = async (page) => {
  let cookiesButton = await page.waitForSelector('div > div > div > div:nth-of-type(3) > div:nth-of-type(1) > button:last-child')
    .catch(() => console.warn('Not found cookies button'));
  if (cookiesButton) {
    await cookiesButton.click();
  }
}

module.exports = { dataFetch };