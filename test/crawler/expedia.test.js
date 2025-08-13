const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const { EXPEDIA } = require('../../common/model/SiteSource');
const { crawlerService } = require('../../crawler/services/crawler-service');
const HistoryNumber = require('../../common/model/HistoryNumber');

jest.setTimeout(240000);

const sqsMockFunctions = {
	sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, 'getInstance')
		.mockImplementation(() => {
			return sqsMockFunctions;
		});

describe('Crawling Expedia', () => {
	beforeEach(() => {
		sqsMockFunctions.sendMessageToOrchestrator.mockClear();
	});

	it('Should crawl Expedia all reviews with many pages', async () => {
		const requestEvent = {
			type: EventType.SITE,
			site: {
				source: EXPEDIA,
				stream_id: 1,
				tour_id: 1,
				company_id: 1,
				url: 'https://www.expedia.com/things-to-do/manhattan-architecture-yacht-cruise.a1349650.activity-details?endDate=2024-08-15&location=New%20York%20%28and%20vicinity%29%2C%20New%20York%2C%20United%20States%20of%20America&rid=178293&slimSearchKeyword=Classic%20Harbor%20Line&sort=RECOMMENDED&startDate=2024-08-01&swp=on',
				history: HistoryNumber.TOTAL
			}
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			if (event.type === EventType.RESPONSE) {
				expect(event.payload.reviews.length).toBeGreaterThan(0);
				expect(event.payload.request).not.toBeUndefined();
				expect(event.linkedEvents.length).toBeGreaterThan(0);
				return expect(event.linkedEvents).not.toContain(event.id);
			}
			if (event.type === EventType.REQUEST) {
				expect(event.payload.reviews).toBeUndefined();
				expect(event.payload).not.toBeUndefined();
				expect(event.payload.body).not.toBeUndefined();
				expect(event.linkedEvents.length).toBeGreaterThan(0);
				return expect(event.linkedEvents).not.toContain(event.id);
			} else {
				//force fail
				return expect.hasAssertions();
			}
		});

		await crawlerService(requestEvent);
	});

	it('Should crawl Expedia all reviews but only has one page', async () => {
		const requestEvent = {
			type: EventType.SITE,
			site: {
				source: EXPEDIA,
				stream_id: 1,
				tour_id: 1,
				company_id: 1,
				url: 'https://www.expedia.es/things-to-do/visita-con-audioguia-a-la-plaza-de-toros-de-las-ventas-y-museo-taurino.a2835544.detalles-de-la-actividad',
				history: HistoryNumber.DEFAULT
			},
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			console.log(event);
			expect(event.site).toEqual(requestEvent.site);
			expect(event.type).toEqual(EventType.RESPONSE);
			expect(event.payload).not.toBeNull();
			return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
		});

		await crawlerService(requestEvent);
	});


	it('Should crawl Expedia on execute one paginated page', async () => {
		const requestEvent = {
			"id": "33889ba7-978b-4f02-b391-bb1d88464c48",
			"traceId": "b95a7fc2-86be-454a-91d6-7947ec2953b4",
			"timestamp": "2024-08-01T04:08:01.237Z",
			"type": "REQUEST",
			"site": {
				"source": "EXPEDIA",
				"stream_id": 1,
				"tour_id": 1,
				"company_id": 1,
				"url": "https://www.expedia.com/things-to-do/manhattan-architecture-yacht-cruise.a1349650.activity-details?endDate=2024-08-15&location=New%20York%20%28and%20vicinity%29%2C%20New%20York%2C%20United%20States%20of%20America&rid=178293&slimSearchKeyword=Classic%20Harbor%20Line&sort=RECOMMENDED&startDate=2024-08-01&swp=on"
			},
			"payload": {
				"headers": {
					"Accept": "application/json, text/plain, */*",
					"Accept-Encoding": "gzip, deflate, br, zstd",
					"Currency": "EUR",
					"Priority": "u=1, i",
					"Sec-Ch-Device-Memory": "8",
					"Sec-Ch-Ua": "\"Chromium\";v=\"124\", \"Google Chrome\";v=\"124\", \"Not-A.Brand\";v=\"99\"",
					"Sec-Ch-Ua-Arch": "\"x86\"",
					"Sec-Ch-Ua-Full-Version-List": "\"Chromium\";v=\"124.0.6367.93\", \"Google Chrome\";v=\"124.0.6367.93\", \"Not-A.Brand\";v=\"99.0.0.0\"",
					"Sec-Ch-Ua-Mobile": "?0",
					"Sec-Ch-Ua-Model": "\"\"",
					"Sec-Ch-Ua-Platform": "\"Windows\"",
					"Sec-Fetch-Dest": "empty",
					"Sec-Fetch-Mode": "cors",
					"Sec-Fetch-Site": "same-origin",
					"Sentry-Trace": "679421b114444a96b4055a223cb22928-8248478b42afac11-1",
					"Token": "",
					"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
				},
				"method": "GET",
				"url": "https://www.expedia.com/things-to-do/manhattan-architecture-yacht-cruise.a1349650.activity-details?endDate=2024-08-15&location=New%20York%20%28and%20vicinity%29%2C%20New%20York%2C%20United%20States%20of%20America&rid=178293&slimSearchKeyword=Classic%20Harbor%20Line&sort=RECOMMENDED&startDate=2024-08-01&swp=on",
				"body": {
					"pageSize": 100,
					"pageNumber": 4,
					"sort": {
						"selections": [
							{
								"id": "sort",
								"value": "REVIEWS_SORT_NEWEST_TO_OLDEST"
							}
						]
					}
				},
				"tries": 0
			},
			"delay": 0,
			"linkedEvents": []
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			console.log(event);
			expect(event.site).toEqual(requestEvent.site);
			expect(event.type).toEqual(EventType.RESPONSE);
			expect(event.payload).not.toBeNull();
			return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
		});

		await crawlerService(requestEvent);
	});

	describe('Exceptions', () => {
    it('Should crawler expedia without reviews', async () => {
      const event = {
        type: EventType.SITE,
        site: {
          source: EXPEDIA,
          stream_id: 1,
          tour_id: 1,
          company_id: 1,
          url: 'https://www.expedia.es/things-to-do/parque-warner-desde-madrid-excursion-de-un-dia.a46325668.detalles-de-la-actividad?&rid=178281&location=Madrid+%28y+alrededores%29%2C+Comunidad+de+Madrid%2C+Espa%C3%B1a&startDate=2024-06-26&endDate=2024-07-10&filter.categories=Attractions,Attractions|AttractionTickets&sort=RECOMMENDED&swp=on',
          history: HistoryNumber.TOTAL
        },
      };

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.payload.reviews.length).toBe(0);
        return expect(event.type).toBe(EventType.RESPONSE);
      });

      await crawlerService(event);
    });

    it('Should crawler expedia without reviews with the other structure', async () => {
      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: EXPEDIA,
          stream_id: 1,
          tour_id: 1,
          company_id: 1,
          url: 'https://www.expedia.com/things-to-do/parque-warner-desde-madrid-excursion-de-un-dia.a46325668.detalles-de-la-actividad?&rid=178281&location=Madrid+%28y+alrededores%29%2C+Comunidad+de+Madrid%2C+Espa%C3%B1a&startDate=2024-06-26&endDate=2024-07-10&filter.categories=Attractions,Attractions|AttractionTickets&sort=RECOMMENDED&swp=on',
          history: HistoryNumber.TOTAL
        }
      };

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.payload.reviews.length).toBe(0);
        return expect(event.type).toBe(EventType.RESPONSE);
      });

      await crawlerService(requestEvent);
    });

    it('Should throw a url exception if the page has loaded successfully but its content is empty', async () => {
      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: EXPEDIA,
          stream_id: 1,
          tour_id: 1,
          company_id: 1,
          url: 'https://www.expedia.com/things-to-do/dolphin-experience-&-jungle-adventure-2-day-combo-tour.a46391944.activity-details',
          history: HistoryNumber.TOTAL
        }
      };

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.payload.request.error).not.toBeNull();
        return expect(event.type).toBe(EventType.ERROR);
      });

      await crawlerService(requestEvent);
    });
	});
});