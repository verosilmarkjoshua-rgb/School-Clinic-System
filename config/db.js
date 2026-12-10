
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const databasePath = process.env.DATABASE_PATH ||
    path.join(__dirname, '..', 'database', 'school_clinic.db');

const db = open({
    filename: databasePath,
    driver: sqlite3.Database
});

db.then(async (connection) => {
    await connection.exec('PRAGMA foreign_keys = ON');
});

module.exports = db;
