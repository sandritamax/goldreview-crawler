const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const HistoryType = require("../../common/model/HistoryNumber");
const { GOOGLE } = require("../../common/model/SiteSource");
const { crawlerService } = require("../../crawler/services/crawler-service");

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Google', () => {
  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });

  describe('Succeed', () => {
    it('Should crawl Google with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLE,
          name: GOOGLE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.google.com/search?sca_esv=eb02f0240770053f&uds=ADvngMjcH0KdF7qGWtwTBrP0nt7dfyVq210j0KEYJljp8j1y0CcQdvf4gbjiErVXJhmmKYOUX3KtZfm2ihO-9ylbHRxEcP3lgNkNHv5C7Ry6l3nS1C3U3rbHKvV8zmZ8biv5wVZ4YPoW&si=ACC90nwjPmqJHrCEt6ewASzksVFQDX8zco_7MgBaIawvaF4-7ofiwz6r_2CDO-P1VZz3ZCW5pSy2sa9_xGHkaoXnGNALrtN77fXNtBtNVe-IADesNCZeRCt0svBPPSQdftVDy382KtIXoJ6bU9pcASlbjrMyG3IiNA%3D%3D&q=Thompson+Madrid,+by+Hyatt+Reviews&hl=en-ES&sa=X&ved=2ahUKEwi3y5njh8yHAxV_gf0HHYliE-4Q_4MLegQILxAQ&biw=1536&bih=703&dpr=1",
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

    it('Should crawl history of Google', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: GOOGLE,
          name: GOOGLE,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          history: HistoryType.TOTAL,
          url: "https://www.google.com/search?sca_esv=eb02f0240770053f&hl=en-ES&hotel_occupancy=2&uds=ADvngMjcH0KdF7qGWtwTBrP0nt7d0agyhkonr4yOSeK8BsD5XYNkkwgFiWefZSCAZ58Dio96ZTV4Pmd8JbCV59pFU8w-WJ4E7kcspovm8Ccje0Zk7zJdv-sVNH5Z9Cc5kQEF1FOT1uWnzwyExpTRaqMPWbujgi1yzA&si=ACC90nw6pbWgl1C1yAf0ViotehKE79dypRcSLSQypDe0LTIzo4MN5GKfR5hwJaIKoBbKuPw5y7Fv9mrS7rAYF1NNhiyfQBY6BBuUvYnpvUnS2_YKOsckqwcKbFmxBdVhT4zLzabzmOBL3ybiszmxt--4bVMGxYVSNg%3D%3D&q=Museo+Nacional+del+Prado+Reviews&sa=X&ved=2ahUKEwjX296diMyHAxWs8LsIHZqCJukQ_4MLegQIOBAO&biw=1536&bih=703&dpr=1.25;9",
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
  });
});
