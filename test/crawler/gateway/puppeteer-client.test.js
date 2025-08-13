const PuppeteerClient = require("../../../crawler/publisher/puppeteer-client");
const Browser = require("../../../crawler/model/Browser");
const Host = require("../../../common/model/Host");
jest.mock("../../../common/config/config", () => {
  return {
    config: jest.fn(() => {
      return Promise.resolve({
        remote: {
          browsers: {
            locations: [{ 'ip': '127.0.0.1', 'port': '1001' }, { 'ip': '127.0.0.2', 'port': '1002' },
              { 'ip': '127.0.0.3', 'port': '1001' }, { 'ip': '127.0.0.4', 'port': '1001' }]
          }
        }
      })
    })
  };
});

describe("Pupperter Gateway", () => {
  const locations = [{ 'ip': '127.0.0.1', 'port': '1001' }, { 'ip': '127.0.0.2', 'port': '1002' },
    { 'ip': '127.0.0.3', 'port': '1001' }, { 'ip': '127.0.0.4', 'port': '1001' }];
  const browsers = locations.map(location => {
    return new Browser(new Host(location.ip, location.port));
  });

  it("get unused browser", async () => {
    const client = await PuppeteerClient.getInstance();
    const browser = client.getNextUnUsedBrowsers();
    expect(browsers.some(
        expectedBrowser => expectedBrowser.equalToHost(browser.host))).toBe(
        true);
  });

  it("get unused browser filtering the used one", async () => {
    const client = await PuppeteerClient.getInstance();
    const expectedBrowsers = browsers.filter((browser) => !browser.equalToHost(browsers[0].host));
    const result = client.getNextUnUsedBrowsers([browsers[0].host]);
    expect(expectedBrowsers.some(browser => browser.equalToHost(result.host)))
    .toBe(true);
  });

  it('get unused browser filtering the used two', async () => {
    const client = await PuppeteerClient.getInstance();
    const expectedBrowsers = browsers.filter(
      (browser) => !browser.equalToHost(browsers[0].host) || !browser.equalToHost(browsers[1].host));
    const result = client.getNextUnUsedBrowsers([browsers[0].host, browsers[1].host]);
    expect(expectedBrowsers.some(browser => browser.equalToHost(result.host)))
    .toBe(true);
  });

  it('get unused browser filtering the used tree', async () => {
    const client = await PuppeteerClient.getInstance();
    const expectedBrowsers = browsers.filter(
      (browser) => !browser.equalToHost(browsers[0].host)
        || !browser.equalToHost(browsers[1].host)
        || !browser.equalToHost(browsers[2].host));
    const result = client.getNextUnUsedBrowsers([browsers[0].host, browsers[1].host, browsers[2].host]);
    expect(expectedBrowsers.some(browser => browser.equalToHost(result.host)))
    .toBe(true);
  });

  it("get any browser when all browser where used", async () => {
    const client = await PuppeteerClient.getInstance();
    const browser = client.getNextUnUsedBrowsers(
      [browsers[0].host, browsers[1].host, browsers[3].host, browsers[2].host]);
    expect(browsers.some(
        expectedBrowser => expectedBrowser.equalToHost(browser.host))).toBe(
        true);
  });
});