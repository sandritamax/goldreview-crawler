const Host = require("../../common/model/Host");
const Browser = require("../model/Browser");
const TimeoutException = require("../../common/exceptions/timeout-exception");
const puppeteer = require("puppeteer-core");
const { timeout } = require("../../common/utils/utils");
const { config } = require("../../common/config/config");

class PuppeteerClient {
  static #instance;
  #browsers = [];
  configuration;

  static async getInstance() {
    if (!PuppeteerClient.#instance) {
      const puppeter = new PuppeteerClient();
      const configuration = await config();
      await puppeter.initialized(configuration);
      PuppeteerClient.#instance = puppeter;
    }
    return PuppeteerClient.#instance;
  }

  async initialized(configuration) {
    this.configuration = configuration;
    const listOfLocations = this.configuration.remote.browsers.locations;
    this.#browsers = listOfLocations.map(location => {
      return new Browser(new Host(location.ip, location.port));
    });
  }

  /**
   * @deprecated
   * This method is deprecated and will be removed in a future version.
   */
  async newPage() {
    const browser = await this.getBrowser();
    return browser.connection.newPage();
  }

  async getBrowser(hosts) {
    const browser = this.getNextUnUsedBrowsers(hosts);
    if (!browser.isConnected()) {
      browser.connection = await this.#connect(browser)
    }
    return browser;
  }

  async #connect(browser) {
    return Promise.race([
      puppeteer.connect({
        browserURL: `http://${browser.host.ip}:${browser.host.port}`,
        defaultViewport: null,
      }),
      timeout(this.configuration.puppeteer.timeout, () => {
        return new TimeoutException("Timeout Connection", browser.host);
      })
    ]);
  }

  /**
   * This method is used to get the next unused browsers
   * @param {Array} hosts - The host array we check for unused browsers.
   * @returns {Browser} Returns the next unused browser from the host array.
   */
  getNextUnUsedBrowsers(hosts = null) {
    let unUsedBrowsers = hosts ?
      this.#browsers.filter((browser) => !hosts.some((host) => browser.equalToHost(host))) :
      this.#browsers;

    if (unUsedBrowsers.length === 0) {
      unUsedBrowsers = this.#browsers;
    }
    return unUsedBrowsers[Math.floor(Math.random() * unUsedBrowsers.length)];
  }

  async scrollToBottom(page) {
    await page.evaluate(async () => {
      await new Promise((resolve, reject) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;

          if (totalHeight >= scrollHeight) {
            clearInterval(timer);
            resolve();
          }
        }, 200);
      });
    });
  }

  /**
   *
   * @deprecated this method will be moved to Utils
   *
   */
  async delay(time) {
    return new Promise(function (resolve) {
      setTimeout(resolve, time);
    });
  }
}

module.exports = PuppeteerClient;
