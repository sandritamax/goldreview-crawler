const MysqlDatabaseConfig = require("../../common/repository/mysql-repository");

class StreamRepository {

  static async updateStatus(stream_id, status, historyComplete = false) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        UPDATE tourreviews.stream
        SET status = ?, first_run = IF(?, 0, first_run)
        WHERE id = ?;
    `;

    await db.query(query, [status, historyComplete, stream_id])
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async findById(stream_id) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
            SELECT *
            FROM tourreviews.stream
            WHERE id = ?;
        `;

        return db.query(query, stream_id)
        .then(results => {
          if(results.length === 1) {
            return results[0];
          }
          return null;
        })
        .catch(err => {
          console.error(err);
          //TODO throw exception
        });
  }
}

module.exports = StreamRepository;
