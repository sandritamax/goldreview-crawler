const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryType = require("../../../common/model/HistoryNumber");
const { GETYOURGUIDE } = require("../../../common/model/SiteSource");
const { crawlerService } = require("../../../crawler/services/crawler-service");
const { storeService } = require("../../../store/services/store-service")

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling GetYourGuide', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {

    it('Should crawler GetYourGuide with reviews in all pages', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/zurich-l55/zurich-2-hour-sightseeing-bus-tour-t921/",
          history: HistoryType.TOTAL
        }
      }

      const events = [];

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(async(event) => {
        events.push(event);
      });

      await crawlerService(event); 
      
      for (const event of events) {
        if (event.type === EventType.RESPONSE || event.type === EventType.ERROR) {
          await storeService(event);
        } else if (event.type === EventType.REQUEST) {
          await crawlerService(event);
        }
      }
    });
  });
});