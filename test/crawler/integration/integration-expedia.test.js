const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryType = require("../../../common/model/HistoryNumber");
const { EXPEDIA } = require("../../../common/model/SiteSource");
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

describe('Crawling Expedia', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {

    it('Should crawler Expedia with reviews in all pages', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: EXPEDIA,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.expedia.com/things-to-do/circle-line-new-york-harbor-lights-evening-cruise.a255366.activity-details?endDate=2023-07-05&location=New%20York%20%28and%20vicinity%29%2C%20New%20York%2C%20United%20States%20of%20America&rid=178293&selectedId=&slimSearchKeyword=Circle%20Line%20Cruises&sort=RECOMMENDED&startDate=2023-07-04&swp=on",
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