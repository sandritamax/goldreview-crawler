const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const EventType = require('../../../common/model/EventType');
const HistoryType = require("../../../common/model/HistoryNumber");
const { GOOGLEREVIEWS } = require("../../../common/model/SiteSource");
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
          source: GOOGLEREVIEWS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.google.com/search?sa=X&sca_esv=cd649ae873aa4223&sca_upv=1&hl=it&authuser=0&biw=1536&bih=703&tbm=lcl&q=towns%20of%20italy%20-%20cooking%20school%20-%20florence%20firenze%20recensioni&rflfq=1&num=20&stick=H4sIAAAAAAAAAONgkxI2MjI3M7awsDS1NDY1sjAyMLMw28DI-IrRtiS_PK9YIT9NIbMkMadSQVchOT8_OzMvXaE4OSM_PwcokJaTX5Sal5yqkJYJpKtSFYpSk1PzijPz8zIXsVKmHwAE15qCmgAAAA&rldimm=2276388959352820686&ved=0CAgQ5foLahcKEwiYhpGs7uKIAxUAAAAAHQAAAAAQBA#lkt=LocalPoiReviews&arid=ChdDSUhNMG9nS0VJQ0FnSUNIdzY2TTVRRRAB",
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