const { isNullUndefined } = require("../../common/utils/utils");

/**
 * @class Browser
 * An instance of this class corresponds to a Chrome browser hosted in the AWS VM
 */
class Browser {
  connection;
  host;

  constructor(host) {
    this.host = host;
  }

  equalToHost(host) {
    return this.host.ip === host?.ip && this.host.port === host?.port;
  }

	async newPage (setInterceptor = false) {
		const page = await this.connection.newPage();
		if(setInterceptor) {
			await page.setRequestInterception(setInterceptor);
		}
		return page;
  }

  async disconnect() {
    return this.connection.disconnect();
  }

  isConnected() {
    return !isNullUndefined(this.connection) && this.connection.connected;
  }
}

module.exports = Browser;