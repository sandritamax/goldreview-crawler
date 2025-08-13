const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const Response = require('../../common/model/Response');
const { GOOGLEMAPS } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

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
    it('Should crawl Google Maps with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLEMAPS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.google.es/maps/place/Novo+Tour/@-36.8928537,-60.3250492,21z/data=!4m6!3m5!1s0x959445c87695d23d:0x9557722ea2ec5b89!8m2!3d-36.8929549!4d-60.3249289!16s%2Fg%2F11btx0mc_h?entry=ttu",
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

    it('Should crawl history of Google Maps', async () => {
      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLEMAPS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          history: HistoryType.TOTAL,
          url: "https://www.google.es/maps/place/Novo+Tour/@-36.8928537,-60.3250492,21z/data=!4m6!3m5!1s0x959445c87695d23d:0x9557722ea2ec5b89!8m2!3d-36.8929549!4d-60.3249289!16s%2Fg%2F11btx0mc_h?entry=ttu",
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

    it('Should crawl history of Google Maps with only one page of reviews', async () => {
      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLEMAPS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          history: HistoryType.TOTAL,
          url: "https://www.google.es/maps/place/Next+Stop+Tours/@-32.8964869,-68.820628,21z/data=!4m6!3m5!1s0x967e09450b5a07c5:0x725926f453ea68dd!8m2!3d-32.8964663!4d-68.8205229!16s%2Fg%2F11kqw7rwth?entry=ttu",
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

    it('Should crawl Google Maps without reviews in the page', async () => {
      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLEMAPS,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          history: HistoryType.TOTAL,
          url: "https://www.google.es/maps/place/Mendoza+Customized+Tours/@-32.9127986,-68.8522196,21z/data=!4m6!3m5!1s0x967e09dd51ff509b:0xd781d8a0621c3718!8m2!3d-32.9127073!4d-68.85213!16s%2Fg%2F11vjph6qkr?entry=ttu",
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				expect(event.payload).toBeInstanceOf(Response);
				expect(event.payload.reviews.length).toBe(0);
				return expect(event.type).toBe(EventType.RESPONSE);
      });

      await crawlerService(requestEvent);
    });
  });
});
