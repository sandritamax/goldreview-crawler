const SQSQueueGateway = require("../../common/gateway/sqs-queue-gateway");
const Site = require("../../common/model/Site");
const Event = require("../../common/model/Event");
const EventType = require("../../common/model/EventType");
const Request = require("../../common/model/Request");
const Response = require("../../common/model/Response");
const SiteSource = require("../../common/model/SiteSource");
const HistoryType = require("../../common/model/HistoryNumber");
const {orchestratorHandlerService} = require(
    '../../orchestrator/services/orchestrator-handler-service');
const ErrorType = require("../../common/model/ErrorType");
const Error = require("../../common/model/Error");
const Review = require("../../common/model/Review");
const StrategyManager = require("../../common/service/strategy-manager");

const sqsMockFunctions = {
  sendMessageToOrchestrator: jest.fn(),
  sendMessageToParser: jest.fn(),
  sendMessageToStore: jest.fn(),
  sendMessageToCrawler: jest.fn(),
};

jest.spyOn(SQSQueueGateway, "getInstance")
.mockImplementation(() => {
  return sqsMockFunctions;
});

describe("Orchestrator", () => {
  const site = new Site("http://example.com", SiteSource.VIATOR, 0, 123,
      456, HistoryType.DEFAULT)

  beforeEach(() => {
    sqsMockFunctions.sendMessageToOrchestrator.mockClear();
    sqsMockFunctions.sendMessageToParser.mockClear();
    sqsMockFunctions.sendMessageToStore.mockClear();
    sqsMockFunctions.sendMessageToCrawler.mockClear();
  });

  it("When receive a SITE event should send to the crawler the same event",
      async () => {

        const expectedEvent = new Event.Builder()
        .withType(EventType.SITE)
        .withSite(site)
        .build();

        await sqsMockFunctions.sendMessageToCrawler.mockImplementation(
            (event) => {
              expect(event).not.toBeNull();
              expect(event).toEqual(expectedEvent);
            });

        await orchestratorHandlerService(expectedEvent);
      });

  it("When receive a REQUEST event should send to the crawler the same event",
      async () => {

        const expectedRequest = new Request.Builder()
        .withHeaders(null)
        .withMethod("GET")
        .withUrl("http://example.com/reviews")
        .withBody(null)
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.REQUEST)
        .withSite(site)
        .withPayload(expectedRequest)
        .build();

        await sqsMockFunctions.sendMessageToCrawler.mockImplementation(
            (event) => {
              expect(event).not.toBeNull();
              expect(event).toEqual(expectedEvent);
            });

        await orchestratorHandlerService(expectedEvent);
      });

  it("When receive a REQUEST event should send to the crawler the same event",
      async () => {

        const expectedRequest = new Request.Builder()
        .withHeaders(null)
        .withMethod("GET")
        .withUrl("http://example.com/reviews")
        .withBody(null)
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.REQUEST)
        .withSite(site)
        .withPayload(expectedRequest)
        .build();

        await sqsMockFunctions.sendMessageToCrawler.mockImplementation(
            (event) => {
              expect(event).not.toBeNull();
              expect(event).toEqual(expectedEvent);
            });

        await orchestratorHandlerService(expectedEvent);
      });

  it("When receive a REQUEST event with retry should send to the crawler with delay",
      async () => {

        const expectedRequest = new Request.Builder()
        .withHeaders(null)
        .withMethod("GET")
        .withUrl("http://example.com/reviews")
        .withBody(null)
        .withTries(1)
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.REQUEST)
        .withSite(site)
        .withDelay(0)
        .withPayload(expectedRequest)
        .build();

        await sqsMockFunctions.sendMessageToCrawler.mockImplementation(
            (event) => {
              expect(event).not.toBeNull();
              expect(event).toEqual(expect.objectContaining({
                type: expectedEvent.type,
                payload: expectedEvent.payload,
                site: expectedEvent.site
              }));
              expect(event.delay).toEqual(1);
            });

        await orchestratorHandlerService(expectedEvent);
      });

  it("When receive a REQUEST event with maximum retries should send an error to the parser",
      async () => {

        const error = new Error.Builder()
          .withType(ErrorType.CAPTCHA)
          .withMessage("CAPTCHA")
          .build();

        const expectedRequest = new Request.Builder()
        .withHeaders(null)
        .withMethod("GET")
        .withUrl("http://example.com/reviews")
        .withBody(null)
        .withTries(5)
        .withError(error)
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.REQUEST)
        .withSite(site)
        .withDelay(0)
        .withPayload(expectedRequest)
        .build();

        sqsMockFunctions.sendMessageToStore.mockImplementation((event) => {
          expect(event).not.toBeNull();
          expect(event.type).toEqual(EventType.ERROR);
          expect(event.payload.error.type).toEqual(ErrorType.CAPTCHA);
          return Promise.resolve();
        });

        await orchestratorHandlerService(expectedEvent);

        expect(sqsMockFunctions.sendMessageToCrawler).not.toHaveBeenCalled();
      });

  it("When receive a RESPONSE event should send to the parser the same event",
      async () => {

        const expectedReview = new Review.Builder()
        .withUrl("http://example.com/review-page")
        .withText("Hello, this is an example review text.")
        .withResponse("Example response.")
        .withDate(new Date())
        .withRating(4.5)
        .withAiChecked(false)
        .withSentiment("Positive")
        .withResponded(false)
        .withProductId("12345")
        .withProductName("Product Name")
        .withPlaces(["Place1", "Place2"])
        .withAvatar("http://example.com/avatar.jpg")
        .withCanRespond(true)
        .withGotFrom("Source")
        .withStreamId("Stream Id")
        .withTourId("Tour Id")
        .withCompanyId("Company Id")
        .withCreatedAt(new Date())
        .withUpdatedAt(new Date())
        .withSurveyAnswer("Survey Answer")
        .build();

        const expectedResponse = new Response.Builder()
        .withReviews([expectedReview])
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.RESPONSE)
        .withSite(site)
        .withDelay(0)
        .withPayload(expectedResponse)
        .build();

        sqsMockFunctions.sendMessageToStore.mockImplementation((event) => {
          expect(event).not.toBeNull();
          expect(event).toEqual(expectedEvent);
        });

        await orchestratorHandlerService(expectedEvent);

        expect(sqsMockFunctions.sendMessageToCrawler).not.toHaveBeenCalled();
      });

  it("When receive a ERROR event should send to the parser the same event",
      async () => {

        const expectedError = new Error.Builder()
        .withType('Some Error Type')
        .withMessage('Some error message')
        .withStack('Error stack trace')
        .build();

        const expectedEvent = new Event.Builder()
        .withType(EventType.ERROR)
        .withSite(site)
        .withDelay(0)
        .withPayload(expectedError)
        .build();

        sqsMockFunctions.sendMessageToStore.mockImplementation((event) => {
          expect(event).not.toBeNull();
          expect(event).toEqual(expectedEvent);
        });

        await orchestratorHandlerService(expectedEvent);

        expect(sqsMockFunctions.sendMessageToCrawler).not.toHaveBeenCalled();
      });

  //TODO remove after the migration
  it("When receive a INIT event should send to the crawler the same event",
      async () => {
        const strategyManagerFunctions = {
          getStrategy: jest.fn()
        };
        jest.spyOn(StrategyManager, "getInstance")
        .mockImplementation(() => {
          return strategyManagerFunctions;
        });

        const expectedEvent = new Event.Builder()
        .withType(EventType.INIT)
        .withSite(site)
        .withDelay(0)
        .build();

        sqsMockFunctions.sendMessageToCrawler.mockImplementation((event) => {
          expect(event).not.toBeNull();
          expect(event).toEqual(expectedEvent);
        });

        await orchestratorHandlerService(expectedEvent);

        expect(strategyManagerFunctions.getStrategy).not.toHaveBeenCalled();

      });

  //TODO remove after the migration
  it("When receive a INIT_ALL event should send to the crawler the same event",
      async () => {

        const strategyManagerFunctions = {
          getStrategy: jest.fn()
        };
        jest.spyOn(StrategyManager, "getInstance")
        .mockImplementation(() => {
          return strategyManagerFunctions;
        });

        const expectedEvent = new Event.Builder()
        .withType(EventType.INIT_ALL)
        .withSite(site)
        .withDelay(0)
        .build();

        sqsMockFunctions.sendMessageToCrawler.mockImplementation((event) => {
          expect(event).not.toBeNull();
          expect(event).toEqual(expectedEvent);
        });

        await orchestratorHandlerService(expectedEvent);

      });
});