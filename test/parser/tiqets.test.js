const {handler} = require('../../parser/handler/handler');
const {createSqsEvent} = require("../test-utils");
const {v4: uuidv4} = require('uuid');
const MysqlDatabaseConfig = require(
    "../../parser/repository/config/mysql-repository-config");
const Site = require("../../common/model/Site");

jest.setTimeout(240000);
let sourceId = 0;
describe('Parser Tiqets', () => {

  beforeEach(async () => {
    const db = await MysqlDatabaseConfig.getInstance();
    const results = await db.query(`SELECT id
                                    FROM tourreviews.source
                                    WHERE name = '${Site.TIQETS}';`);
    sourceId = results[0].id;
    const id = 100000 + sourceId;

    const insertCompany = `INSERT INTO tourreviews.company (id, name, city_id)
                           VALUES (${id}, 'UNIT TEST', 245);`;
    const insertTour = `INSERT INTO tourreviews.tour (id, name, company_id, category_id, created_at, updated_at)
                        VALUES (${id}, 'UNIT TEST', ${id}, 1, NOW(), NOW());`;
    const companySource = `INSERT INTO tourreviews.company_source (id, created_at, updated_at, company_id, source_id)
                           values (${id}, NOW(), NOW(), ${id}, ${sourceId});`;
    const insertStream = `INSERT INTO tourreviews.stream (id,url,status,attempts,created_at,updated_at,company_source_id,tour_id)
                           values (${id}, 'https://www.tiqets.com', 0, 0, NOW(), NOW(), ${id}, ${id});`;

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
        "id": "af4e2586-ec1a-49e3-a33f-2174257c3e7b",
        "timestamp": "2024-06-20T10:41:41.771Z",
        "type": "DATA",
        "site": {
          url: 'https://www.tiqets.com',
          stream_id: 100000 + sourceId,
          tour_id: 100000 + sourceId,
          company_id: 100000 + sourceId,
          "name": "TIQETS"
        },
        "payload": [
          {
            "comment": "Company committed that Ice Flyer is included  the ticket but you have not provide the flyer ticket at mount Titlis , so you should refund the amount paid by us for ice flyer . ",
            "name": "Anonymous",
            "date": "2024-06-09",
            "rate": 1
          },
          {
            "comment": "Great tour guides and excursions.  Wish we had one additional hour in Lucerne so we could see a bit more of the beautiful town.  Wish we had an additional 1 hour at Mount Titlus - we visited the glacier cave and the cliff walk but didn't have enough time for the ice flier (chair lift) or tubing - next time.  Probably for given time and quantity of available activities it's good.",
            "name": "Anonymous",
            "date": "2023-08-23",
            "rate": 5
          },
          {
            "comment": "bOOKING THROUGH tIQETS WAS AMAZING. tHE tOUR OPERATOR THEY HAVE GIVEN US - WE HAD A COMPLETE VALUE-FOR-MONEY EXPERIENCE.",
            "name": "Pradeep ",
            "date": "2023-07-16",
            "rate": 5
          },
          {
            "comment": "The tour guide was very well informed and shared good knowledge. Well organised and well executed. ",
            "name": "Jurate",
            "date": "2023-05-29",
            "rate": 4
          },
          {
            "comment": "Excellent ",
            "name": "Georgia",
            "date": "2023-01-01",
            "rate": 5
          },
          {
            "comment": "Awesome experience definitely worth it, takes you to some amazing places and beautiful landscapes ",
            "name": "alejandro",
            "date": "2022-10-21",
            "rate": 5
          },
          {
            "name": "Luis",
            "date": "2023-12-31",
            "rate": 5
          },
          {
            "comment": "excelente y recomendable para todas las personas con ganas de tener experiencias inolvidables",
            "name": "Luis",
            "date": "2023-11-25",
            "rate": 5
          },
          {
            "name": "Maria elena ",
            "date": "2023-07-14",
            "rate": 5
          }
        ]
      }

      await handler(createSqsEvent(event));

      const db = await MysqlDatabaseConfig.getInstance();
      const results = await db.query(`SELECT id
                                    FROM tourreviews.review
                                    WHERE stream_id = ${100000 + sourceId}
                                        AND tour_id = ${100000 + sourceId}
                                        AND company_id = ${100000 + sourceId};`);

      expect(results.length).toBe(9);
    });
  });

});

