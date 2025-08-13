const MysqlDatabaseConfig = require('../../common/repository/mysql-repository');
const {storeService} = require("../../store/services/store-service");
const HistoryNumber = require("../../common/model/HistoryNumber");
const SiteSource = require("../../common/model/SiteSource");
const RequestStatus = require("../../store/model/EventStatus");
const StreamStatus = require("../../store/model/StreamStatus");
const EventType = require("../../common/model/EventType");
const {linkEvents} = require("../../common/utils/utils");
const EventStatus = require('../../store/model/EventStatus');

jest.setTimeout(20000);
let sourceId = 0;
describe('Store review', () => {

  beforeEach(async () => {
    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.source
                                    WHERE name = '${SiteSource.VIATOR}';`);
    sourceId = results[0].id;
    const id = 100000 + sourceId;

    const insertCompany = `INSERT INTO tourreviews.company (id, name, city_id,subscription_ends,subscription_renewal,plan)
                           VALUES (${id}, 'UNIT TEST', 245,NOW(),1,1);`;
    const insertTour = `INSERT INTO tourreviews.tour (id, name, company_id, category_id, created_at, updated_at)
                        VALUES (${id}, 'UNIT TEST', ${id}, 1, NOW(), NOW());`;
    const companySource = `INSERT INTO tourreviews.company_source (id, created_at, updated_at, company_id, source_id)
                           values (${id}, NOW(), NOW(), ${id}, ${sourceId});`;
    const insertStream = `INSERT INTO tourreviews.stream (id, url, status,
                                                          attempts, created_at,
                                                          updated_at,
                                                          company_source_id,
                                                          tour_id,first_run)
                          values (${id}, 'https://www.tripadvisor.com', 1, 0,
                                  NOW(), NOW(), ${id}, ${id}, 0);`;

    await db.query(insertCompany);
    await db.query(insertTour);
    await db.query(companySource);
    await db.query(insertStream);

  });

  afterEach(async () => {
    const db = await MysqlDatabaseConfig.getInstance();
    await db.query(`DELETE
                    FROM tourreviews.event_status
                    WHERE stream_id = ${100000 + sourceId}`);
    await db.query(`DELETE
                    FROM tourreviews.review
                    WHERE stream_id = ${100000 + sourceId}`);
    await db.query(`DELETE
                    FROM tourreviews.stream
                    WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE
                    FROM tourreviews.tour
                    WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE
                    FROM tourreviews.company_source
                    WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE
                    FROM tourreviews.company
                    WHERE id = ${100000 + sourceId}`);
  });

  it('Should store reviews', async () => {

    const event = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          },
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          }
        ]
      },
      "delay": 0,
      "linkedEvents": []
    }

    await storeService(event);

    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT id
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    expect(results.length).toBe(2);
    expect(eventResults.length).toBe(1);
  });

  it('Should store reviews and remove duplicates', async () => {

    const event1 = {
      "id": "73a98680-ad3e-4133-a986-80ad3e6133dc",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.DEFAULT
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T00:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": ""
          }
        ]
      },
      "delay": 0,
      "linkedEvents": [
        "e020ef7a-42b6-4afa-80be-9a67e1bb6d89"
      ]
    }

    const event2 = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.DEFAULT
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T00:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": ""
          },
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-07-01T00:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": ""
          }
        ]
      },
      "delay": 0,
      "linkedEvents": [
        "73a98680-ad3e-4133-a986-80ad3e6133dc"
      ]
    }

    await storeService(event1);
    await storeService(event2);

    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT id
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    expect(results.length).toBe(2);
    expect(eventResults.length).toBe(2);
  });

  it('Should store event with empty reviews', async () => {

    const event = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": []
      },
      "delay": 0,
      "linkedEvents": []
    }

    await storeService(event);

    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT *
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    const resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    expect(results.length).toBe(0);
    expect(eventResults.length).toBe(1);
    expect(eventResults[0].status).toBe(RequestStatus.CORRECT);
    expect(resultsStream.length).toBe(1);
    expect(resultsStream[0].status).toBe(StreamStatus.EMPTY);
  });

  it('Should store event with error', async () => {

    const event = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "ERROR",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0,
          "hosts": [],
          "errors": [
            {
              "type": "CAPTCHA",
              "message": "Error message"
            }
          ]
        },
        "reviews": null,
        "error": {
          "type": "CAPTCHA",
          "message": "Error message"
        }
      },
      "delay": 0,
      "linkedEvents": []
    }

    await storeService(event);

    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT *
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    const resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    expect(results.length).toBe(0);
    expect(eventResults.length).toBe(1);
    expect(eventResults[0].status).toBe(EventStatus.CAPTCHA);
    expect(eventResults[0].error).toBe('{"type":"CAPTCHA","message":"Error message"}');
    expect(JSON.stringify(eventResults[0].error_history)).toBe('[{"type":"CAPTCHA","message":"Error message"}]');
    expect(resultsStream.length).toBe(1);
    expect(resultsStream[0].status).toBe(StreamStatus.CAPTCHA);
  });


  it('Should not store event already stored', async () => {

    const event = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          }
        ]
      },
      "delay": 0,
      "linkedEvents": []
    }

    await storeService(event);
    event.type = EventType.ERROR;
    await storeService(event);

    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT *
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    expect(results.length).toBe(1);
    expect(eventResults.length).toBe(1);
    expect(eventResults[0].status).toBe(RequestStatus.CORRECT);
  });


  it('Should check the change if the state of the stream', async () => {

    const event1 = {
      "id": "e020ef7a-42b6-4afa-80be-9a67e1bb6d89",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          }
        ]
      },
      "delay": 0,
    }

    const event2 = {
      "id": "73a98680-ad3e-4133-a986-80ad3e6133dc",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          }
        ]
      },
      "delay": 0,
    }

    const event3 = {
      "id": "9220a979-8e14-4442-a0a9-798e146442f4",
      "traceId": "2fde6107-8eea-4f36-9be7-ad341a2afec0",
      "timestamp": "2024-07-15T16:26:51.442Z",
      "type": "RESPONSE",
      "site": {
        "source": "VIATOR",
        "stream_id": 100000 + sourceId,
        "tour_id": 100000 + sourceId,
        "company_id": 100000 + sourceId,
        "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
        history: HistoryNumber.TOTAL
      },
      "payload": {
        "request": {
          "method": "GET",
          "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
          "tries": 0
        },
        "reviews": [
          {
            "url": "https://www.viator.com/tours/Lisbon/Jeronimos-Monastery-E-ticket-with-Audio-Tour/d538-57246P249",
            "text": "The church  and cloisters are very impressive. However our ticket was only required for the cloisters as the church is free to enter . Also this was not a skip the line ticket as we still had to queue!",
            "response": "",
            "date": "2024-06-30T22:00:00.000Z",
            "rating": 3,
            "ai_checked": false,
            "sentiment": 0,
            "responded": 0,
            "product_id": "0f4960ba90e214055d60",
            "places": null,
            "avatar": null,
            "can_respond": false,
            "got_from": "Hanora_R",
            "stream_id": 100000 + sourceId,
            "tour_id": 100000 + sourceId,
            "company_id": 100000 + sourceId,
            "created_at": "2024-07-15T16:26:51.442Z",
            "updated_at": "2024-07-15T16:26:51.442Z",
            "survey_answer": "",
            "visible": true
          }
        ]
      },
      "delay": 0,
    }

    linkEvents([event1,event2,event3]);

    const db = await MysqlDatabaseConfig.getInstance();
    let resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    const stateStream1 = resultsStream[0].status; //PENDING

    await storeService(event1);

    resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    const stateStream2 = resultsStream[0].status; //LOADING

    await storeService(event2);

    resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    const stateStream3 = resultsStream[0].status;

    await storeService(event3);

    resultsStream = await db.query(`SELECT *
                                          FROM tourreviews.stream
                                          WHERE id = ${100000 + sourceId}`);

    const stateStream4 = resultsStream[0].status;

    const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                      AND tour_id = ${100000 + sourceId}
                                      AND company_id = ${100000 + sourceId};`);

    const eventResults = await db.query(`SELECT *
                                         FROM tourreviews.event_status
                                         WHERE stream_id = ${100000 + sourceId}`);

    expect(stateStream1).toBe(StreamStatus.PENDING);
    expect(stateStream2).toBe(StreamStatus.LOADING);
    expect(stateStream3).toBe(StreamStatus.LOADING);
    expect(stateStream4).toBe(StreamStatus.COMPLETE);
    expect(results.length).toBe(3);
    expect(eventResults.length).toBe(3);
    for(let eventResult of eventResults) {
      expect(eventResult.status).toBe(RequestStatus.CORRECT);
    }
  });

});

