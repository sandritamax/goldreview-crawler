const SqsQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const Request = require('../../common/model/Request');
const Response = require('../../common/model/Response');
const {crawlerService} = require("../../crawler/services/crawler-service");
const { v4: uuidv4 } = require('uuid');
const SiteSource = require('../../common/model/SiteSource');
const HistoryNumber = require('../../common/model/HistoryNumber');

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn()
};

jest.spyOn(SqsQueueGateway, 'getInstance')
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Musement', () => {

	beforeEach(() => {
		sqsMockFunctions.sendMessageToOrchestrator.mockClear();
	});

	it('Should crawler Musement an get reviews from the firsts page', async () => {
      const event = {
				id: uuidv4(),
				traceId: uuidv4(),
				timestamp: new Date().toISOString(),
				type: EventType.SITE,
        site: {
          url: "https://www.musement.com/es/chambord/entradas-para-el-castillo-de-chambord-1-214045/",
					source: SiteSource.MUSEMENT,
					stream_id: 1,
					tour_id: 1,
					company_id: 1,
					history: HistoryNumber.DEFAULT
        },
				delay: 0,
				linkedEvents: []
      }

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			expect(event.payload).toBeInstanceOf(Request);
			expect(event.payload.url).toContain('reviews?limit=');
			expect(event.linkedEvents.length).toBe(0);
			return expect(event.type).toBe(EventType.REQUEST);
      });

      await crawlerService(event);
    });

	it('Should crawler Musement an get reviews from a specific page', async () => {
		const event = {
			'id': 'fba5fc1d-c557-4642-9134-9d75beb39a9e',
			'traceId': 'befa3e56-444d-4edb-ad3c-343b93c10054',
			'timestamp': '2024-07-28T20:03:36.543Z',
			'type': 'REQUEST',
			'site': {
				'url': 'https://www.musement.com/es/chambord/entradas-para-el-castillo-de-chambord-1-214045/',
				'source': 'MUSEMENT',
				'stream_id': 1,
				'tour_id': 1,
				'company_id': 1,
				'history': 0
			},
			'payload': {
				'headers': {
					'X-Musement-Application': 'musement_com-si3tehmi91',
					'X-Musement-Version': '3.4.0'
				},
				'method': 'GET',
				'url': 'https://fe-apiproxy.musement.com/activities/9b9ff818-4558-4bb5-afd1-13f34bb42e37/reviews?limit=50&page=1&sort_by=NEWEST',
				'tries': 0
			},
			'delay': 0,
			'linkedEvents': []
		};

		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			expect(event.payload).toBeInstanceOf(Response);
			expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
			return expect(event.type).toBe(EventType.RESPONSE);
		});

		await crawlerService(event);
	});

	it('Should crawler Musement with all pages', async () => {
		const event = {
			id: uuidv4(),
			traceId: uuidv4(),
			timestamp: new Date().toISOString(),
			type: EventType.SITE,
			site: {
				url: 'https://www.musement.com/es/paris/entradas-para-la-opera-garnier-32006/',
				source: SiteSource.MUSEMENT,
				stream_id: 1,
				tour_id: 1,
				company_id: 1,
				history: HistoryNumber.TOTAL
			},
			delay: 0,
			linkedEvents: []
		};

		let count = 0;
		sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
			expect(event.payload).toBeInstanceOf(Request);
			expect(event.payload.url).toContain('reviews?limit=');
			count++;
			return expect(event.type).toBe(EventType.REQUEST);
		});

		await crawlerService(event);
		expect(sqsMockFunctions.sendMessageToOrchestrator.mock.calls.length).toBeGreaterThanOrEqual(2);
		expect(sqsMockFunctions.sendMessageToOrchestrator.mock.calls.length).toBe(count);
	});

    it('Should crawler Musement without reviews', async () => {

      const event = {
				id: uuidv4(),
				traceId: uuidv4(),
				timestamp: new Date().toISOString(),
				type: EventType.SITE,
        site: {
          url: "https://www.musement.com/es/paris/excursion-a-los-castillos-de-chambord-chenonceau-y-amboise-desde-paris-6460/",
					source: SiteSource.MUSEMENT,
					stream_id: 1,
					tour_id: 1,
					company_id: 1,
					history: HistoryNumber.DEFAULT
        },
				delay: 0,
				linkedEvents: []
      }

			sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				expect(event.payload).toBeInstanceOf(Response);
				expect(event.payload.reviews.length).toBe(0);
				return expect(event.type).toBe(EventType.RESPONSE);
      });

      await crawlerService(event);
    });
});
