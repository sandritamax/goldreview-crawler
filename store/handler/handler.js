const { storeService } = require('../services/store-service');
const { config } = require('../../common/config/config');

exports.handler = async (eventSQS,context) => {
  await config(context);
  try {
    for (const record of eventSQS.Records) {
      await storeService(JSON.parse(record.body));
    }

  } catch (e) {
    //TODO set logger
    console.error("fail on store", e);
  }
}
