const SQSQueueGateway = require('../../common/gateway/sqs-queue-gateway');
const EventType = require('../../common/model/EventType');
const {VIATOR} = require("../../common/model/SiteSource");
const {crawlerService} = require("../../crawler/services/crawler-service");
const HistoryType = require("../../common/model/HistoryNumber");
const HistoryNumber = require('../../common/model/HistoryNumber');

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SQSQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe('Crawling Viator', () => {

  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
  });


  describe('Succeed', () => {
    it('Should crawl Viator with reviews in the same page', async () => {

      const requestEvent = {
        type: EventType.SITE,
        site: {
          source: VIATOR,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
					// url: "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
					url: 'https://www.viator.com/tours/San-Francisco/Wine-Country-Tour-from-San-Francisco/d651-2402WINELOVERS',
					// url: "https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2",
					history: HistoryNumber.DEFAULT
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				expect(event.type).toBe(EventType.RESPONSE);
				expect(event.payload.reviews.length).toBeGreaterThan(0);
				expect(event.linkedEvents.length).toBe(0);
        return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
      });

      await crawlerService(requestEvent);
    });

		it('Should crawl Viator with reviews from the paging', async () => {

			const requestEvent = {
				'id': 'e5224f34-b2a4-4bc9-826f-001122b9afc2',
				'traceId': '8bf8f748-5de7-4e03-bcec-b8a5e3212643',
				'timestamp': '2024-07-31T15:21:45.751Z',
				'type': 'REQUEST',
				'site': {
					'source': 'VIATOR',
					'stream_id': 1,
					'tour_id': 1,
					'company_id': 1,
					'url': 'https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB',
					'history': 1.7976931348623157e+308
				},
				'payload': {
					'headers': {
						'Accept': 'application/json, text/plain, */*',
						'Accept-Encoding': 'gzip, deflate, br, zstd',
						'Currency': 'EUR',
						'Priority': 'u=1, i',
						'Sec-Ch-Device-Memory': '8',
						'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
						'Sec-Ch-Ua-Arch': '"x86"',
						'Sec-Ch-Ua-Full-Version-List': '"Chromium";v="124.0.6367.93", "Google Chrome";v="124.0.6367.93", "Not-A.Brand";v="99.0.0.0"',
						'Sec-Ch-Ua-Mobile': '?0',
						'Sec-Ch-Ua-Model': '""',
						'Sec-Ch-Ua-Platform': '"Windows"',
						'Sec-Fetch-Dest': 'empty',
						'Sec-Fetch-Mode': 'cors',
						'Sec-Fetch-Site': 'same-origin',
						'Sentry-Trace': '679421b114444a96b4055a223cb22928-8248478b42afac11-1',
						'Token': '',
						'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
					},
					'method': 'GET',
					'url': 'https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB',
					'body': {
						'pageFinish': 33,
						'pageStart': 30
					},
					'tries': 0
				},
				'delay': 0,
				'linkedEvents': [
					'2160b3ef-b2f4-4d38-9959-507f9ae69718',
					'b7eae907-ed35-41ce-8d7b-702d338517b1',
					'1db8ae00-798f-42da-85ff-e5e21d329171'
				]
			};

			sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				expect(event.type).toBe(EventType.RESPONSE);
				return expect(event.payload.reviews.length).toBeGreaterThanOrEqual(1);
			});

			await crawlerService(requestEvent);
		});

    it('Should crawler Viator with reviews in all pages', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: VIATOR,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB",
          history: HistoryType.TOTAL
        }
      }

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

      await crawlerService(event);

      expect(
          sqsMockFunctions.sendMessageToOrchestrator.mock.calls.length).toBeGreaterThan(
          1);
    });

		it('Should crawler Viator with more than one event', async () => {

			const event = {
				type: EventType.SITE,
				site: {
					source: VIATOR,
					stream_id:1,
					tour_id: 1,
					company_id: 1,
					url: "https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB",
					history: HistoryType.TOTAL
				}
			}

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

			const requestEvent = {
				'id': 'e5224f34-b2a4-4bc9-826f-001122b9afc2',
				'traceId': '8bf8f748-5de7-4e03-bcec-b8a5e3212643',
				'timestamp': '2024-07-31T15:21:45.751Z',
				'type': 'REQUEST',
				'site': {
					'source': 'VIATOR',
					'stream_id': 1,
					'tour_id': 1,
					'company_id': 1,
					'url': 'https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB',
					'history': 1.7976931348623157e+308
				},
				'payload': {
					'headers': {
						'Accept': 'application/json, text/plain, */*',
						'Accept-Encoding': 'gzip, deflate, br, zstd',
						'Currency': 'EUR',
						'Priority': 'u=1, i',
						'Sec-Ch-Device-Memory': '8',
						'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
						'Sec-Ch-Ua-Arch': '"x86"',
						'Sec-Ch-Ua-Full-Version-List': '"Chromium";v="124.0.6367.93", "Google Chrome";v="124.0.6367.93", "Not-A.Brand";v="99.0.0.0"',
						'Sec-Ch-Ua-Mobile': '?0',
						'Sec-Ch-Ua-Model': '""',
						'Sec-Ch-Ua-Platform': '"Windows"',
						'Sec-Fetch-Dest': 'empty',
						'Sec-Fetch-Mode': 'cors',
						'Sec-Fetch-Site': 'same-origin',
						'Sentry-Trace': '679421b114444a96b4055a223cb22928-8248478b42afac11-1',
						'Token': '',
						'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
					},
					'method': 'GET',
					'url': 'https://www.viator.com/tours/Budapest/Legenda-Danube-Legend-Cruise-Budapest/d499-35015P2?m=28353&supag=118063152139&supsc=aud-944458486056:dsa-694098303804&supai=660597825057&supdv=c&supnt=g&suplp=1007633&supli=1007633&supti=aud-944458486056:dsa-694098303804&tsem=true&supci=aud-944458486056:dsa-694098303804&supap1=&supap2=&gad_source=1&gclid=Cj0KCQjw8J6wBhDXARIsAPo7QA9CEnDhQ3kyAviEJWVxZsEDM2sF5T-iqYkEYHti-Ap4T6lCS4zlktQaAr6JEALw_wcB',
					'body': {
						'pageFinish': 33,
						'pageStart': 30
					},
					'tries': 0
				},
				'delay': 0,
				'linkedEvents': [
					'2160b3ef-b2f4-4d38-9959-507f9ae69718',
					'b7eae907-ed35-41ce-8d7b-702d338517b1',
					'1db8ae00-798f-42da-85ff-e5e21d329171'
				]
			};

			await crawlerService(event);
			await crawlerService(requestEvent);

			expect(
				sqsMockFunctions.sendMessageToOrchestrator.mock.calls.length).toBeGreaterThan(
				1);
		});

  });

  describe('Excecptions', () => {
    it('Should crawler Viator without reviews in the page', async () => {

      const event = {
        type: EventType.SITE,
        site: {
          source: VIATOR,
          stream_id:1,
          tour_id: 1,
          company_id: 1,
          url: "https://www.viator.com/es-ES/tours/Punta-Cana/Hoyo-Azul-Private-Experience-and-Scape-Park/d794-425969P7",
        }
      }

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        return expect(event).not.toBeNull();
      });

      await crawlerService(event);
    });


		it('Should crawler Viator Ultimate-Grand-Canyon-Day-Trip-from-Flagstaff-or-Sedona', async () => {

			const event = {
				type: EventType.SITE,
				site: {
					source: VIATOR,
					stream_id: 1,
					tour_id: 1,
					company_id: 1,
					url: 'https://www.viator.com/es-ES/tours/Sedona/Ultimate-Grand-Canyon-Day-Trip-from-Flagstaff-or-Sedona/d750-5350FG1X',
					history: HistoryType.TOTAL
				}
			};

			sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				return expect(event).not.toBeNull();
			});

			await crawlerService(event);
		});

		it('Should crawler Viator whit only one review or only one page', async () => {

			const event = {
				type: EventType.SITE,
				site: {
					source: VIATOR,
					stream_id: 1,
					tour_id: 1,
					company_id: 1,
					url: 'https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249',
					history: HistoryType.TOTAL
				}
			};

			sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
				return expect(event).not.toBeNull();
			});

			await crawlerService(event);
		});
  });
});