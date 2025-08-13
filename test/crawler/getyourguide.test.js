const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { GETYOURGUIDE } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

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
    it('Should crawl GetYourGuide with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/tours-france-l1320/private-walking-tour-of-tours-historical-center-t17109/?ranking_uuid=6c5b8666-5adc-4654-8f49-284ab93f77db",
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

    it('Should crawl GetYourGuide without reviews in the page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/tours-france-l1320/tours-private-guided-walking-tour-t541600/",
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

    it('Should crawl history of GetYourGuide with several pages', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/loire-valley-chateaux-l7956/loire-valley-chateau-royal-d-amboise-entrance-ticket-t258227/?ranking_uuid=f4c40b62-1ab3-4902-ab83-10d55a17163a",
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

    it('Should crawl history of GetYourGuide with only one page of reviews', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/tours-france-l1320/immersive-guided-tour-of-tours-in-the-13th-century-t495049/",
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

    it('Should crawl GetYourGuide requests', async () => {
      const event = {
        type: EventType.REQUEST,
        site: {
          source: GETYOURGUIDE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.getyourguide.com/tours-france-l1320/private-walking-tour-of-tours-historical-center-t17109/?ranking_uuid=6c5b8666-5adc-4654-8f49-284ab93f77db",
        },
        payload: {
          url: "https://travelers-api.getyourguide.com/activities/17109/reviews?limit=9&offset=0&sort=date:desc",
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