
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const db = open({
    filename: './database/school_clinic.db',
    driver: sqlite3.Database
});

db.then(async (connection) => {
    await connection.exec('PRAGMA foreign_keys = ON');
});

module.exports = db;
