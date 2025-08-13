const FetchException = require("../services/exceptions/fetch-exception");
const CaptchaException = require("../services/exceptions/captcha-exception");
const { logger } = require('../../common/utils/utils');
const MalformedUrlException = require('../services/exceptions/malformed-url-exception');

/**
 * @async
 * @function fetchClient
 * @description This function fetches a URL and returns the fetched text content, throws FetchException in case of errors.
 * @param {Event} event - The object of the event that triggered the fetch operation.
 * @param {string} url - The URL to be fetched.
 * @param {Object} options - The request options to be used in the fetch operation.
 * @throws Will throw an error if the fetch operation status code is above 400 or in case of network exceptions.
 * @return {Promise<Response>} A promise object represents the fetched text content.
 */
const fetchClient = async (event, url, options) => {
  return fetch(url, options)
  .then(async(response) => {
    if (response.status >= 400) {
      if (response.status === 401 || response.status === 403) {
        throw new CaptchaException('Captcha error in fetch', event)
      } else if (response.status === 400 || response.status === 404) {
        const body = await response?.text();
        logger.error(event, `This url is not valid ${url}: ${body}`);
        throw new MalformedUrlException(`This url is not valid ${url}: ${body}`, event);
      } else if (response.status > 404) {
        const body = await response?.text();
        logger.error(event, `Error to access to ${url}: ${body}`);
        throw new FetchException(`Error to access to ${url}: ${body}`, event, response.status);
      }
    }
    return response;
  })
  .catch((error) => {
    throw new FetchException(`Error on Fetching ${event.site.source}: ${error}`, event);
  });
}

module.exports = fetchClient;
