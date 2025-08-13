const mysql = require('mysql');
const {config} = require("../../../common/config/config");

class MysqlDatabaseConfig {
    static #instance;
    #pool;

    constructor(configuration) {
        this.#pool = mysql.createPool(configuration.db);
    }

    async close() {
        return new Promise((resolve, reject) => {
            this.#pool.release(function (err) {
                console.error(err);
                reject(err);
            });
            resolve()
        })
    }

    async connect() {
        return new Promise((resolve, reject) => {
            this.#pool.getConnection((err) => {
                if (err) {
                    console.error('error connecting: ' + err.stack);
                    reject(err);
                }
                resolve(this.#pool);
            });
        });
    }

    async query(sql, params) {
        return new Promise((resolve, reject) => {
            this.#pool.query(sql, params, (error, results, fields) => {
                if (error) {
                    console.error('error running query:' + error);
                    reject(error);
                }
                resolve(results);
            });
        });
    }

    escape(str){
        return this.#pool.escape(str);
    }

    static async getInstance() {
        if (!MysqlDatabaseConfig.#instance) {
            const configuration = await config();
            MysqlDatabaseConfig.#instance = new MysqlDatabaseConfig(configuration);
        }
        return MysqlDatabaseConfig.#instance;
    }
}

module.exports = MysqlDatabaseConfig;
