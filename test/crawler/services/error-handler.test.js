const Host = require("../../../common/model/Host");
const Event = require("../../../common/model/Event");
const Browser = require("../../../crawler/model/Browser");
const EventType = require("../../../common/model/EventType");
const SqsQueueGateway = require('../../../common/gateway/sqs-queue-gateway');
const CaptchaException = require("../../../crawler/services/exceptions/captcha-exception");
const ConnectionException = require("../../../crawler/services/exceptions/connection-exception");
const errorHandler = require("../../../crawler/services/error-handler");
const { config } = require("../../../common/config/config");
const { CIVITATIS } = require("../../../common/model/SiteSource");
const ErrorType = require('../../../common/model/ErrorType');
const Error = require('../../../common/model/Error');
const FetchException = require('../../../crawler/services/exceptions/fetch-exception');
const InterceptorTimeoutException = require('../../../crawler/services/exceptions/interceptor-timeout');
const MalformedUrlException = require('../../../crawler/services/exceptions/malformed-url-exception');
const NotFoundReviewsException = require('../../../crawler/services/exceptions/not-found-reviews-exception');

jest.setTimeout(240000);

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
};

jest.spyOn(SqsQueueGateway, "getInstance")
  .mockImplementation(() => {
    return sqsMockFunctions;
  });

describe("Error handler", () => {
  let site;
  let initEvent;
  let requestEvent;

  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();

    site = {
      source: CIVITATIS,
      name: CIVITATIS,
      stream_id: 1,
      tour_id: 1,
      company_id: 1,
      url: 'https://www.civitatis.com/en/travel-insurance/',
      history: 5
    };
    initEvent = Event.of({
    type: EventType.SITE,
      site: site
  });

    requestEvent = Event.of({
    type: EventType.REQUEST,
    site: {
      source: CIVITATIS,
      name: CIVITATIS,
      stream_id:1,
      tour_id: 1,
      company_id: 1,
      url: "https://www.civitatis.com/en/travel-insurance/",
    },
      payload: {
      hosts: [
        new Host("localhost", "9222")
      ],
        error: [new Error(ErrorType.UNEXPECTED, 'Error 1')],
      headers: undefined,
      method: undefined,
      url: 'https://www.civitatis.com/en/travel-insurance/',
      body: undefined,
      tries: 1
    }
  });
  });

  describe("Captcha exception", () => {

    it('Should create an retry event without host to send to Orchestrator', async () => {
      const exception = new CaptchaException("Error message", initEvent);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(event.site)
        .toBe(site);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(1);
        expect(event.payload.errors[0].message)
        .toBe('Error message');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.CAPTCHA);
      });

      await errorHandler(exception, initEvent);
    });

    it('Should create an retry event with host to send to Orchestrator', async () => {
      const exception = new CaptchaException('Error message', initEvent, new Host('127.0.0.1', '80'));

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(event.site)
        .toBe(site);
        expect(Array.isArray(event.payload.hosts))
        .toBeTruthy();
        expect(event.payload.hosts.length)
        .toBe(1);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(1);
        expect(event.payload.errors[0].message)
        .toBe('Error message');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.CAPTCHA);
      });

      await errorHandler(exception, initEvent);
    });

    it('Should create an retry and add another error and host to send to Orchestrator', async () => {
      const exception = new CaptchaException('Error message', requestEvent, new Host('127.0.0.1', '80'));

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(Array.isArray(event.payload.hosts))
        .toBeTruthy();
        expect(event.payload.hosts.length)
        .toBe(2);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(2);
      });

      await errorHandler(exception, requestEvent);
    });
  });

  describe("Connection exception", () => {

    it('Should create an retry event without host to send to Orchestrator', async () => {
      const configuration = await config();
      const locationList = configuration.remote.browsers.locations;
      const browsers = locationList.map((location) => {
        return new Browser(new Host(location.ip, location.port));
      });

      const exception = new ConnectionException("Error message", initEvent, browsers[0].host);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(event.site)
        .toBe(site);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(1);
        expect(event.payload.errors[0].message)
        .toBe('Error message');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.CONNECTION_ERROR);
      });

      await errorHandler(exception, initEvent);
    });

    it('Should create an retry event with host to send to Orchestrator', async () => {
      const configuration = await config();
      const locationList = configuration.remote.browsers.locations;
      const browsers = locationList.map((location) => {
        return new Browser(new Host(location.ip, location.port));
      });

      const exception = new ConnectionException("Error message 2", requestEvent, browsers[1].host);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(Array.isArray(event.payload.hosts))
        .toBeTruthy();
        expect(event.payload.hosts.length)
        .toBe(2);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(2);
        expect(event.payload.errors[0].message)
        .toBe('Error 1');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.UNEXPECTED);
        expect(event.payload.errors[1].message)
        .toBe('Error message 2');
        expect(event.payload.errors[1].type)
        .toBe(ErrorType.CONNECTION_ERROR);
      });

      await errorHandler(exception, requestEvent);
    });
  });

  describe('Fetch exception', () => {
    it('Should create an retry event on event site to send to Orchestrator', async () => {

      const exception = new FetchException('Error message', initEvent, 403);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(1);
        expect(event.payload.errors[0].message)
        .toBe('Error message');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.CONNECTION_ERROR);
      });

      await errorHandler(exception, initEvent);
    });

    it('Should create an retry event on event request to send to Orchestrator', async () => {

      const exception = new FetchException('Error message 2', requestEvent, 403);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(2);
        expect(event.payload.errors[0].message)
        .toBe('Error 1');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.UNEXPECTED);
        expect(event.payload.errors[1].message)
        .toBe('Error message 2');
        expect(event.payload.errors[1].type)
        .toBe(ErrorType.CONNECTION_ERROR);
      });

      await errorHandler(exception, requestEvent);
    });

    it('Should create an error event on event request to send to Orchestrator', async () => {

      const exception = new FetchException('Error message 2', requestEvent, 404);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.ERROR);
        expect(event.payload.error.message)
        .toBe('Error message 2');
        expect(event.payload.error.type)
        .toBe(ErrorType.CONNECTION_ERROR);
        expect(Array.isArray(event.payload.request.errors))
        .toBeTruthy();
        expect(event.payload.request.errors.length)
        .toBe(2);
        expect(event.payload.request.errors[0].message)
        .toBe('Error 1');
        expect(event.payload.request.errors[0].type)
        .toBe(ErrorType.UNEXPECTED);
        expect(event.payload.request.errors[1].message)
        .toBe('Error message 2');
        expect(event.payload.request.errors[1].type)
        .toBe(ErrorType.CONNECTION_ERROR);
      });

      await errorHandler(exception, requestEvent);
    });
  });

  describe('Interceptor timeout exception', () => {

    it('Should create an retry event without host to send to Orchestrator', async () => {

      const exception = new InterceptorTimeoutException('Error message', initEvent);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(event.site)
        .toBe(site);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(1);
        expect(event.payload.errors[0].message)
        .toBe('Error message');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.TIMEOUT_ERROR);
      });

      await errorHandler(exception, initEvent);
    });

    it('Should create an retry event with host to send to Orchestrator', async () => {
      const exception = new InterceptorTimeoutException('Error message 2', requestEvent, new Host('127.0.0.1', '80'));

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.REQUEST);
        expect(Array.isArray(event.payload.hosts))
        .toBeTruthy();
        expect(event.payload.hosts.length)
        .toBe(2);
        expect(Array.isArray(event.payload.errors))
        .toBeTruthy();
        expect(event.payload.errors.length)
        .toBe(2);
        expect(event.payload.errors[0].message)
        .toBe('Error 1');
        expect(event.payload.errors[0].type)
        .toBe(ErrorType.UNEXPECTED);
        expect(event.payload.errors[1].message)
        .toBe('Error message 2');
        expect(event.payload.errors[1].type)
        .toBe(ErrorType.TIMEOUT_ERROR);
      });

      await errorHandler(exception, requestEvent);
    });
  });

  describe('Malformed url exception', () => {

    it('Should create an error event to send to Orchestrator', async () => {

      const exception = new MalformedUrlException('Error message', initEvent);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.ERROR);
        expect(event.payload.error.message)
        .toBe('Error message');
        expect(event.payload.error.type)
        .toBe(ErrorType.WRONG_URL);
        expect(Array.isArray(event.payload.request.errors))
        .toBeTruthy();
        expect(event.payload.request.errors.length)
        .toBe(1);
        expect(event.payload.request.errors[0].message)
        .toBe('Error message');
        expect(event.payload.request.errors[0].type)
        .toBe(ErrorType.WRONG_URL);
      });

      await errorHandler(exception, initEvent);
    });

  });

  describe('Not found reviews exception', () => {

    it('Should create an error event to send to Orchestrator', async () => {

      const exception = new NotFoundReviewsException('Error message', initEvent);

      sqsMockFunctions.sendMessageToOrchestrator.mockImplementation((event) => {
        expect(event.type)
        .toBe(EventType.RESPONSE);
        expect(event.payload.request.errors.length)
        .toBe(0);
        expect(event.payload.reviews.length)
        .toBe(0);
      });

      await errorHandler(exception, initEvent);
    });

  });

});
