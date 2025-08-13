const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { CIVITATIS } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Civitatis', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });

  describe('Succeed', () => {
    it('Should crawl Civitatis with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: CIVITATIS,
          name: CIVITATIS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.civitatis.com/en/travel-insurance/",
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.site).toEqual(requestEvent.site);
        expect(event.type).toEqual(EventType.RESPONSE);
        expect(event.payload).not.toBeNull();
        return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
      });

      await crawlerService(requestEvent);
    });

    it('Should crawl Civitatis without reviews in the page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: CIVITATIS,
          name: CIVITATIS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.civitatis.com/ar/tours/tour-sidecar-tours/?_gl=1*1cf8dik*_up*MQ..*_ga*MTA5NzYxNDQ3OS4xNzIzMDQ4NDIy*_ga_TN9QD45KNE*MTcyMzA0ODQyMi4xLjEuMTcyMzA0ODQ2MS4wLjAuMA..*_ga_216706797*MTcyMzA0ODQyMi4xLjAuMTcyMzA0ODQ2MS4wLjAuMTEwMTg3ODg2MQ..*_ga_QJQ54CTKPM*MTcyMzA0ODQyMi4xLjEuMTcyMzA0ODQ2Mi4wLjAuMA..",
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.site).toEqual(requestEvent.site);
        expect(event.type).toEqual(EventType.RESPONSE);
        expect(event.payload).not.toBeNull();
        return expect(event.payload.reviews.length).toBe(0);
      });

      await crawlerService(requestEvent);
    });

    it('Should crawl history of Civitatis with several pages', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: CIVITATIS,
          name: CIVITATIS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.civitatis.com/en/travel-insurance/",
          history: HistoryType.TOTAL
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        if (event.type === EventType.RESPONSE) {
          expect(event.linkedEvents.length).toBeGreaterThanOrEqual(1);
          expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1)
        }
        return expect(event.payload).not.toBeNull();
      });

      await crawlerService(event);
    });

    it('Should crawl history of Civitatis with only one page of reviews', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: CIVITATIS,
          name: CIVITATIS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.civitatis.com/ar/tours/excursion-castillos-chambord-chenonceau/?_gl=1*1v8depk*_up*MQ..*_ga*MTA5NzYxNDQ3OS4xNzIzMDQ4NDIy*_ga_TN9QD45KNE*MTcyMzA0ODQyMi4xLjEuMTcyMzA0ODQ2OC4wLjAuMA..*_ga_216706797*MTcyMzA0ODQyMi4xLjAuMTcyMzA0ODQ2OC4wLjAuMTEwMTg3ODg2MQ..*_ga_QJQ54CTKPM*MTcyMzA0ODQyMi4xLjEuMTcyMzA0ODQ2OS4wLjAuMA..",
          history: HistoryType.TOTAL
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        if (event.type === EventType.RESPONSE) {
          expect(event.linkedEvents.length).toBe(0);
          expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1)
        }
        return expect(event.payload).not.toBeNull();
      });

      await crawlerService(event);
    });

    it('Should crawl Civitatis requests', async () => {
      const event = {
        type: EventType.REQUEST,
        site: {
          source: CIVITATIS,
          name: CIVITATIS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.civitatis.com/ar/tarjeta-esim-francia/",
        },
        payload: {
          url: "https://www.civitatis.com/en/travel-insurance/reviews/2/",
          method: "GET"
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type).toEqual(EventType.RESPONSE);
        expect(event.payload).not.toBeNull();
        return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
      });

      await crawlerService(event);
    });
  });
});
