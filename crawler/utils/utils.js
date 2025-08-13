const Request = require("../../common/model/Request");
const EventType = require("../../common/model/EventType");
const { addWeeks, addMonths, addYears, addHours } = require('date-fns');
const { es, pt, it, de, enUS, fr, nl } = require('date-fns/locale');

const generateRandomUA = () => {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  ];
  const randomUAIndex = Math.floor(Math.random() * userAgents.length);
  return userAgents[randomUAIndex];
};

const requestHeaders = {
  "Accept": "application/json, text/plain, */*",
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Currency": "EUR",
  "Priority": "u=1, i",
  "Sec-Ch-Device-Memory": "8",
  "Sec-Ch-Ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "Sec-Ch-Ua-Arch": '"x86"',
  "Sec-Ch-Ua-Full-Version-List": '"Chromium";v="124.0.6367.93", "Google Chrome";v="124.0.6367.93", "Not-A.Brand";v="99.0.0.0"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Model": '""',
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "empty",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "same-origin",
  "Sentry-Trace": "679421b114444a96b4055a223cb22928-8248478b42afac11-1",
  "Token": "",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
};

const cleanUrl = (urlToClean) => {
  return urlToClean.split('?')[0].split('#')[0];
}

const delay = (time) => {
  return new Promise(function (resolve) {
    setTimeout(resolve, time);
  });
}

/**
 * This function receive an event and url builder to build the current request.
 * If the event has no request then it creates a generic one and returns it.
 * 
 * @param {Event} event The event that contains the request
 * @param {function(string, number): string} urlBuilder Function to build the url for the page
 * @returns {Request} The `Request` object inside event
 */
const getRequest = (event, urlBuilder = () => null) => {
  if (urlBuilder !== null && typeof urlBuilder !== 'function') {
    throw TypeError('"urlBuilder" parameter must be a function');
  }

  return event.type === EventType.REQUEST
    ? Request.of(event.payload)
    : getGenericRequest(event, urlBuilder);
}

const getGenericRequest = (event, urlBuilder) => {
  return new Request.Builder()
    .withUrl(urlBuilder(event.site.url) ?? event.site.url)
    .withMethod("GET")
    .withHeaders(requestHeaders) //TODO make headers optional
    .build();
}

const formatGoogleDate = (elapsedTime) => {
  let date = new Date();

  elapsedTime = elapsedTime.split(' ');
  elapsedTime.pop();

  const [amount, unit] = elapsedTime; 
  let time = parseInt(amount);

  if (!time) {
    time = 1;
  }

  switch (unit.toLowerCase()) {
    case 'hours':
    case 'hour':
      date = addHours(date, -time);
      break;
    case 'days':
    case 'day':
      date = addHours(date, -time * 24);
      break;
    case 'weeks':
    case 'week':
      date = addWeeks(date, -time);
      break;
    case 'month':
    case 'months':
      date = addMonths(date, -time);
      break;
    case 'year':
    case 'years':
      date = addYears(date, -time);
      break;
    default:
      console.error('time unit unknown:', unit);
      break;
  }

  return date;
};

const tripadvisorLangDates = {
	'^Escrita el.*': {
		startWith: 'Escrita el',
		locale: es,
		idx: { day: 0, month: 2, year: 4 }
	},
	'^Feita em.*': {
		startWith: 'Feita em',
		locale: pt,
		idx: { day: 0, month: 2, year: 4 }
	},
	'^Escrita a.*': {
		startWith: 'Escrita a',
		locale: pt,
		idx: { day: 0, month: 2, year: 4 }
	},
	'^Scritto il .*': {
		startWith: 'Scritto il ',
		locale: it,
		idx: { day: 0, month: 1, year: 2 }
	},
	'^Scritta in data.*': {
		startWith: 'Scritta in data',
		locale: it,
		idx: { day: 0, month: 1, year: 2 }
	},
	'^Verfasst am.*': {
		startWith: 'Verfasst am',
		locale: de,
		idx: { day: 0, month: 1, year: 2 }
	},
	'^Written.*?,': {
		startWith: 'Written',
		locale: enUS,
		idx: { day: 1, month: 0, year: 2 }
	},
	'^Written\\s[A-Za-z0-9\\s]*$': {
		startWith: 'Written',
		locale: enUS,
		idx: { day: 0, month: 1, year: 2 }
	},
	'^.crit le.*': {
		startWith: 'Écrit le',
		locale: fr,
		idx: { day: 0, month: 1, year: 2 }
	},
	'^Geschreven op.*': {
		startWith: 'Geschreven op',
		locale: nl,
		idx: { day: 0, month: 1, year: 2 }
	},
};

const acceptGoogleCookies = async (page) => {
  const langButton = await page.waitForSelector('[aria-expanded=false]', { timeout: 30000 })
    .catch(() => {
      console.debug('Not found language button');
      return;
    });
  if (langButton) {
    await langButton.click();

    const selectLangButton = await page.waitForSelector('[data-lc="es"]', { timeout: 30000 })
      .catch(() => {
        console.debug('Not found spanish option in the list');
        return;
      });
    if (selectLangButton) {
      await selectLangButton.click();
      await delay(1000);
    }
  }

  const acceptCoookiesButton = await page.waitForSelector('[aria-label="Aceptar todo"]', { timeout: 30000 })
    .catch(() => {
      console.debug('Not found accept cookies button');
      return;
    });
  if (acceptCoookiesButton) {
    await acceptCoookiesButton.click();
    await delay(1000);
  }
};

/**
 * 
 * @param {Page} page instanced Puppeteer Page
 * @param {number} amount number of times you scroll down the page. Defaults 4
 */
const scroll = async (page, amount = 4) => {
  if (!page) {
    throw Error('Page must be declared');
  }

  if (typeof amount !== 'number') {
    throw Error('Amount parameter must be a integer');
  }

  if (amount <= 0) {
    throw Error('Amount parameter must be greather than 0');
  }

  await page.evaluate(async (amount) => {
    for (let i = 0; i < amount; i++) {
      window.scrollBy(0, window.innerHeight / 6);
      await new Promise(function (resolve) {
        setTimeout(resolve, 500);
      });
    }
  }, amount);
};

const setGoogleLanguage = (url) => {
  const SITE_LANGUAGE = 'hl=en';
  const regexp = /hl=\w{2}/;
  
  if (regexp.test(url)) {
    return url.replace(regexp, SITE_LANGUAGE);
  }
  
  const [base, query] = url.split('?');
  const args = query ? `${SITE_LANGUAGE}&${query}` : SITE_LANGUAGE;
  
  return `${base}?${args}`;
};

module.exports = {
  formatGoogleDate,
  generateRandomUA,
  requestHeaders,
  cleanUrl,
  delay,
  getRequest,
  tripadvisorLangDates,
  acceptGoogleCookies,
  scroll,
  setGoogleLanguage
};