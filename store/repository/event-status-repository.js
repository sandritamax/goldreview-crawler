const MysqlDatabaseConfig = require("../../common/repository/mysql-repository");

class EventStatusRepository {
  static async save(eventEntity) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        INSERT INTO tourreviews.event_status (${Object.keys(eventEntity).join(',')})
        VALUES (${Object.keys(eventEntity).map(() => '?').join(',')});`;

    const values = Object.values(eventEntity);
    return db.query(query,values)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async saveAll(entities) {
    const db = await MysqlDatabaseConfig.getInstance();
    let query = "";
    for (const entity of entities) {
      query += `
          INSERT INTO tourreviews.event_status (${Object.keys(entity).join(',')})
          VALUES (${Object.values(entity).map(r => {
              return db.escape(r);
          }).join(',')})
          ON DUPLICATE KEY UPDATE status = VALUES(status);
      `;
    }
    return db.query(query)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async findAllByIdList(idList) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        SELECT *
        FROM tourreviews.event_status
        WHERE id IN (${idList.map(id => db.escape(id)).join(',')});
    `;
    return db.query(query)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }

  static async findById(id) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        SELECT *
        FROM tourreviews.event_status
        WHERE id = ${db.escape(id)};
    `;
    return db.query(query)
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

  static async update(entity) {
    const db = await MysqlDatabaseConfig.getInstance();
    const query = `
        UPDATE tourreviews.event_status
        SET ${Object.entries(entity).map(([key, value]) => `${key} = ${db.escape(value)}`).join(', ')}
        WHERE id = ${db.escape(entity.id)};
    `;
    return db.query(query)
    .catch(err => {
      console.error(err);
      //TODO throw exception
    });
  }
}

module.exports = EventStatusRepository;