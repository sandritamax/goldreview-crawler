const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryType = require("../../../common/model/HistoryNumber");
const { GOOGLEMAPS } = require("../../../common/model/SiteSource");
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

describe('Crawling Google Maps', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {

    it('Should crawler Google with reviews in all pages', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: GOOGLEMAPS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.google.com/maps/place/Red+Rock+Western+Jeep+Tours/@34.8628746,-111.8103463,15z/data=!4m8!3m7!1s0x872da15805ee5921:0xcf4cf9f0286568d!8m2!3d34.8628746!4d-111.8103463!9m1!1b1!16s%2Fg%2F1tk_k5j1?entry=ttu&g_ep=EgoyMDI0MDkwOC4wIKXMDSoASAFQAw%3D%3D",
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
          console.log('nuevo evento entrando al store');
          //await storeService(event);
        } else if (event.type === EventType.REQUEST) {
          await crawlerService(event);
        }
      }
    });
  });
});