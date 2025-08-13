const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { TIQETS } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Headout', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });

  describe('Succeed', () => {
    it('Should crawl Headout with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: TIQETS,
          name: TIQETS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.tiqets.com/en/new-york-attractions-c260932/tickets-for-new-york-harbor-lights-cruise-p974212/",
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

    it.only('Should crawler Headout with reviews in all pages', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: TIQETS,
          name: TIQETS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.tiqets.com/en/new-york-attractions-c260932/tickets-for-new-york-harbor-lights-cruise-p974212/#reviews",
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

    it('Should crawler Headout requests', async () => {
      const event = {
        type: EventType.REQUEST,
        site: {
          source: TIQETS,
          name: TIQETS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.tiqets.com/en/madrid-attractions-c66254/tickets-for-prado-museum-p974035/",
        },
        payload: {
          url: "https://www.tiqets.com/web_api/reviews/product/974035?page=318&pageSize=20&language=es&sortField=date&sortDirection=desc",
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