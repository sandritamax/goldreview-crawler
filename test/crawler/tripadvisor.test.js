const SQSQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require("../../common/model/EventType");
const {crawlerService} = require("../../crawler/services/crawler-service");
const SiteSource = require("../../common/model/SiteSource");
const HistoryNumber = require("../../common/model/HistoryNumber");
const {v4: uuidv4} = require('uuid');

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SQSQueueGateway, "getInstance")
.mockImplementation(() => {
  return sqsMockFunctions;
});

describe('Crawling TripAdvisor', () => {

  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });

  it('Should crawler tripadvisor Island_Sandbar-Miami_Fl', async () => {

    const event = {
      id: uuidv4(),
      traceId: uuidv4(),
      timestamp: new Date().toISOString(),
      type: EventType.SITE,
      site: {
        url: "https://www.tripadvisor.com/AttractionProductReview-g34438-d20432190-2Hr_Private_Boat_Tour_Miami_Beach_Captain_Champagne_See_the_Island_Sandbar-Miami_Fl.html",
        source: SiteSource.TRIPADVISOR,
        stream_id: 1,
        tour_id: 1,
        company_id: 1,
        history: HistoryNumber.DEFAULT
      },
      delay: 0,
      linkedEvents: []
    }

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
      expect(event.type).toEqual(EventType.RESPONSE);
      expect(event.payload.request).not.toBeNull();
      expect(event.payload.reviews.length).toBeGreaterThan(0);
      return expect(event.payload.reviews.length).toBeLessThanOrEqual(10);
    });

    await crawlerService(event);
  });

  it('Should crawler tripadvisor without reviews', async () => {
    const event = {
      id: uuidv4(),
      traceId: uuidv4(),
      timestamp: new Date().toISOString(),
      type: EventType.SITE,
      site: {
        url: "https://www.tripadvisor.com/Attraction_Review-g1063738-d20141101-Reviews-Penedes_FineSelection-Vilafranca_del_Penedes_Catalonia.html",
        source: SiteSource.TRIPADVISOR,
        stream_id: 1,
        tour_id: 1,
        company_id: 1,
        history: HistoryNumber.DEFAULT
      },
      delay: 0,
      linkedEvents: []
    }

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
      expect(event.type).toEqual(EventType.RESPONSE);
      expect(event.payload.request).not.toBeNull();
      return expect(event.payload.reviews.length).toBe(0);
    });

    await crawlerService(event);
  });

  it('Should crawler tripadvisor and create page to crawl historical reviews',
      async () => {
        const event = {
          id: uuidv4(),
          traceId: uuidv4(),
          timestamp: new Date().toISOString(),
          type: EventType.SITE,
          site: {
            url: "https://www.tripadvisor.com/AttractionProductReview-g187497-d13429694-Sagrada_Familia_Fast_Track_Guided_Tour_with_optional_Tower-Barcelona_Catalonia.html",
            source: SiteSource.TRIPADVISOR,
            stream_id: 1,
            tour_id: 1,
            company_id: 1,
            history: HistoryNumber.TOTAL
          },
          delay: 0,
          linkedEvents: []
        }

        sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(
            (event) => {
              if (event.type === EventType.RESPONSE) {
                expect(event.payload.reviews.length).toBeGreaterThan(0);
                expect(event.payload.request).not.toBeUndefined();
                expect(event.linkedEvents.length).toBeGreaterThan(10);
                expect(event.linkedEvents).not.toContain(event.id);
                return expect(event.payload.reviews.length).toBeLessThanOrEqual(10);
              }
              if (event.type === EventType.REQUEST) {
                expect(event.payload.reviews).toBeUndefined();
                expect(event.payload).not.toBeUndefined();
                expect(event.payload.url).toMatch(/-or\d+/);
              } else {
                //force fail
                expect.hasAssertions();
              }
            });

        await crawlerService(event);
      });

  it('Should crawler simple request (event from pagination)', async () => {
    const event = {
      "id": "07d4a4aa-27f8-45e6-a224-bf5a3dfc48af",
      "traceId": "6dac4b4a-6ea8-4a67-92ff-f9455904d9a4",
      "timestamp": "2024-07-22T13:29:53.645Z",
      "type": "REQUEST",
      "site": {
        "url": "https://www.tripadvisor.com/AttractionProductReview-g187497-d13429694-Sagrada_Familia_Fast_Track_Guided_Tour_with_optional_Tower-Barcelona_Catalonia.html",
        "source": "TRIPADVISOR",
        "stream_id": 1,
        "tour_id": 1,
        "company_id": 1,
        "history": 1.7976931348623157e+308
      },
      "payload": {
        "url": "https://www.tripadvisor.com/AttractionProductReview-g187497-d13429694-Sagrada_Familia_Fast_Track_Guided_Tour_with_optional_Tower-Barcelona_Catalonia.html-or10",
        "tries": 0
      },
      "delay": 0,
      "linkedEvents": [
        "5b2febc4-a899-487d-a8c0-79de3de7877a",
        "1161f99f-43b3-48bc-a186-5e121bcd0e8e",
        "8c67ec36-a89a-4f60-a7b7-4f47c57d7367"
      ]
    };

    sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(
        (event) => {
          expect(event.payload.reviews.length).toBeGreaterThan(0);
          expect(event.payload.request).not.toBeUndefined();
          expect(event.linkedEvents.length).toBe(3);
          return expect(event.payload.reviews.length).toBeLessThanOrEqual(10);
        });

    await crawlerService(event);
  });

	it('Should crawler simple request (cheking date)', async () => {
		const event = {
			"id": "07d4a4aa-27f8-45e6-a224-bf5a3dfc48af",
			"traceId": "6dac4b4a-6ea8-4a67-92ff-f9455904d9a4",
			"timestamp": "2024-07-22T13:29:53.645Z",
			"type": "REQUEST",
			"site": {
				"url": "https://www.tripadvisor.es/AttractionProductReview-g31352-d11450233-Private_Soldier_Pass_Trail_Jeep_Tour_from_Sedona-Sedona_Arizona.html",
				"source": "TRIPADVISOR",
				"stream_id": 1,
				"tour_id": 1,
				"company_id": 1,
				"history": 1.7976931348623157e+308
			},
			"payload": {
				"url": "https://www.tripadvisor.es/AttractionProductReview-g31352-d11450233-Private_Soldier_Pass_Trail_Jeep_Tour_from_Sedona-Sedona_Arizona.html-or240",
				"tries": 0
			},
			"delay": 0,
			"linkedEvents": [
				"5b2febc4-a899-487d-a8c0-79de3de7877a",
				"1161f99f-43b3-48bc-a186-5e121bcd0e8e",
				"8c67ec36-a89a-4f60-a7b7-4f47c57d7367"
			]
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(
			(event) => {
				expect(event.payload.reviews.length).toBeGreaterThan(0);
				expect(event.payload.request).not.toBeUndefined();
				expect(event.linkedEvents.length).toBe(3);
				expect(event.payload.reviews.length).toBeLessThanOrEqual(10);
				expect(event.payload.reviews[0].date).not.toBeNull();
				expect(event.payload.reviews[0].date).not.toBe('');
			});

		await crawlerService(event);
	});

	// https://www.tripadvisor.es/AttractionProductReview-g31310-d11448246-Small_Group_or_Pri[…]d_Canyon_with_Sedona_Tour_from_Phoenix-Phoenix_Arizona.html
	// https://www.tripadvisor.es/AttractionProductReview-g31352-d11450233-Private_Soldier_Pass_Trail_Jeep_Tour_from_Sedona-Sedona_Arizona.html
	// https://www.tripadvisor.es/AttractionProductReview-g31352-d11473441-The_Outlaw_Trail_Jeep_Tour_of_Sedona-Sedona_Arizona.html
	// https://www.tripadvisor.es/AttractionProductReview-g31352-d23278930-Half_day_Sedona_Sightseeing_Tour-Sedona_Arizona.html

	it('Should crawler total (cheking date)', async () => {
		const event = {
			"id": "07d4a4aa-27f8-45e6-a224-bf5a3dfc48af",
			"traceId": "6dac4b4a-6ea8-4a67-92ff-f9455904d9a4",
			"timestamp": "2024-07-22T13:29:53.645Z",
			"type": "SITE",
			"site": {
				"url": "https://www.tripadvisor.es/AttractionProductReview-g31352-d23278930-Half_day_Sedona_Sightseeing_Tour-Sedona_Arizona.html",
				"source": "TRIPADVISOR",
				"stream_id": 1,
				"tour_id": 1,
				"company_id": 1,
				"history": 1.7976931348623157e+308
			},
			"delay": 0,
			"linkedEvents": [
			]
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation(
			(event) => {
				expect(event.payload).not.toBeUndefined();
			});

		await crawlerService(event);
	});

});