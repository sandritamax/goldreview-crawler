const { logger } = require('../../common/utils/utils');
const StrategyCrawler = require('./strategy-crawler');
const PuppeteerClient = require('../publisher/puppeteer-client');
const TimeoutException = require('../../common/exceptions/timeout-exception');
const ConnectionException = require('./exceptions/connection-exception');
const MalformedUrlException = require('./exceptions/malformed-url-exception');
const CaptchaException = require('./exceptions/captcha-exception');
const FetchException = require('./exceptions/fetch-exception');

class StrategyCrawlerPuppeter extends StrategyCrawler {
	puppeteerConfiguration;

	/**
	 * Execute the crawling strategy for a site.
	 * This method uses Puppeteer.
	 *
	 * @param {Object} event - The event to be processed.
	 * @return {Promise} - A promise that resolves after the execution.
	 */
	async executeSite (event) {
		return this.executeOnPuppeter(event, this.onSiteExecution);
	}

	/**
	 * Execute the crawling strategy for a request.
	 * This method uses Puppeteer.
	 *
	 * @param {Object} event - The event to be processed.
	 * @return {Promise} - A promise that resolves after the execution.
	 */
	async executeRequest (event) {
		return this.executeOnPuppeter(event, this.onRequestExecution);
	}

	/**
	 * Process the action to be executed on the site.
	 * This method should be overridden in a subclass.
	 *
	 * @param {Event} event - The event to be processed.
	 * @param {Object} page - The Puppeteer page.
	 * @param {Object} browser - The Puppeteer browser instance.
	 * @return {Promise<Array>} - A promise that resolves after processing the execution.
	 * @throws {Error} - An error thrown if the strategy is not implemented.
	 */
	async onSiteExecution (event, page, browser) {
		throw Error('strategy not implemented');
	}

	/**
	 * Process the action to be executed on the request.
	 * This method should be overridden in a subclass.
	 *
	 * @param {Event} event - The event to be processed.
	 * @param {Object} page - The Puppeteer page.
	 * @param {Object} browser - The Puppeteer browser instance.
	 * @return {Promise<Array>} - A promise that resolves with an array of events after processing the execution.
	 * @throws {Error} - An error thrown if the strategy is not implemented.
	 */
	async onRequestExecution (event, page, browser) {
		throw Error('strategy not implemented');
	}

	/**
	 * This function enable the request and response interception
	 * @returns {boolean}
	 */
	intercept () {
		return false;
	}

	async executeOnPuppeter (event, callback) {
		const puppeteer = await PuppeteerClient.getInstance();
		this.puppeteerConfiguration = puppeteer.configuration;
		let browser;
		let page;
		let events = [];
		const hosts = event?.request?.hosts;
		logger.debug(event, 'starting puppeter');

		try {
			browser = await puppeteer.getBrowser(hosts).catch((error) => {
				if (error instanceof TimeoutException) {
					throw new ConnectionException('Connection timeout', event, error.host);
				} else {
					console.log(error);
					throw new ConnectionException(error, event, error.host);
				}
			});
			logger.debug(event, 'using host: ' + JSON.stringify(browser.host));

			page = await browser.newPage(this.intercept());
			events = await callback.call(this, event, page, browser);
		} finally {
			await page?.close();
			await browser?.disconnect();
			logger.debug(event, 'puppeter disconnected');
		}
		return this.sendListOfEvents(events);
	}

	async goToPage (page, url, event, browser) {
    const options = {
      timeout: this.puppeteerConfiguration.puppeteer.timeout,
    };

    await this.setHeaders(page);

    if (this.intercept()) {
      page.on('request', async (request) => {
        return this.interceptOnRequest(event, page, request);
      });
      page.on('response', async (response) => {
        return this.interceptOnResponse(event, page, response);
      });
    }

    const response = await page.goto(url, options)
                               .catch((error) => {
                                 logger.error(event, `This url is not valid ${url}: ${error}`);
                                 throw new MalformedUrlException(`This url is not valid ${url}`, event);
                               });

    if (response.status() === 403 || response.status() === 401) {
      logger.error(event, `We have found captcha in ${url}, sending message to try again`);
      throw new CaptchaException(
        `We have found captcha in ${url}, sending message to try again`, event, browser.host
      );
    } else if (response.status() === 400 || response.status() === 404) {
      const body = await response?.text();
      logger.error(event, `This url is not valid ${url}: ${body}`);
      throw new MalformedUrlException(`This url is not valid ${url}: ${body}`, event);
    } else if (response.status() > 404) {
      const body = await response?.text();
      logger.error(event, `Error to access to ${url}: ${body}`);
      throw new FetchException(`Error to access to ${url}: ${body}`, event, response.status());
    }
  }
	/**
	 *  Implement if you want to set extra headers.
	 * @param page
	 * @returns {Promise<void>}
	 */
	async setHeaders (page) {}

	async interceptOnRequest (event, page, request) {
		request.continue();
	}

	async interceptOnResponse (event, page, response) {}

}

module.exports = StrategyCrawlerPuppeter;