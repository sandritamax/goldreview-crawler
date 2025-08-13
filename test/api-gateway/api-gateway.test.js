const app = require("../../api-gateway/controller/api-controller");
const request = require("supertest");
const Site = require("../../common/model/Site");
const SQSQueueGateway = require("../../common/gateway/sqs-queue-gateway");
const EventType = require("../../common/model/EventType");
const SiteSource = require("../../common/model/SiteSource");
const HistoryType = require("../../common/model/HistoryNumber");

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
  sendMessageToParser: jest.fn(),
};

jest.spyOn(SQSQueueGateway, "getInstance")
.mockImplementation(() => {
  return sqsMockFunctions;
});

describe("API Gateway", () => {
  it("Create an event to read one page", async () => {

    const site = {
      url: 'https://www.viator.com/tours/San-Francisco/Yosemite-National-Park-and-Giant-Sequoias-Trip/d651-2402YNP',
      stream_id: 100554,
      tour_id: 100076,
      company_id: 100015,
      site: 'VIATOR',
      first_run: false
    }

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
      expect(event).not.toBeNull();
      expectedSite = new Site(site.url, site.site, site.stream_id, site.tour_id,
          site.company_id, HistoryType.DEFAULT);
      expect(event.site).toEqual(expectedSite);
      expect(event.type).toEqual(EventType.SITE);
    });

    const response = await request(app)
    .post('/start')
    .send(site)
    .expect('Content-Type', 'application/json; charset=utf-8')
    .expect(200);

    expect(response.body).toEqual({"message": "started"});
  });

  it("Create an event to read the history", async () => {

    const site = {
      url: "http://example.com",
      site: SiteSource.VIATOR,
      stream_id: 0,
      tour_id: 123,
      company_id: 456,
      first_run: true
    }

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
      expect(event).not.toBeNull();
      expectedSite = new Site(site.url, site.site, site.stream_id, site.tour_id,
          site.company_id, HistoryType.TOTAL);
      expect(event.site).toEqual(expectedSite);
      expect(event.type).toEqual(EventType.SITE);
    });

    const response = await request(app)
    .post('/start')
    .send(site)
    .expect('Content-Type', 'application/json; charset=utf-8')
    .expect(200);

    expect(response.body).toEqual({"message": "started"});
  });

  it("Check", async () => {

    const site = {
      url: 'https://www.tripadvisor.es/AttractionProductReview-g562812-d11448073-City_Sightseeing_Benalmadena_Hop_On_Hop_Off_Bus_Tour-Benalmadena_Costa_del_Sol_Pro.html',
      stream_id: 4343,
      tour_id: 986,
      company_id: 17,
      site: 'TRIPADVISOR',
      first_run: true
    }

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
      expect(event).not.toBeNull();
    });

    const response = await request(app)
    .post('/start')
    .send(site)
    .expect('Content-Type', 'application/json; charset=utf-8')
    .expect(200);

    expect(response.body).toEqual({"message": "started"});
  });
});