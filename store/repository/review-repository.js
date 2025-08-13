const MysqlDatabaseConfig = require("../../common/repository/mysql-repository");
const {isoWithoutTime} = require("../../common/utils/utils");

//TODO improve this
class ReviewRepository {

  static async save(data) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `INSERT INTO tourreviews.review (${Object.keys(data).join(',')}) VALUES (${Object.values(data).map(r => {
        return db.escape(r);
    }).join(',')});`
    return db.query(query)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async saveAll(reviews) {
    const db = await MysqlDatabaseConfig.getInstance();
    let query = "";
    for (const review of reviews) {
      query += `INSERT INTO tourreviews.review (${Object.keys(review).join(',')}) VALUES (${Object.values(review).map(r => {
          return db.escape(r);
      }).join(',')});`
    }
    return db.query(query)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async getCountOfReviewsWithLastDate(stream) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        SELECT COUNT(*) AS maxDateReviewCount
        FROM tourreviews.review
        WHERE stream_id = ?
          AND review_date = (SELECT MAX(review_date) AS maxDate
                             FROM tourreviews.review
                             WHERE stream_id = ?);
    `;
    const values = [stream, stream];
    return db.query(query, values)
    .then(results => {
      return results[0].maxDateReviewCount;
    })
    .catch(err => {
      console.error(err);
      //TODO throw exception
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
      //TODO throw exception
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
    const values = [stream, entity.text, isoWithoutTime(entity.date),
      entity.rating, entity.got_from];
    const count = await db.query(query, values)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });

    return count[0].count !== 0;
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
      //TODO throw exception
    });

  }
}
module.exports = ReviewRepository;
