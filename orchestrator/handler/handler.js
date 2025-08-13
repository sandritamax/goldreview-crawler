const { orchestratorHandlerService } = require('../services/orchestrator-handler-service');
const { config } = require('../../common/config/config');

exports.handler = async (eventSQS, context) => {
  await config(context);
  try {
      for (const record of eventSQS.Records) {
        await orchestratorHandlerService(JSON.parse(record.body));
      }
  } catch (e) {
    //TODO send error to parser
    console.error("fail on orchestrator", e);
  }
}
