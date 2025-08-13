const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { HEADOUT } = require("../../common/model/SiteSource");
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
          source: HEADOUT,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.headout.com/castel-sant-angelo-tickets/secrets-beneath-castel-santangelo-guided-tour-e-19556/",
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
          source: HEADOUT,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.headout.com/combos/combo-summit-one-vanderbilt-empire-state-building-tickets-e-28954/",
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
          source: HEADOUT,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.headout.com/castel-sant-angelo-tickets/secrets-beneath-castel-santangelo-guided-tour-e-19556/",
        },
        payload: {
          url: "https://api-ho.headout.com/api/v2/review/tour-group/id/19556/?language=EN&limit=30&filter-type=TOP&offset=30",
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

  // describe('Excecptions', () => {
  //   it('Should crawler Viator without reviews in the page', async () => {

  //     const event = {
  //       type: EventType.SITE,
  //       site: {
  //         source: VIATOR,
  //         name: Site.VIATOR,
  //         stream_id:1,
  //         tour_id: 1,
  //         company_id: 1,
  //         url: "https://www.viator.com/es-ES/tours/Punta-Cana/Hoyo-Azul-Private-Experience-and-Scape-Park/d794-425969P7",
  //       }
  //     }

  //     sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
  //       return expect(event).not.toBeNull();
  //     });

  //     await crawlerService(event);
  //   });
  // });
  // it('Yosemite-National-Park-and-Giant-Sequoias-Trip', async () => {

  //   const event = {
  //     type: EventType.SITE,
  //     site: {
  //       source: VIATOR,
  //       name: Site.VIATOR,
  //       stream_id:1,
  //       tour_id: 1,
  //       company_id: 1,
  //       url: "https://www.viator.com/tours/San-Francisco/Yosemite-National-Park-and-Giant-Sequoias-Trip/d651-2402YNP",
  //     }
  //   }

  //   sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
  //     return expect(event).not.toBeNull();
  //   });

  //   await crawlerService(event);
  // });
});