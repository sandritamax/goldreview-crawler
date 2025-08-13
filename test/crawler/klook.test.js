const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { KLOOK } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Klook', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {
    it('Should crawl Klook with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: KLOOK,
          name: KLOOK,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.klook.com/es/activity/28587-coron-island-escapade-day-tour/",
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

    it('Should crawler Klook with reviews in all pages', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: KLOOK,
          name: KLOOK,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.klook.com/es/activity/28587-coron-island-escapade-day-tour/",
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

    it('Should crawler Klook requests', async () => {

      const event = {
        type: EventType.REQUEST,
        site: {
          source: KLOOK,
          name: KLOOK,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.klook.com/es/activity/28587-coron-island-escapade-day-tour/",
        },
        payload: {
          url: "https://www.klook.com/v1/experiencesrv/activity/component_service/activity_reviews_list?activity_id=28587&page=1&limit=10&star_num=&lang=&sort_type=1&only_image=false&sub_category_id=2&k_currency=EUR&preview=0",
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