const {handler} = require('../../parser/handler/handler');
const {createSqsEvent} = require("../test-utils");
const EventType = require("../../common/model/EventType");
const {v4: uuidv4} = require('uuid');
const MysqlDatabaseConfig = require(
    "../../parser/repository/config/mysql-repository-config");
const Site = require("../../common/model/Site");
const {parserHandlerService} = require(
    "../../parser/services/parser-handler-service");

jest.setTimeout(240000);
let sourceId = 0;
describe('Parser TripAdvisor', () => {

  beforeEach(async () => {
    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.source
                                    WHERE name = '${Site.TRIPADVISOR}';`);
    sourceId = results[0].id;
    const id = 100000 + sourceId;

    const insertCompany = `INSERT INTO tourreviews.company (id, name, city_id)
                           VALUES (${id}, 'UNIT TEST', 245);`;
    const insertTour = `INSERT INTO tourreviews.tour (id, name, company_id, category_id, created_at, updated_at)
                        VALUES (${id}, 'UNIT TEST', ${id}, 1, NOW(), NOW());`;
    const companySource = `INSERT INTO tourreviews.company_source (id, created_at, updated_at, company_id, source_id)
                           values (${id}, NOW(), NOW(), ${id}, ${sourceId});`;
    const insertStream = `INSERT INTO tourreviews.stream (id,url,status,attempts,created_at,updated_at,company_source_id,tour_id)
                           values (${id}, 'https://www.tripadvisor.com', 0, 0, NOW(), NOW(), ${id}, ${id});`;

    await db.query(insertCompany);
    await db.query(insertTour);
    await db.query(companySource);
    await db.query(insertStream);

  });

  afterEach(async () => {
    const db = await MysqlDatabaseConfig.getInstance();
    await db.query(`DELETE FROM tourreviews.review WHERE stream_id = ${100000 + sourceId}`);
    await db.query(`DELETE FROM tourreviews.stream WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE FROM tourreviews.tour WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE FROM tourreviews.company_source WHERE id = ${100000 + sourceId}`);
    await db.query(`DELETE FROM tourreviews.company WHERE id = ${100000 + sourceId}`);
  });

  describe('Succeed', () => {

    it('Should parser tripadvisor', async () => {

      const event = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Karim o',
            comment: 'I found the experience pleasant, having had a lovely visit accompanied by my 16 year old daughter. Security at the entrance was handled remarkably well, making us feel comfortable throughout our journey. In addition, guides were present to orient us throughout the visit. THANKS.',
            date: '2024-03-09T00:00:00.000Z',
            rate: 4
          },
          {
            name: 'Javier P',
            comment: 'Incredible place, very well organized. The audio guide is very good, it explains everything with very good details. I recommend it',
            date: '2024-02-13T00:00:00.000Z',
            rate: 5
          },
        ]
      }

      await parserHandlerService(event);

      const db = await MysqlDatabaseConfig.getInstance();
      const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                        AND tour_id = ${100000 + sourceId}
                                        AND company_id = ${100000 + sourceId};`);

      expect(results.length).toBe(2);
    });

    it('Should parser many events from tripadvisor', async () => {

      const event1 = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Karim o',
            comment: 'I found the experience pleasant, having had a lovely visit accompanied by my 16 year old daughter. Security at the entrance was handled remarkably well, making us feel comfortable throughout our journey. In addition, guides were present to orient us throughout the visit. THANKS.',
            date: '2024-03-09T00:00:00.000Z',
            rate: 4
          },
          {
            name: 'Javier P',
            comment: 'Incredible place, very well organized. The audio guide is very good, it explains everything with very good details. I recommend it',
            date: '2024-02-13T00:00:00.000Z',
            rate: 5
          },
        ]
      }

      const event2 = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Edgar M',
            comment: "Incredible experience visiting the Sagrada Familia with a guided tour, Gaudí's works are impressive.....",
            date: '2023-12-27T00:00:00.000Z',
            rate: 5
          },
          {
            name: 'taylanay',
            comment: "It is one of the only places in the world that I think is overrated because I have seen much more beautiful places. It's surrounded by dust and crowds of tourists. Just to say it's an endless church, they put a crane and move 2-3 stones. (no joke) I can't say much about the architecture, because although it is a really beautiful building artistically, as I said, in my opinion, it is a very enlarged building...",
            date: '2023-10-31T00:00:00.000Z',
            rate: 3
          },
          {
            name: 'Frédéric ETIENNE',
            comment: 'The view from the outside is giganticInside it is more refined the light which passes through the stained glass is a pleasure for the eyes. There are many tourists.We are delighted by this visit not to be missed.',
            date: '2023-10-15T00:00:00.000Z',
            rate: 5
          },
          {
            name: 'zekidas',
            comment: 'It is a very interesting cathedral that is still under construction. In my opinion, the inside was not as interesting as the outside. To visit, you should definitely buy tickets in advance and be careful about the crowds.',
            date: '2023-10-13T00:00:00.000Z',
            rate: 4
          },
        ]
      }

      const event3 = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Christian R',
            comment: 'Great experience, the guide arrived on time, organized the group and we had a tour with lots of information, rich in details, and very dynamicI recommend the service',
            date: '2023-09-26T00:00:00.000Z',
            rate: 5
          },
          {
            name: 'danilocorvaia',
            comment: "Unique place in the world, it seems to be made of sand but of incomparable engineering, Gaudi's most beautiful work (in my opinion)... you can't be in Barcelona and not go, for example after 180 years it is still under construction!!!",
            date: '2023-09-13T00:00:00.000Z',
            rate: 4
          },
          {
            name: 'sabine',
            comment: 'Tickets ordered via bookings. Com..Last year 2022 we were here too, the hotel did not want to reserve tickets. We will be back this year and ordered tickets via booking.com. They refuse us... NO official ticket. ANGRY The guards sent us away... rudely... there are plenty of tourists. So derogatory... wowFrustrated we will never come back. Hopefully we can recover our 62 euros from booking.com',
            date: '2023-08-28T00:00:00.000Z',
            rate: 1
          },
          {
            name: 'Andreu R',
            comment: 'No one can come to Barcelona and not visit the greatest architectural work of all time at least once in their life.',
            date: '2023-08-15T00:00:00.000Z',
            rate: 5
          }
        ]
      }

      await parserHandlerService(event3);
      await parserHandlerService(event2);
      await parserHandlerService(event1);

      const db = await MysqlDatabaseConfig.getInstance();
      const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                        AND tour_id = ${100000 + sourceId}
                                        AND company_id = ${100000 + sourceId};`);
      expect(results.length).toBe(10);
    });

    it('Should parser many events and remove duplicates from tripadvisor', async () => {

      const event1 = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Karim o',
            comment: 'I found the experience pleasant, having had a lovely visit accompanied by my 16 year old daughter. Security at the entrance was handled remarkably well, making us feel comfortable throughout our journey. In addition, guides were present to orient us throughout the visit. THANKS.',
            date: '2024-03-09T00:00:00.000Z',
            rate: 4
          },
          {
            name: 'Javier P',
            comment: 'Incredible place, very well organized. The audio guide is very good, it explains everything with very good details. I recommend it',
            date: '2024-02-13T00:00:00.000Z',
            rate: 5
          },
        ]
      }

      const event2 = {
        id: uuidv4(),
        timestamp: (new Date()).toISOString(),
        type: EventType.DATA,
        site: {
          url: 'https://www.tripadvisor.com',
          name: 'TRIPADVISOR',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId
        },
        payload: [
          {
            name: 'Javier P',
            comment: 'Incredible place, very well organized. The audio guide is very good, it explains everything with very good details. I recommend it',
            date: '2024-02-13T00:00:00.000Z',
            rate: 5
          },
          {
            name: 'taylanay',
            comment: "It is one of the only places in the world that I think is overrated because I have seen much more beautiful places. It's surrounded by dust and crowds of tourists. Just to say it's an endless church, they put a crane and move 2-3 stones. (no joke) I can't say much about the architecture, because although it is a really beautiful building artistically, as I said, in my opinion, it is a very enlarged building...",
            date: '2024-10-31T00:00:00.000Z',
            rate: 3
          },
        ]
      }


      await parserHandlerService(event1);
      await parserHandlerService(event2);

      const db = await MysqlDatabaseConfig.getInstance();
      const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                        AND tour_id = ${100000 + sourceId}
                                        AND company_id = ${100000 + sourceId};`);
      expect(results.length).toBe(3);
    });
  });

});

