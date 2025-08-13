const SQSQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryNumber = require('../../../common/model/HistoryNumber');
const { TRIPADVISOR } = require("../../../common/model/SiteSource");
const { crawlerService } = require("../../../crawler/services/crawler-service");
const { storeService } = require("../../../store/services/store-service");

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SQSQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Tripadvisor', () => {

  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {
    it('Should crawl Tripadvisor with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: TRIPADVISOR,
          stream_id: 1,
          tour_id: 1,
          company_id: 1,
					url: 'https://www.tripadvisor.com/AttractionProductReview-g188113-d11476247-Rhine_Falls_and_Stein_am_Rhein_Half_Day_Tour_from_Zurich-Zurich.html',
					history: HistoryNumber.TOTAL
        }
      }

      const events = [];
      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(async(event) => {
        events.push(event);
      });
      
      await crawlerService(requestEvent);

      for (const event of events) {
        if (event.type === EventType.RESPONSE) {
          await storeService(event);
        } else if (event.type === EventType.REQUEST) {
          await crawlerService(event);
        }
      }
    });
  });
});