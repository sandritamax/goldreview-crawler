const { parserHandlerService } = require('../services/parser-handler-service');

exports.handler = async (eventSQS) => {
  try {
    for (const record of eventSQS.Records) {
      const response = await parserHandlerService(JSON.parse(record.body));
      console.log('event received: ' + response);
    }
  } catch (e) {
    console.error("fail on parser", e);
  }
}
