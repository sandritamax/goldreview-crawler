const MysqlDatabaseConfig = require("./config/mysql-repository-config");
const {isoWithoutTime} = require("../../common/utils/utils");

class MysqlRepository {
  
  static async save(data) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
      INSERT INTO tourreviews.review
      (review_url, review_text, review_date, rating, ai_checked, sentiment,
      responded, product_id, product_name, places, avatar, can_respond,
      review_got_from, created_at, updated_at, company_id, stream_id, tour_id)
      VALUES (?);
    `;
    const values = [data.url, data.text, data.date, data.rating, data.ai_checked, data.sentiment,
      data.responded, data.product_id, data.product_name, data.places, data.avatar, data.can_respond,
      data.got_from, data.created_at, data.updated_at, data.company_id, data.stream_id,data.tour_id
    ];
    return db.query(query, [values])
      .catch(err => {
        //TODO throw exception
        console.error(err);
      });
  }

  static async getCountOfReviewsWithLastDate(stream) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
      SELECT COUNT(*) AS maxDateReviewCount
      FROM tourreviews.review
      WHERE stream_id = ?
      AND review_date = (SELECT MAX(review_date) AS maxDate FROM tourreviews.review WHERE stream_id = ?);
    `;
    const values = [stream, stream];
    return db.query(query, values)
      .then(results => {
        return results[0].maxDateReviewCount;
      })
      .catch(err => {
        console.error(err);
      });
  }

  static async getLastDate(stream) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
      SELECT MAX(review_date) AS maxDate
      FROM tourreviews.review
      WHERE stream_id = ?;
    `;
    const values = [stream];
    return db.query(query, values)
      .then(results => {
        return results[0].maxDate;
      })
      .catch(err => {
        console.error(err);
      });
  }

  static async existEntry(entity, stream) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
      SELECT COUNT(*) AS count
      FROM tourreviews.review
      WHERE stream_id = ?
        AND review_text = ? 
        AND review_date = ? 
        AND rating = ? 
        AND review_got_from = ?;
    `;
    const values = [stream, entity.text, entity.date, entity.rating, entity.got_from];
    const count = await db.query(query, values)
      .catch(err => {
        console.error(err);
      });
      
    return count[0].count !== 0;
  }

  static async updateRequestStatus(id) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
      UPDATE tourreviews.stream
      SET status = 4
      WHERE id = ?;
    `;

    return db.query(query, id)
      .catch(err => {
        console.error(err);
      });
  }

  static async findRepeatedReviews(date, streamId) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        SELECT stream_id, review_text, review_date, rating, review_got_from
        FROM tourreviews.review
        WHERE stream_id = ?
          AND review_date = ?;
    `;
    const values = [streamId, isoWithoutTime(date)];
    return await db.query(query, values)
    .catch(err => {
      console.error(err);
    });
  }
}

module.exports = MysqlRepository;